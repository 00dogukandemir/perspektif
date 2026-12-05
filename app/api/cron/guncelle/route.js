import { NextResponse } from 'next/server';
import Parser from 'rss-parser';
import webpush from 'web-push';
import { getServiceSupabase } from '../../../../lib/supabase';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const RSS_KAYNAKLARI = [
  { url: 'https://feeds.bbci.co.uk/turkce/rss.xml', varsayilanKat: 'Dış Politika' },
  { url: 'https://www.trthaber.com/sondakika_articles.rss', varsayilanKat: 'Türkiye' },
  { url: 'https://www.ntv.com.tr/dunya.rss', varsayilanKat: 'Dış Politika' },
  { url: 'https://www.ntv.com.tr/ekonomi.rss', varsayilanKat: 'Ekonomi' },
];

async function geminiAnalizEt(prompt, apiKey) {
  const res = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
    }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || JSON.stringify(data));
  }
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

export async function GET() {
  try {
    const parser = new Parser({
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; PerspektifBot/1.0)',
      },
    });
    const supabase = getServiceSupabase();
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();

    if (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
      webpush.setVapidDetails(
        'mailto:editor@perspektif.app',
        process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
        process.env.VAPID_PRIVATE_KEY
      );
    }

    let hamHaberler = [];
    let hatalar = [];

    for (const kaynak of RSS_KAYNAKLARI) {
      try {
        const feed = await parser.parseURL(kaynak.url);
        const sonHaberler = feed.items.slice(0, 3).map((item) => ({
          title: item.title,
          content: item.contentSnippet || item.content || '',
          link: item.link,
          kategori: kaynak.varsayilanKat,
        }));
        hamHaberler.push(...sonHaberler);
      } catch (e) {
        hatalar.push(`RSS (${kaynak.url}): ${e.message}`);
      }
    }

    let eklenenSayisi = 0;

    for (const haber of hamHaberler.slice(0, 5)) {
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
        const rawText = (await geminiAnalizEt(prompt, apiKey)).replace(/```json|```/g, '').trim();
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

        if (insertErr) {
          hatalar.push(`DB Hatası: ${insertErr.message}`);
        } else {
          eklenenSayisi++;
        }
      } catch (aiErr) {
        hatalar.push(`AI Hatası: ${aiErr.message}`);
      }
    }

    return NextResponse.json({
      success: true,
      cekilen_ham: hamHaberler.length,
      eklenen: eklenenSayisi,
      hatalar: hatalar.slice(0, 3),
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
