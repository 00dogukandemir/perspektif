import { NextResponse } from 'next/server';
import { geminiCagir, guvenliJsonParse } from '../../../lib/gemini';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(request) {
  try {
    const { haberler, klasorAdi } = await request.json();

    if (!Array.isArray(haberler) || haberler.length === 0) {
      return NextResponse.json(
        { error: 'Sentez için en az 1 analiz seçmelisiniz.' },
        { status: 400 }
      );
    }

    const icerikListesi = haberler
      .slice(0, 15)
      .map((h, i) => {
        const notSatiri = h.kisisel_not
          ? `\n   [Araştırmacının Kişisel Notu]: ${h.kisisel_not}`
          : '';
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

    return NextResponse.json({ ok: true, sentez, model: geminiSonuc.model });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Sentez oluşturulamadı.' },
      { status: 500 }
    );
  }
}
