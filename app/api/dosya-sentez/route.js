import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const { haberler, klasorAdi } = await request.json();

    if (!Array.isArray(haberler) || haberler.length === 0) {
      return NextResponse.json({ error: 'Sentez için en az 1 analiz seçmelisiniz.' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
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

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.35, responseMimeType: 'application/json' },
        }),
      }
    );

    const geminiData = await geminiRes.json();
    if (!geminiRes.ok) {
      return NextResponse.json(
        { error: geminiData?.error?.message || 'Gemini API hatası' },
        { status: 500 }
      );
    }

    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const temizJson = rawText.replace(/```json|```/g, '').trim();
    const sentez = JSON.parse(temizJson);

    return NextResponse.json({ ok: true, sentez });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Sentez oluşturulamadı.' }, { status: 500 });
  }
}
