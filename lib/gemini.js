// Tüm rotalarda aynı model listesi ve aynı hata davranışı kullanılsın diye
// ortak Gemini çağrısı. GEMINI_MODEL ile ilk denenecek model değiştirilebilir.
//
// Liste tek başına sabit tutulmuyor: Google eski modelleri kapattığında
// sabah-brifingi, dosya-sentez ve cron/haftalik rotaları 404/503 ile
// düşüyordu. Bu yüzden erişilebilir modeller ilk çağrıda API'den soruluyor;
// sorulamazsa aşağıdaki sıralama yedek olarak kullanılıyor.
const VARSAYILAN_MODELLER = [
  'gemini-3.1-flash-lite-preview',
  'gemini-3-flash-preview',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
];

const DEVAM_EDEN_DURUMLAR = new Set([404, 429, 500, 503]);
const GECICI_HATA_DESENI = /high demand|overloaded|not found|try again|unavailable|timeout/i;

// JSON yanıtı (responseMimeType) desteklemeyen ve bu rotalara uymayan modeller.
const MODEL_DISI_DESEN = /pro|tts|audio|image|vision|thinking|text-embedding|embedding|aqa|gemma/i;
const EN_FAZLA_MODEL = 5;

// Tek bir model için üst sınır; toplam süre ayrıca butceMs ile sınırlanır.
const MODEL_BASINA_MS = 45000;
const EN_KISA_KALAN_MS = 3000;

// Maliyet sırası: lite en ucuz, sonra flash, en son diğerleri. Keşif listesi
// API'nin verdiği sırayla geliyor; pahalı modeli öne koymasın diye sıralıyoruz.
function maliyetSirasi(ad) {
  if (ad.includes('lite')) return 0;
  if (ad.includes('flash')) return 1;
  return 2;
}

// undefined: henüz sorulmadı, null: sorulamadı
let kesfedilenModeller;

async function modelleriKesfet(apiKey) {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
      { signal: AbortSignal.timeout(8000) }
    );
    if (!res.ok) return null;

    const data = await res.json();
    const uygun = (data?.models || [])
      .filter((model) => model.supportedGenerationMethods?.includes('generateContent'))
      .map((model) => String(model.name || '').replace('models/', ''))
      .filter((ad) => ad && !MODEL_DISI_DESEN.test(ad));

    return uygun.length > 0 ? uygun : null;
  } catch {
    return null;
  }
}

async function modelleriGetir(apiKey) {
  const ortamModeli = (process.env.GEMINI_MODEL || '').trim();
  const temel = ortamModeli
    ? [ortamModeli, ...VARSAYILAN_MODELLER.filter((model) => model !== ortamModeli)]
    : VARSAYILAN_MODELLER;

  if (kesfedilenModeller === undefined) {
    kesfedilenModeller = await modelleriKesfet(apiKey);
  }

  // Elimizdeki öncelik sırasını koruyup keşfedilen diğer modelleri sonuna ekle,
  // sonra en ucuz model başa gelecek şekilde sırala (sort kararlı: eşit maliyet
  // grubunda önce bilinen modeller, sonra keşfedilenler).
  const mevcut = kesfedilenModeller
    ? temel.filter((model) => kesfedilenModeller.includes(model))
    : temel;
  const digerleri = kesfedilenModeller
    ? kesfedilenModeller.filter((model) => !temel.includes(model))
    : [];

  const sirali = [...mevcut, ...digerleri]
    .sort((a, b) => maliyetSirasi(a) - maliyetSirasi(b))
    .slice(0, EN_FAZLA_MODEL);

  // GEMINI_MODEL açıkça verilmişse kullanıcı tercihi maliyet sıralamasını ezer.
  if (ortamModeli && sirali.includes(ortamModeli)) {
    return [ortamModeli, ...sirali.filter((model) => model !== ortamModeli)];
  }
  return sirali;
}

/**
 * Sırayla yedek modelleri dener.
 * `butceMs` tüm denemelerin toplam süre sınırıdır; Vercel'in fonksiyon süresi
 * dolmadan elden geldiğince erken çıkıp kalan işi (DB yazımı, push) yapabilmek
 * için gereklidir.
 * @returns {{ok: true, metin: string, model: string, data: object}
 *   | {ok: false, hata: string, status: number}}
 */
export async function geminiCagir({
  apiKey,
  prompt,
  json = true,
  temperature = 0.35,
  maxOutputTokens = 8192,
  butceMs = 45000,
}) {
  const temizAnahtar = (apiKey || '').trim();
  if (!temizAnahtar) {
    return {
      ok: false,
      hata: 'GEMINI_API_KEY ortam değişkeni tanımlı değil.',
      status: 500,
    };
  }

  const bitisZamani = Date.now() + butceMs;
  let sonHata = 'Gemini API hatası';
  let sonDurum = 500;

  for (const model of await modelleriGetir(temizAnahtar)) {
    const kalanMs = bitisZamani - Date.now();
    if (kalanMs < EN_KISA_KALAN_MS) {
      sonHata =
        sonHata === 'Gemini API hatası'
          ? 'süre bütçesi doldu, model denenemedi'
          : `${sonHata} (süre bütçesi doldu)`;
      sonDurum = sonDurum === 500 ? 504 : sonDurum;
      break;
    }

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(temizAnahtar)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature,
              ...(maxOutputTokens ? { maxOutputTokens } : {}),
              ...(json ? { responseMimeType: 'application/json' } : {}),
            },
          }),
          signal: AbortSignal.timeout(Math.min(MODEL_BASINA_MS, kalanMs)),
        }
      );

      const data = await res.json().catch(() => null);

      if (res.ok) {
        const parcalar = data?.candidates?.at(0)?.content?.parts || [];
        const metin = parcalar
          .filter((parca) => !parca.thought && parca.text)
          .map((parca) => parca.text)
          .join('\n')
          .trim();

        if (metin) {
          return { ok: true, metin, model, data };
        }

        sonHata = `${model} boş yanıt döndürdü (${data?.candidates?.at(0)?.finishReason || 'bilinmiyor'}).`;
        sonDurum = 502;
        continue;
      }

      const apiHata = data?.error?.message || `HTTP ${res.status}`;
      sonHata = `${model}: ${apiHata}`;
      sonDurum = res.status;

      if (DEVAM_EDEN_DURUMLAR.has(res.status) || GECICI_HATA_DESENI.test(apiHata)) {
        continue;
      }

      return { ok: false, hata: `Gemini API hatası: ${sonHata}`, status: res.status };
    } catch (err) {
      sonHata = `${model} bağlantı hatası: ${err.message}`;
      sonDurum = 500;
    }
  }

  // Hepsi düştüyse model listesi de eskimiş olabilir; bir sonraki çağrıda
  // yeniden keşfedilsin.
  kesfedilenModeller = undefined;

  return { ok: false, hata: `Gemini API hatası: ${sonHata}`, status: sonDurum };
}

export function guvenliJsonParse(rawText) {
  const temiz = String(rawText || '{}').replace(/```json|```/gi, '').trim();

  try {
    return JSON.parse(temiz);
  } catch {
    const eslesme = temiz.match(/\{[\s\S]*\}/);
    if (!eslesme) {
      throw new Error('Yapay zeka geçerli JSON üretemedi.');
    }
    return JSON.parse(eslesme.at(0));
  }
}
