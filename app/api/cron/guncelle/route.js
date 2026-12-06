import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../../lib/supabase';
import webpush from 'web-push';

export const dynamic = 'force-dynamic';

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

function benzerlikSkoru(yeniHaber, mevcutHaber) {
  const k1 = kelimeSetiCikar(yeniHaber.baslik);
  const k2 = kelimeSetiCikar(mevcutHaber.baslik);

  if (k1.size === 0 || k2.size === 0) return 0;

  let ortakKelime = 0;
  k1.forEach((k) => {
    if (k2.has(k)) ortakKelime++;
  });

  const minBoyut = Math.min(k1.size, k2.size);
  return ortakKelime / minBoyut;
}

async function rssCek(kaynak) {
  try {
    const res = await fetch(kaynak.url, { next: { revalidate: 0 }, signal: AbortSignal.timeout(7000) });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = [...xml.matchAll(/<item[\s\S]*?<\/item>/gi)].slice(0, 8);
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

    // Veritabanındaki son 500 haberin URL ve başlıklarını çek
    const { data: mevcutKayitlar } = await supabase
      .from('haberler')
      .select('baslik, net_bilgi, kaynak_url, kilit_aktorler, created_at')
      .order('created_at', { ascending: false })
      .limit(500);

    const tumMevcutListe = mevcutKayitlar || [];

    // Son 10 dakika içinde tarama yapıldıysa gereksiz API çağrısını önle
    if (tumMevcutListe.length > 0) {
      const enSonTarih = new Date(tumMevcutListe[0].created_at).getTime();
      if (Date.now() - enSonTarih < 10 * 60 * 1000) {
        return NextResponse.json({ bekleme: true, mesaj: 'Akış zaten güncel (son 10 dk içinde tarandı).' });
      }
    }

    const mevcutUrller = new Set(tumMevcutListe.map((h) => h.kaynak_url).filter(Boolean));
    const sonBasliklarOzet = tumMevcutListe
      .slice(0, 30)
      .map((h) => `- ${h.baslik}`)
      .join('\n');

    const tumSonuclar = await Promise.all(RSS_KAYNAKLARI.map(rssCek));
    const hamHaberler = tumSonuclar
      .flat()
      .filter((h) => !mevcutUrller.has(h.link))
      .slice(0, 45);

    if (hamHaberler.length === 0) {
      return NextResponse.json({ ok: true, eklenen: 0, detay: 'RSS kaynaklarında yeni URL bulunamadı.' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'GEMINI_API_KEY eksik' }, { status: 500 });
    }

    const prompt = `Sen Siyaset Bilimi, Uluslararası İlişkiler ve Küresel Ekonomi alanında uzman kıdemli bir dış politika editörüsün.
Aşağıdaki ham haber akışından analize değer en fazla 5 haberi seç ve Türkçe olarak derinlemesine analiz et.

MÜKERRER ÖNLEME KURALI:
1. Aşağıdaki listede yer alan başlıklarla BİREBİR AYNI haberi tekrar yazma. Ancak aynı bölgede yaşanan YENİ ve FARKLI bir gelişme varsa mutlaka al.
2. Ham listede aynı olayı anlatan birden fazla ajans haberi varsa sadece en kapsamlı 1 tanesini seç.
3. "kaynak_url" alanına mutlaka ilgili ham haberin URL'sini birebir kopyala.

SİTEMİZDE ZATEN VAR OLAN SON BAŞLIKLAR:
${sonBasliklarOzet || '(Henüz kayıt yok)'}

YENİ HAM HABER AKIŞI:
${hamHaberler.map((h, i) => `[${i + 1}] (${h.kaynak}) ${h.title} | ${h.desc} | URL: ${h.link}`).join('\n')}

Çıktıyı SADECE geçerli bir JSON dizisi olarak döndür (başka hiçbir ek alan ekleme):
[
  {
    "kategori": "Türkiye" | "Dış Politika" | "Ortadoğu & Avrasya" | "Ekonomi",
    "baslik": "Çarpıcı, ciddi gazete manşeti",
    "net_bilgi": "Olayın ne olduğunu özetleyen 2 net cümle",
    "arka_plan": "Olayın tarihsel, diplomatik ve jeopolitik arka planını açıklayan 2-3 paragraf (paragraflar arası \\n\\n kullan)",
    "olasi_etkiler": ["Stratejik sonuç 1", "Stratejik sonuç 2"],
    "kilit_aktorler": ["İsim/Kurum (Görevi/Rolü)"],
    "onem_puani": 1-10 arası tam sayı (PUANLAMA KURALI: Standart diplomatik görüşme, rutin açıklama ve olağan ekonomik haberlere 5, 6 veya 7 ver. YALNIZCA savaş/çatışma ilanı, büyük yaptırım kararı, lider suikastı/istifası veya küresel piyasaları sarsan acil kırılma anlarına 8, 9 veya 10 ver. Seçilen haberlerin çoğunluğu 6-7 bandında kalmalıdır),
    "kaynak_url": "Haberin orijinal URL'si"
  }
]`;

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
      return NextResponse.json({
        ok: false,
        eklenen: 0,
        hata: geminiData?.error?.message || 'Gemini API hatası',
      });
    }

    const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
    const temizJson = rawText.replace(/```json|```/g, '').trim();
    const adayHaberler = JSON.parse(temizJson);

    if (!Array.isArray(adayHaberler) || adayHaberler.length === 0) {
      return NextResponse.json({
        ok: true,
        eklenen: 0,
        detay: `Ham haber: ${hamHaberler.length}, Gemini aday üretmedi.`,
      });
    }

    const onaylananHaberler = [];
    const karsilastirmaHavuzu = tumMevcutListe.slice(0, 60);

    for (const aday of adayHaberler) {
      if (!aday.baslik || !aday.net_bilgi) continue;
      if (aday.kaynak_url && mevcutUrller.has(aday.kaynak_url)) continue;

      const cokBenzerVarMi = karsilastirmaHavuzu.some(
        (mevcut) => benzerlikSkoru(aday, mevcut) >= 0.62
      );

      if (!cokBenzerVarMi) {
        onaylananHaberler.push({
          kategori: aday.kategori || 'Dış Politika',
          baslik: aday.baslik,
          net_bilgi: aday.net_bilgi,
          arka_plan: aday.arka_plan || '',
          olasi_etkiler: Array.isArray(aday.olasi_etkiler) ? aday.olasi_etkiler : [],
          kilit_aktorler: Array.isArray(aday.kilit_aktorler) ? aday.kilit_aktorler : [],
          onem_puani: Number(aday.onem_puani) || 5,
          kaynak_url: aday.kaynak_url || null,
        });
        karsilastirmaHavuzu.push(aday);
        if (aday.kaynak_url) mevcutUrller.add(aday.kaynak_url);
      }
    }

    if (onaylananHaberler.length === 0) {
      return NextResponse.json({
        ok: true,
        eklenen: 0,
        detay: `Gemini ${adayHaberler.length} aday üretti ama hepsi mevcut başlıklarla benzer bulundu.`,
      });
    }

    // Çakışan URL olsa bile hata fırlatmadan sadece yeni olanları ekler
    const { data: eklenenler, error } = await supabase
      .from('haberler')
      .upsert(onaylananHaberler, { onConflict: 'kaynak_url', ignoreDuplicates: true })
      .select();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Kritik gelişme (onem_puani >= 8) varsa push bildirimi gönder
    const kritikHaber = (eklenenler || []).find((h) => (h.onem_puani || 0) >= 8);
    if (kritikHaber && process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
      webpush.setVapidDetails(
        'mailto:00dogukandemir@gmail.com',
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
