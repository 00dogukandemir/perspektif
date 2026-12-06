import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../../lib/supabase';
import webpush from 'web-push';

const RSS_KAYNAKLARI = [
  { ad: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml' },
  { ad: 'BBC World', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
  { ad: 'Politico Europe', url: 'https://www.politico.eu/feed/' },
  { ad: 'Euronews', url: 'https://www.euronews.com/rss?format=mrss&level=theme&name=news' },
  { ad: 'France 24', url: 'https://www.france24.com/en/rss' },
  { ad: 'DW World', url: 'https://rss.dw.com/rdf/rss-en-world' },
  { ad: 'The Diplomat', url: 'https://thediplomat.com/feed/' },
  { ad: 'Middle East Eye', url: 'https://www.middleeasteye.net/rss' },
  { ad: 'AA Gündem', url: 'https://www.aa.com.tr/tr/rss/default?cat=guncel' },
  { ad: 'AA Dünya', url: 'https://www.aa.com.tr/tr/rss/default?cat=dunya' },
];

const DURAK_KELIMELER = new Set([
  've', 'ile', 'için', 'bir', 'bu', 'da', 'de', 'olan', 'olarak', 'göre',
  'daha', 'yeni', 'son', 'üzerine', 'karşı', 'arasında', 'karar', 'açıklama',
  'the', 'and', 'for', 'with', 'from', 'that', 'after', 'over', 'into', 'says'
]);

function kelimeSetiCikar(metin) {
  if (!metin) return new Set();
  const kelimeler = metin
    .toLowerCase()
    .replace(/[^\p{L}\s]/gu, ' ')
    .split(/\s+/)
    .filter((k) => k.length > 3 && !DURAK_KELIMELER.has(k));
  return new Set(kelimeler);
}

// İki haberin aynı olayı anlatıp anlatmadığını 0 ile 1 arasında ölçer
function benzerlikSkoru(yeniHaber, mevcutHaber) {
  const k1 = kelimeSetiCikar(`${yeniHaber.baslik} ${yeniHaber.net_bilgi || ''}`);
  const k2 = kelimeSetiCikar(`${mevcutHaber.baslik} ${mevcutHaber.net_bilgi || ''}`);

  if (k1.size === 0 || k2.size === 0) return 0;

  let ortakKelime = 0;
  k1.forEach((k) => {
    if (k2.has(k)) ortakKelime++;
  });

  const minBoyut = Math.min(k1.size, k2.size);
  const kelimeOrani = ortakKelime / minBoyut;

  // Kilit aktör örtüşmesini de kontrol et
  const a1 = new Set((yeniHaber.kilit_aktorler || []).map((a) => a.split('(')[0].trim().toLowerCase()));
  const a2 = new Set((mevcutHaber.kilit_aktorler || []).map((a) => a.split('(')[0].trim().toLowerCase()));
  let ortakAktor = 0;
  a1.forEach((a) => {
    if (a.length > 2 && a2.has(a)) ortakAktor++;
  });

  // Hem ortak aktör var hem kelimelerin %35'i ortaksa aynı olaydır
  if (ortakAktor >= 1 && kelimeOrani >= 0.35) return 0.9;

  return kelimeOrani;
}

async function rssCek(kaynak) {
  try {
    const res = await fetch(kaynak.url, { next: { revalidate: 0 }, signal: AbortSignal.timeout(7000) });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = [...xml.matchAll(/<item[\s\S]*?<\/item>/gi)].slice(0, 6);
    return items.map((m) => {
      const blok = m[0];
      const title = (blok.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/i)?.[1] ||
                     blok.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || '').trim();
      const link = (blok.match(/<link>([\s\S]*?)<\/link>/i)?.[1] || '').trim();
      const desc = (blok.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/i)?.[1] ||
                    blok.match(/<description>([\s\S]*?)<\/description>/i)?.[1] || '')
                    .replace(/<[^>]+>/g, ' ')
                    .replace(/\s+/g, ' ')
                    .trim()
                    .slice(0, 350);
      return { kaynak: kaynak.ad, title, link, desc };
    }).filter((x) => x.title && x.link);
  } catch {
    return [];
  }
}

