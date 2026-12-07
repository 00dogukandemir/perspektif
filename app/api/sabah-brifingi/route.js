import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';
import { geminiCagir } from '../../../lib/gemini';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

async function brifingOlustur(kisiselBaglam = null) {
  const supabase = getServiceSupabase();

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
      kisiselBaglam.aktorler?.length > 0 ||
      kisiselBaglam.uzmanGorusleri?.length > 0)
  ) {
    const ilgiKategorileri = new Set(kisiselBaglam.kategoriler || []);
    const ilgiAktorleri = (kisiselBaglam.aktorler || []).map((a) =>
      a.toLocaleLowerCase('tr-TR')
    );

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

  // Okuyucunun takip ettiği uzmanların son görüşleri brifinge girer.
  const uzmanMetni = kisiselBaglam?.uzmanGorusleri?.length
    ? `\n\nTAKİP ETTİĞİ UZMANLARIN SON GÖRÜŞLERİ:\n${kisiselBaglam.uzmanGorusleri
        .map(
          (u) =>
            `- ${u.uzman}${u.unvan ? ` (${u.unvan})` : ''}: "${u.gorus}"${
              u.baslik ? ` [Haber: ${u.baslik}]` : ''
            }`
        )
        .join('\n')}`
    : '';

  const ozetMetin = oncelikliHaberler
    .slice(0, 6)
    .map(
      (h, i) =>
        `${i + 1}. [${h.kategori}] ${h.baslik}\nÖzet: ${h.net_bilgi}\nKör Nokta: ${
          h.karsit_tezler?.kor_nokta || '-'
        }\nTürkiye Etkisi: ${h.somut_etki?.turkiye_etkisi || '-'}`
    )
    .join('\n\n');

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
${
  uzmanMetni
    ? '4. Takip ettiği uzmanların görüşlerinden en az birini doğal biçimde aktar; listede olmayan görüş uydurma.'
    : '4. Takip edilen uzman görüşü yoksa bunu ima etme.'
}
5. Toplam uzunluk ${uzmanMetni ? '220-300' : '200-260'} kelime arasında olsun.
6. Son cümlede "PERSPEKTİF gün boyu gelişmeleri izlemeye devam edecek." diyerek bitir.${uzmanMetni}

GELİŞMELER:
${ozetMetin}`;

  const sonuc = await geminiCagir({
    apiKey: process.env.GEMINI_API_KEY,
    prompt,
    json: false,
    temperature: 0.45,
    maxOutputTokens: null,
  });

  if (!sonuc.ok) {
    return { hata: sonuc.hata, status: sonuc.status };
  }

  return {
    metin: sonuc.metin,
    kisisellestirildi: Boolean(kisiselBaglam),
    tarih: bugun,
    haberSayisi: oncelikliHaberler.slice(0, 6).length,
    model: sonuc.model,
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
