import { NextResponse } from 'next/server';
import Parser from 'rss-parser';
import { GoogleGenerativeAI } from '@google/generative-ai';
import webpush from 'web-push';
import { getServiceSupabase } from '../../../../lib/supabase';

const RSS_KAYNAKLARI = [
  { url: 'https://www.trthaber.com/sondakika_articles.rss', varsayilanKat: 'Türkiye' },
  { url: 'https://feeds.bbci.co.uk/turkce/rss.xml', varsayilanKat: 'Dış Politika' },
  { url: 'https://www.aa.com.tr/tr/rss/default?cat=dunya', varsayilanKat: 'Dış Politika' },
  { url: 'https://www.aa.com.tr/tr/rss/default?cat=ekonomi', varsayilanKat: 'Ekonomi' },
];

export async function GET() {
  try {
    const parser = new Parser();
    const supabase = getServiceSupabase();
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    if (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
      webpush.setVapidDetails(
        'mailto:editor@perspektif.app',
        process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
        process.env.VAPID_PRIVATE_KEY
      );
    }

    let hamHaberler = [];
    for (const kaynak of RSS_KAYNAKLARI) {
      try {
        const feed = await parser.parseURL(kaynak.url);
        const sonHaberler = feed.items.slice(0, 4).map((item) => ({
          title: item.title,
          content: item.contentSnippet || item.content || '',
          link: item.link,
          kategori: kaynak.varsayilanKat,
        }));
        hamHaberler.push(...sonHaberler);
      } catch (e) {
        console.error('RSS hatası:', kaynak.url, e.message);
      }
    }

    let eklenenSayisi = 0;

    for (const haber of hamHaberler.slice(0, 8)) {
      const { data: mevcut } = await supabase
        .from('haberler')
        .select('id')
        .eq('kaynak_url', haber.link)
        .maybeSingle();

      if (mevcut) continue;

      const prompt = `Sen PERSPEKTİF adlı dijital strateji gazetesinin yazı işleri müdürüsün. Aşağıdaki ham haberi analiz et ve SADECE geçerli bir JSON nesnesi döndür (markdown veya kod bloğu kullanma).

Ham Haber Başlığı: ${haber.title}
İçerik: ${haber.content}

İstenen JSON Formatı:
{
  "baslik": "Kısa, ciddi ve net gazete manşeti",
  "net_bilgi": "Yoruma kapalı, kim, ne, nerede sorusunu yanıtlayan en fazla 2 cümlelik net bilgi",
  "arka_plan": "Olayın geçmişi ve nedenini açıklayan 1-2 cümle",
  "kilit_aktorler": ["Aktör 1", "Aktör 2"],
  "olasi_etkiler": ["Beklenen etki 1", "Beklenen etki 2"],
  "kategori": "Türkiye | Dış Politika | Ortadoğu & Avrasya | Ekonomi seçeneklerinden en uygunu",
  "onem_puani": 1 ile 10 arası tam sayı (Yapısal ve kritik gelişmelere 8-10 ver)
}`;

      try {
        const result = await model.generateContent(prompt);
        const rawText = result.response.text().replace(/```json|```/g, '').trim();
        const analiz = JSON.parse(rawText);

        const { error: insertErr } = await supabase.from('haberler').insert({
          baslik: analiz.baslik,
          net_bilgi: analiz.net_bilgi,
          arka_plan: analiz.arka_plan,
          kilit_aktorler: analiz.kilit_aktorler || [],
          olasi_etkiler: analiz.olasi_etkiler || [],
          kategori: analiz.kategori || haber.kategori,
          onem_puani: analiz.onem_puani || 5,
          kaynak_url: haber.link,
        });

        if (!insertErr) {
          eklenenSayisi++;

          // Önem puanı 8 ve üzeriyse abonelere anlık bildirim gönder
          if (analiz.onem_puani >= 8 && process.env.VAPID_PRIVATE_KEY) {
            const { data: aboneler } = await supabase.from('aboneler').select('*');
            if (aboneler && aboneler.length > 0) {
              const payload = JSON.stringify({
                title: `PERSPEKTİF | ${analiz.kategori}`,
                body: analiz.baslik,
                url: '/',
              });
              for (const abone of aboneler) {
                webpush
                  .sendNotification({ endpoint: abone.endpoint, keys: abone.keys }, payload)
                  .catch(() => {});
              }
            }
          }
        }
      } catch (aiErr) {
        console.error('AI işleme hatası:', aiErr.message);
      }
    }

    return NextResponse.json({ success: true, eklenen: eklenenSayisi });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
