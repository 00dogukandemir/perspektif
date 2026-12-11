import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';
import { geminiCagir } from '../../../lib/gemini';
import { hizSiniriAsildiMi, sinirMesaji } from '../../../lib/hizSiniri';
import { oturumKullanicisi } from '../../../lib/yetki';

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
3. Gelişmeleri doğal geçişlerle bağla. Kör nokta yalnızca veride somut bir karşılığı varsa anılır; yoksa o haberde kör noktadan söz etme, uydurma. Türkiye'ye etkisini vurgula.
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

// Brifing tarayıcıdan tetiklenir: kullanıcı başına 10 dakikada 10 istek.
async function sinirKontrol(kullaniciId, anahtar, sinir = 10) {
  const kontrol = await hizSiniriAsildiMi(`${anahtar}:${kullaniciId}`, {
    sinir,
    pencereMs: 10 * 60 * 1000,
  });
  if (!kontrol.asildi) return null;
  return NextResponse.json({ error: sinirMesaji(kontrol.kalanSaniye) }, { status: 429 });
}

function temizMetin(deger, uzunluk) {
  return String(deger ?? '').slice(0, uzunluk);
}

function temizListe(deger, adet = 12) {
  if (!Array.isArray(deger)) return [];
  return deger.slice(0, adet).map((x) => temizMetin(x, 120)).filter(Boolean);
}

// İstemciden gelen kişisel bağlam prompt'a girmeden önce kısaltılır.
function kisiselBaglamTemizle(ham) {
  if (!ham || typeof ham !== 'object') return null;
  return {
    adSoyad: temizMetin(ham.adSoyad, 80) || null,
    klasorler: temizListe(ham.klasorler),
    kategoriler: temizListe(ham.kategoriler),
    aktorler: temizListe(ham.aktorler),
    uzmanGorusleri: Array.isArray(ham.uzmanGorusleri)
      ? ham.uzmanGorusleri.slice(0, 6).map((u) => ({
          uzman: temizMetin(u?.uzman, 80),
          unvan: temizMetin(u?.unvan, 80),
          gorus: temizMetin(u?.gorus, 600),
          baslik: temizMetin(u?.baslik, 200),
        }))
      : [],
  };
}

export async function GET(request) {
  const kullanici = await oturumKullanicisi(request);
  if (!kullanici) {
    return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
  }
  const sinirYaniti = await sinirKontrol(kullanici.id, 'brifing-oku', 10);
  if (sinirYaniti) return sinirYaniti;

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
  const kullanici = await oturumKullanicisi(request);
  if (!kullanici) {
    return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
  }
  const sinirYaniti = await sinirKontrol(kullanici.id, 'brifing-kisisel', 10);
  if (sinirYaniti) return sinirYaniti;

  try {
    const body = await request.json().catch(() => ({}));
    const kisiselBaglam = kisiselBaglamTemizle(body?.kisiselBaglam);
    const sonuc = await brifingOlustur(kisiselBaglam);
    if (sonuc.hata) {
      return NextResponse.json({ error: sonuc.hata }, { status: sonuc.status });
    }
    return NextResponse.json(sonuc);
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Sunucu hatası' }, { status: 500 });
  }
}
