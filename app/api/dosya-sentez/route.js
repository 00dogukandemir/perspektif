import { NextResponse } from 'next/server';
import { geminiCagir, guvenliJsonParse } from '../../../lib/gemini';
import { hizSiniriAsildiMi, sinirMesaji } from '../../../lib/hizSiniri';
import { oturumKullanicisi } from '../../../lib/yetki';
import { onbellektenOku, onbellegeYaz } from '../../../lib/analizOnbellegi';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(request) {
  const kullanici = await oturumKullanicisi(request);
  if (!kullanici) {
    return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
  }

  try {
    const { haberler, klasorAdi } = await request.json();

    if (!Array.isArray(haberler) || haberler.length === 0) {
      return NextResponse.json(
        { error: 'Sentez için en az 1 analiz seçmelisiniz.' },
        { status: 400 }
      );
    }

    // Kişisel notlar özel veridir: önbellek anahtarı kullanıcıya bağlıdır.
    const onbellekGirdisi = {
      kullanici: kullanici.id,
      klasor: klasorAdi || '',
      haberler: haberler.map((h) => [h.id || '', h.baslik || '', h.kisisel_not || '']),
    };
    const onbellek = await onbellektenOku('dosya-sentez', onbellekGirdisi, {
      kullaniciId: kullanici.id,
    });
    if (onbellek) {
      return NextResponse.json({ ok: true, sentez: onbellek, onbellek: true });
    }

    // Sentez yapay zekâ çağrısı yapar: kullanıcı başına 10 dakikada 6 istek.
    const sinir = await hizSiniriAsildiMi(`dosya-sentez:${kullanici.id}`, {
      sinir: 6,
      pencereMs: 10 * 60 * 1000,
    });
    if (sinir.asildi) {
      return NextResponse.json({ error: sinirMesaji(sinir.kalanSaniye) }, { status: 429 });
    }

    const metin = (deger, uzunluk) => String(deger ?? '').slice(0, uzunluk);

    const icerikListesi = haberler
      .slice(0, 15)
      .map((h, i) => {
        const notSatiri = h.kisisel_not
          ? `\n   [Araştırmacının Kişisel Notu]: ${metin(h.kisisel_not, 4000)}`
          : '';
        return `[${i + 1}] (${metin(h.kategori, 60)} - ${metin(h.tarih, 40)}) ${metin(h.baslik, 300)}\n   Özet: ${metin(h.net_bilgi, 1500)}\n   Arka Plan: ${metin(h.arka_plan, 500)}${notSatiri}`;
      })
      .join('\n\n');

    const temizKlasorAdi = metin(klasorAdi, 120) || 'Kişisel Araştırma Dosyası';

    const prompt = `Sen Siyaset Bilimi, Uluslararası İlişkiler ve Küresel Ekonomi alanında uzman kıdemli bir araştırma danışmanısın.
Kullanıcının "${temizKlasorAdi}" başlıklı dosyasında biriktirdiği aşağıdaki haber analizlerini ve varsa kullanıcının kendi düştüğü araştırma notlarını sentezleyerek tutarlı, akademik ve stratejik bir brifing raporu hazırla.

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

    const geminiSonuc = await geminiCagir({
      apiKey: process.env.GEMINI_API_KEY,
      prompt,
      json: true,
      temperature: 0.35,
    });

    if (!geminiSonuc.ok) {
      return NextResponse.json({ error: geminiSonuc.hata }, { status: 500 });
    }

    const sentez = guvenliJsonParse(geminiSonuc.metin);
    await onbellegeYaz('dosya-sentez', onbellekGirdisi, sentez, {
      kullaniciId: kullanici.id,
    });

    return NextResponse.json({ ok: true, sentez, model: geminiSonuc.model });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Sentez oluşturulamadı.' },
      { status: 500 }
    );
  }
}
