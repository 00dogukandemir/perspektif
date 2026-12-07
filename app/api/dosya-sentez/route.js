import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

async function geminiYedekliCagir(apiKey, prompt) {
  const modeller = [
    'gemini-2.5-flash-lite',
    'gemini-2.5-flash',
    'gemini-3.5-flash-lite',
  ];

  let sonHataMesaji = 'Gemini API hatası';

  for (const modelAdi of modeller) {
    try {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelAdi}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.35,
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      const geminiData = await geminiRes.json();

      if (geminiRes.ok) {
        const rawText = geminiData?.candidates?.at(0)?.content?.parts?.at(0)?.text;
        if (rawText) {
          return { ok: true, rawText, kullanilanModel: modelAdi };
        }
        sonHataMesaji = `${modelAdi} boş yanıt döndürdü.`;
        continue;
      }

      const apiHata = geminiData?.error?.message || `HTTP ${geminiRes.status}`;
      sonHataMesaji = `${modelAdi}: ${apiHata}`;

      if (
        geminiRes.status === 503 ||
        geminiRes.status === 429 ||
        geminiRes.status === 500 ||
        geminiRes.status === 404 ||
        apiHata.toLowerCase().includes('high demand') ||
        apiHata.toLowerCase().includes('overloaded') ||
        apiHata.toLowerCase().includes('not found')
      ) {
        continue;
      }

      return { ok: false, hata: sonHataMesaji };
    } catch (err) {
      sonHataMesaji = `${modelAdi} bağlantı hatası: ${err.message}`;
    }
  }

  return { ok: false, hata: sonHataMesaji };
}

function guvenliJsonParse(rawText) {
  const temizJson = (rawText || '{}').replace(/```json|```/g, '').trim();
  try {
    return JSON.parse(temizJson);
  } catch {
    const jsonMatch = temizJson.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Yapay zeka geçerli JSON üretemedi.');
    }
    return JSON.parse(jsonMatch.at(0));
  }
}

export async function POST(request) {
  try {
    const { haberler, klasorAdi } = await request.json();

    if (!Array.isArray(haberler) || haberler.length === 0) {
      return NextResponse.json({ error: 'Sentez için en az 1 analiz seçmelisiniz.' }, { status: 400 });
    }

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return NextResponse.json({ error: 'GEMINI_API_KEY eksik' }, { status: 500 });
    }

    const icerikListesi = haberler
      .slice(0, 15)
      .map((h, i) => {
        const notSatiri = h.kisisel_not ? `\n   [Araştırmacının Kişisel Notu]: ${h.kisisel_not}` : '';
        return `[${i + 1}] (${h.kategori} - ${h.tarih}) ${h.baslik}\n   Özet: ${h.net_bilgi}\n   Arka Plan: ${(h.arka_plan || '').slice(0, 500)}${notSatiri}`;
      })
      .join('\n\n');

    const prompt = `Sen Siyaset Bilimi, Uluslararası İlişkiler ve Küresel Ekonomi alanında uzman kıdemli bir araştırma danışmanısın.
Kullanıcının "${klasorAdi || 'Kişisel Araştırma Dosyası'}" başlıklı dosyasında biriktirdiği aşağıdaki haber analizlerini ve varsa kullanıcının kendi düştüğü araştırma notlarını sentezleyerek tutarlı, akademik ve stratejik bir brifing raporu hazırla.

KURALLAR:
1. Haberleri tek tek özetlemek yerine aralarındaki nedensellik bağlarını, ortak aktörleri, güç dengesi değişimlerini ve kronolojik örüntüyü ortaya koy.
2. Kullanıcının kendi aldığı kişisel notlar varsa bunları mutlaka analizin merkezine yerleştir ve derinleştir.
3. Ciddi, analitik ve Türkçe bir üslup kullan.

DOSYADAKİ KAYITLAR VE NOTLAR:
${icerikListesi}

Çıktıyı SADECE geçerli bir JSON objesi olarak döndür:
{
  "rapor_basligi": "Dosyadaki vakaları kapsayan analitik çalışma başlığı",
  "ana_tez": "Tüm gelişmeleri birbirine bağlayan 3-4 cümlelik temel çıkarım ve sentez paragrafı",
  "tematik_baglantilar": [
    {
      "alt_baslik": "1. Tematik Eksen / Nedensellik Bağı",
      "analiz": "Bu eksendeki gelişmelerin ve aktör hamlelerinin derinlemesine analizi"
    },
    {
      "alt_baslik": "2. Tematik Eksen / Stratejik Riskler",
      "analiz": "Derinlemesine analiz"
    }
  ],
  "sonuc_ve_ongoru": "Kısa ve orta vadeli stratejik öngörü ve takip edilmesi gereken kritik göstergeler (2-3 cümle)"
}`;

    const geminiSonuc = await geminiYedekliCagir(apiKey, prompt);
    if (!geminiSonuc.ok) {
      return NextResponse.json(
        { error: geminiSonuc.hata },
        { status: 500 }
      );
    }

    const sentez = guvenliJsonParse(geminiSonuc.rawText);

    return NextResponse.json({ ok: true, sentez, model: geminiSonuc.kullanilanModel });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Sentez oluşturulamadı.' }, { status: 500 });
  }
}
