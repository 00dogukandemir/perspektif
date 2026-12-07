import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

async function geminiMetinYedekliCagir(apiKey, prompt) {
  const modeller = [
    'gemini-3.5-flash',
    'gemini-2.5-flash',
    'gemini-2.5-flash-lite',
  ];

  let sonHataMesaji = 'Gemini API hatası';
  let sonStatus = 500;

  for (const modelAdi of modeller) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelAdi}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.45,
            },
          }),
        }
      );

      const data = await res.json();

      if (res.ok) {
        const parts = data?.candidates?.at(0)?.content?.parts || [];
        const metin = parts
          .map((p) => p.text || '')
          .join('\n')
          .trim();

        if (metin) {
          return { ok: true, metin, kullanilanModel: modelAdi };
        }
        sonHataMesaji = `${modelAdi} boş yanıt döndürdü (${data?.candidates?.at(0)?.finishReason || 'Bilinmiyor'}).`;
        sonStatus = 500;
        continue;
      }

      const apiHata = data?.error?.message || `Gemini API HTTP ${res.status}`;
      sonHataMesaji = `${modelAdi}: ${apiHata}`;
      sonStatus = res.status;

      if (
        res.status === 503 ||
        res.status === 429 ||
        res.status === 500 ||
        res.status === 404 ||
        apiHata.toLowerCase().includes('high demand') ||
        apiHata.toLowerCase().includes('overloaded') ||
        apiHata.toLowerCase().includes('not found')
      ) {
        continue;
      }

      return { ok: false, hata: `API Hatası: ${sonHataMesaji}`, status: res.status };
    } catch (err) {
      sonHataMesaji = `${modelAdi} bağlantı hatası: ${err.message}`;
      sonStatus = 500;
    }
  }

  return { ok: false, hata: `API Hatası: ${sonHataMesaji}`, status: sonStatus };
}

async function brifingOlustur(kisiselBaglam = null) {
  const supabase = getSupabase();

  const { data: haberler, error } = await supabase
    .from('haberler')
    .select('kategori, baslik, net_bilgi, karsit_tezler, somut_etki, onem_puani, kilit_aktorler, created_at')
    .order('created_at', { ascending: false })
    .limit(18);

  if (error || !haberler || haberler.length === 0) {
    return { hata: 'Brifing için yeterli haber bulunamadı.', status: 404 };
  }

  let oncelikliHaberler = haberler;
  let kisiselTalimat = '';

  if (
    kisiselBaglam &&
    (kisiselBaglam.klasorler?.length > 0 ||
      kisiselBaglam.kategoriler?.length > 0 ||
      kisiselBaglam.aktorler?.length > 0)
  ) {
    const ilgiKategorileri = new Set(kisiselBaglam.kategoriler || []);
    const ilgiAktorleri = (kisiselBaglam.aktorler || []).map((a) => a.toLocaleLowerCase('tr-TR'));

    oncelikliHaberler = [...haberler].sort((a, b) => {
      let skorA = a.onem_puani || 5;
      let skorB = b.onem_puani || 5;
      if (ilgiKategorileri.has(a.kategori)) skorA += 3;
      if (ilgiKategorileri.has(b.kategori)) skorB += 3;

      const metinA = `${a.baslik} ${(a.kilit_aktorler || []).join(' ')}`.toLocaleLowerCase('tr-TR');
      const metinB = `${b.baslik} ${(b.kilit_aktorler || []).join(' ')}`.toLocaleLowerCase('tr-TR');
      if (ilgiAktorleri.some((ak) => metinA.includes(ak))) skorA += 4;
      if (ilgiAktorleri.some((ak) => metinB.includes(ak))) skorB += 4;

      return skorB - skorA;
    });

    const klasorMetni = kisiselBaglam.klasorler?.length
      ? `Araştırma klasörleri: ${kisiselBaglam.klasorler.join(', ')}. `
      : '';
    const katMetni = kisiselBaglam.kategoriler?.length
      ? `Öncelikli masalar: ${kisiselBaglam.kategoriler.join(', ')}. `
      : '';
    const aktorMetni = kisiselBaglam.aktorler?.length
      ? `Takip ettiği aktörler: ${kisiselBaglam.aktorler.join(', ')}. `
      : '';

    kisiselTalimat = `\nOKUYUCU PROFİLİ: ${klasorMetni}${katMetni}${aktorMetni}Brifingde bu okuyucunun takip ettiği konulara öncelik ver.`;
  }

  const ozetMetin = oncelikliHaberler
    .slice(0, 6)
    .map(
      (h, i) =>
        `${i + 1}. [${h.kategori}] ${h.baslik}\nÖzet: ${h.net_bilgi}\nKör Nokta: ${
          h.karsit_tezler?.kor_nokta || '-'
        }\nTürkiye Etkisi: ${h.somut_etki?.turkiye_etkisi || '-'}`
    )
    .join('\n\n');

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return { hata: 'GEMINI_API_KEY ortam değişkeni tanımlı değil.', status: 500 };
  }

  const bugun = new Date().toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    weekday: 'long',
  });

  const hitap = kisiselBaglam?.adSoyad
    ? `"Günaydın ${kisiselBaglam.adSoyad.split(' ').at(0)}, bugün ${bugun}..."`
    : `"Günaydın, bugün ${bugun}..."`;

  const prompt = `Sen PERSPEKTİF dış politika ve strateji bülteninin baş editörüsün.
Aşağıdaki gelişmeleri kullanarak okuyucuya 2 dakikada dinleyebileceği akıcı bir "Sabah Brifingi" metni yaz.${kisiselTalimat}

KURALLAR:
1. Metin sesli okunacağı için markdown işaretleri (*, #, -, madde imi vb.) kullanma. Düz paragraflar yaz.
2. Başlangıçta ${hitap} şeklinde kısa bir giriş yap.
3. Gelişmeleri doğal geçişlerle bağla; perde arkasındaki kör noktayı ve Türkiye'ye etkisini vurgula.
4. Toplam uzunluk 200-260 kelime arasında olsun.
5. Son cümlede "PERSPEKTİF gün boyu gelişmeleri izlemeye devam edecek." diyerek bitir.

GELİŞMELER:
${ozetMetin}`;

  const sonuc = await geminiMetinYedekliCagir(apiKey, prompt);
  if (!sonuc.ok) {
    return { hata: sonuc.hata, status: sonuc.status };
  }

  return {
    metin: sonuc.metin,
    kisisellestirildi: Boolean(kisiselBaglam),
    tarih: bugun,
    haberSayisi: oncelikliHaberler.slice(0, 6).length,
    model: sonuc.kullanilanModel,
  };
}

export async function GET() {
  try {
    const sonuc = await brifingOlustur(null);
    if (sonuc.hata) {
      return NextResponse.json({ error: sonuc.hata }, { status: sonuc.status });
    }
    return NextResponse.json(sonuc);
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Sunucu hatası' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const kisiselBaglam = body?.kisiselBaglam || null;
    const sonuc = await brifingOlustur(kisiselBaglam);
    if (sonuc.hata) {
      return NextResponse.json({ error: sonuc.hata }, { status: sonuc.status });
    }
    return NextResponse.json(sonuc);
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Sunucu hatası' }, { status: 500 });
  }
}