export async function GET() {
  try {
    const supabase = getServiceSupabase();

    // Son 48 saatteki mevcut haberleri çek (Mükerrer kontrolü için)
    const kirkSekizSaatOnce = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
    const { data: sonHaberler } = await supabase
      .from('haberler')
      .select('baslik, net_bilgi, kaynak_url, kilit_aktorler, created_at')
      .gte('created_at', kirkSekizSaatOnce)
      .order('created_at', { ascending: false });

    const mevcutHaberListesi = sonHaberler || [];

    // Son 10 dakika içinde tarama yapıldıysa gereksiz API çağrısını önle
    if (mevcutHaberListesi.length > 0) {
      const enSonTarih = new Date(mevcutHaberListesi[0].created_at).getTime();
      if (Date.now() - enSonTarih < 10 * 60 * 1000) {
        return NextResponse.json({ bekleme: true, mesaj: 'Akış zaten güncel (son 10 dk içinde tarandı).' });
      }
    }

    const mevcutUrller = new Set(mevcutHaberListesi.map((h) => h.kaynak_url).filter(Boolean));
    const mevcutBasliklarOzet = mevcutHaberListesi
      .slice(0, 35)
      .map((h) => `- ${h.baslik}`)
      .join('\n');

    // Tüm RSS kaynaklarından haberleri paralel çek
    const tumSonuclar = await Promise.all(RSS_KAYNAKLARI.map(rssCek));
    const hamHaberler = tumSonuclar
      .flat()
      .filter((h) => !mevcutUrller.has(h.link))
      .slice(0, 40);

    if (hamHaberler.length === 0) {
      return NextResponse.json({ ok: true, eklenen: 0 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'GEMINI_API_KEY eksik' }, { status: 500 });
    }

    const prompt = `Sen Siyaset Bilimi, Uluslararası İlişkiler ve Küresel Ekonomi alanında uzman kıdemli bir dış politika editörüsün.
Aşağıdaki ham haber akışından yalnızca stratejik önemi yüksek, analize değer en fazla 5 haberi seç ve Türkçe olarak derinlemesine analiz et.

KRİTİK MÜKERRER ÖNLEME KURALI:
1. Aşağıda sitemizde son 48 saatte ZATEN YAYINLANMIŞ haberlerin başlıkları yer almaktadır. Bu listedeki olaylarla aynı konuyu, aynı çatışmayı veya aynı açıklamayı işleyen haberleri (farklı bir haber ajansından gelse bile) KESİNLİKLE SEÇME.
2. Ham listede aynı olayı anlatan 3 farklı ajans haberi varsa, sadece en kapsamlı 1 tanesini seç, diğer 2'sini ele.

SİTEMİZDE ZATEN VAR OLAN SON BAŞLIKLAR:
${mevcutBasliklarOzet || '(Henüz kayıt yok)'}

YENİ HAM HABER AKIŞI:
${hamHaberler.map((h, i) => `[${i + 1}] (${h.kaynak}) ${h.title} | ${h.desc} | URL: ${h.link}`).join('\n')}

Çıktıyı SADECE geçerli bir JSON dizisi olarak döndür (Markdown \`\`\`json etiketi kullanma):
[
  {
    "kategori": "Türkiye" | "Dış Politika" | "Ortadoğu & Avrasya" | "Ekonomi",
    "baslik": "Çarpıcı, ciddi gazete manşeti",
    "net_bilgi": "Olayın ne olduğunu özetleyen 2 net cümle",
    "arka_plan": "Olayın tarihsel, diplomatik ve jeopolitik arka planını açıklayan 2-3 paragraf (paragraflar arası \\n\\n kullan)",
    "olasi_etkiler": ["Stratejik sonuç 1", "Stratejik sonuç 2"],
    "kilit_aktorler": ["İsim/Kurum (Görevi/Rolü)"],
    "onem_puani": 1-10 arası tam sayı (8 ve üzeri kritik gelişme),
    "kaynak_url": "Haberin orijinal URL'si"
  }
]`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, responseMimeType: 'application/json' },
        }),
      }
    );

    const geminiData = await geminiRes.json();
    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
    const temizJson = rawText.replace(/```json|```/g, '').trim();
    const adayHaberler = JSON.parse(temizJson);

    if (!Array.isArray(adayHaberler) || adayHaberler.length === 0) {
      return NextResponse.json({ ok: true, eklenen: 0 });
    }

    // 3. KATMAN: Kod tarafında benzerlik filtresi (hem veritabanındaki hem de bu turda seçilen haberlere karşı)
    const onaylananHaberler = [];
    const karsilastirmaHavuzu = [...mevcutHaberListesi];

    for (const aday of adayHaberler) {
      if (!aday.baslik || !aday.net_bilgi) continue;
      if (aday.kaynak_url && mevcutUrller.has(aday.kaynak_url)) continue;

      const cokBenzerVarMi = karsilastirmaHavuzu.some(
        (mevcut) => benzerlikSkoru(aday, mevcut) >= 0.45
      );

      if (!cokBenzerVarMi) {
        onaylananHaberler.push(aday);
        karsilastirmaHavuzu.push(aday);
        if (aday.kaynak_url) mevcutUrller.add(aday.kaynak_url);
      }
    }

    if (onaylananHaberler.length === 0) {
      return NextResponse.json({ ok: true, eklenen: 0 });
    }

    const { data: eklenenler, error } = await supabase
      .from('haberler')
      .insert(onaylananHaberler)
      .select();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Kritik gelişme (onem_puani >= 8) varsa push bildirimi gönder
    const kritikHaber = (eklenenler || []).find((h) => (h.onem_puani || 0) >= 8);
    if (kritikHaber && process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
      webpush.setVapidDetails(
        'mailto:iletisim@perspektif.app',
        process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY.replace(/['"\s]/g, ''),
        process.env.VAPID_PRIVATE_KEY.replace(/['"\s]/g, '')
      );

      const { data: abonelikler } = await supabase.from('bildirim_abonelikleri').select('*');
      if (abonelikler && abonelikler.length > 0) {
        const payload = JSON.stringify({
          title: `PERSPEKTİF • ${kritikHaber.kategori}`,
          body: kritikHaber.baslik,
          url: '/',
        });

        await Promise.allSettled(
          abonelikler.map(async (abone) => {
            try {
              await webpush.sendNotification(
                { endpoint: abone.endpoint, keys: { p256dh: abone.p256dh, auth: abone.auth } },
                payload
              );
            } catch (err) {
              if (err.statusCode === 410 || err.statusCode === 404) {
                await supabase.from('bildirim_abonelikleri').delete().eq('id', abone.id);
              }
            }
          })
        );
      }
    }

    return NextResponse.json({ ok: true, eklenen: eklenenler?.length || 0 });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Tarama hatası' }, { status: 500 });
  }
}
