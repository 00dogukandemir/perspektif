import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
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
    const ilgiAktorleri = (kisiselBaglam.aktorler || []).map((a) => a.toLowerCase());

    oncelikliHaberler = [...haberler].sort((a, b) => {
      let skorA = a.onem_puani || 5;
      let skorB = b.onem_puani || 5;
      if (ilgiKategorileri.has(a.kategori)) skorA += 3;
      if (ilgiKategorileri.has(b.kategori)) skorB += 3;

      const metinA = `${a.baslik} ${(a.kilit_aktorler || []).join(' ')}`.toLowerCase();
      const metinB = `${b.baslik} ${(b.kilit_aktorler || []).join(' ')}`.toLowerCase();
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
    ? `"Günaydın ${kisiselBaglam.adSoyad.split(' ')[0]}, bugün ${bugun}..."`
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

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${apiKey}`,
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

  if (!res.ok) {
    const apiHata = data?.error?.message || `Gemini API HTTP ${res.status}`;
    return { hata: `API Hatası: ${apiHata}`, status: res.status };
  }

  const parts = data?.candidates?.[0]?.content?.parts || [];
  const metin = parts
    .map((p) => p.text || '')
    .join('\n')
    .trim();

  if (!metin) {
    const sebep = data?.candidates?.[0]?.finishReason || 'Boş yanıt';
    return { hata: `Brifing üretilemedi (${sebep}).`, status: 500 };
  }

  return {
    metin,
    kisisellestirildi: Boolean(kisiselBaglam),
    tarih: bugun,
    haberSayisi: oncelikliHaberler.slice(0, 6).length,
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
