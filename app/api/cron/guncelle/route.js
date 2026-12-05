import { NextResponse } from 'next/server';
import Parser from 'rss-parser';
import webpush from 'web-push';
import { getServiceSupabase } from '../../../../lib/supabase';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const RSS_KAYNAKLARI = [
  // Küresel & Avrupa Odağı
  { url: 'https://tr.euronews.com/rss', varsayilanKat: 'Dış Politika', kaynakAdi: 'Euronews' },
  { url: 'https://www.politico.eu/feed/', varsayilanKat: 'Dış Politika', kaynakAdi: 'Politico Europe' },
  { url: 'https://www.france24.com/en/rss', varsayilanKat: 'Dış Politika', kaynakAdi: 'France 24' },
  { url: 'https://rss.dw.com/xml/rss-tur-all', varsayilanKat: 'Dış Politika', kaynakAdi: 'DW Türkçe' },
  
  // Ortadoğu, Avrasya & Küresel Güney
  { url: 'https://www.aljazeera.com/xml/rss/all.xml', varsayilanKat: 'Ortadoğu & Avrasya', kaynakAdi: 'Al Jazeera' },
  { url: 'https://www.middleeasteye.net/rss', varsayilanKat: 'Ortadoğu & Avrasya', kaynakAdi: 'Middle East Eye' },
  { url: 'https://thediplomat.com/feed/', varsayilanKat: 'Ortadoğu & Avrasya', kaynakAdi: 'The Diplomat' },

  // Düşünce Kuruluşları & Strateji
  { url: 'https://foreignpolicy.com/feed/', varsayilanKat: 'Dış Politika', kaynakAdi: 'Foreign Policy' },
  { url: 'https://www.chathamhouse.org/rss/all', varsayilanKat: 'Dış Politika', kaynakAdi: 'Chatham House' },

  // Türkiye & Ekonomi
  { url: 'https://www.aa.com.tr/tr/rss/default?cat=dunya', varsayilanKat: 'Dış Politika', kaynakAdi: 'Anadolu Ajansı' },
  { url: 'https://www.aa.com.tr/tr/rss/default?cat=ekonomi', varsayilanKat: 'Ekonomi', kaynakAdi: 'AA Ekonomi' },
  { url: 'https://feeds.bbci.co.uk/turkce/rss.xml', varsayilanKat: 'Dış Politika', kaynakAdi: 'BBC Türkçe' },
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
      timeout: 8000,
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
          kaynakAdi: kaynak.kaynakAdi,
          tarih: item.isoDate ? new Date(item.isoDate).getTime() : Date.now(),
        }));
        hamHaberler.push(...sonHaberler);
      } catch (e) {
        hatalar.push(`RSS (${kaynak.kaynakAdi}): ${e.message}`);
      }
    }

    // Tüm uluslararası ve yerel kaynakları kronolojik olarak en yeniden en eskiye sırala
    hamHaberler.sort((a, b) => b.tarih - a.tarih);

    let eklenenSayisi = 0;

    for (const haber of hamHaberler) {
      if (eklenenSayisi >= 6) break;

      const { data: mevcut } = await supabase
        .from('haberler')
        .select('id')
        .eq('kaynak_url', haber.link)
        .maybeSingle();

      if (mevcut) continue;

      const prompt = `Sen Uluslararası İlişkiler ve Siyaset Bilimi öğrencileri ile araştırmacıları için yayın yapan PERSPEKTİF adlı stratejik analiz bülteninin baş editörüsün. 
Aşağıdaki haberi (İngilizce ise profesyonel dış politika terminolojisiyle Türkçeye çevirerek) analiz et ve SADECE geçerli bir JSON nesnesi döndür (markdown veya kod bloğu kullanma).

Kaynak Kurum: ${haber.kaynakAdi}
Ham Başlık: ${haber.title}
İçerik: ${haber.content}

İstenen JSON Formatı:
{
  "baslik": "Ciddi, analitik ve net bir dış politika / siyaset manşeti (Türkçe)",
  "net_bilgi": "Magazinden uzak, yoruma kapalı; aktör, eylem ve bağlamı net ortaya koyan en fazla 2 cümlelik olgusal özet",
  "arka_plan": "Gelişmenin tarihsel, jeopolitik veya kurumsal arka planını açıklayan 2 cümlelik analitik çerçeve",
  "kilit_aktorler": ["Devlet / Kurum / Lider 1", "Devlet / Kurum / Lider 2"],
  "olasi_etkiler": ["Bölgesel veya küresel dengelere olası etki 1", "Diplomatik / ekonomik sonuç 2"],
  "kategori": "Türkiye | Dış Politika | Ortadoğu & Avrasya | Ekonomi seçeneklerinden en uygunu",
  "onem_puani": 1 ile 10 arası tam sayı (Yapısal jeopolitik değişimlere, antlaşmalara ve krizlere 8-10 ver)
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
          onem_puani: analiz.onem_puani || 6,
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
