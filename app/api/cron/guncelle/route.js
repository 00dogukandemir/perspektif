import { NextResponse } from 'next/server';
import Parser from 'rss-parser';
import webpush from 'web-push';
import { getServiceSupabase } from '../../../../lib/supabase';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const RSS_KAYNAKLARI = [
  { url: 'https://tr.euronews.com/rss', varsayilanKat: 'Dış Politika', kaynakAdi: 'Euronews' },
  { url: 'https://www.politico.eu/feed/', varsayilanKat: 'Dış Politika', kaynakAdi: 'Politico Europe' },
  { url: 'https://www.france24.com/en/rss', varsayilanKat: 'Dış Politika', kaynakAdi: 'France 24' },
  { url: 'https://rss.dw.com/xml/rss-tur-all', varsayilanKat: 'Dış Politika', kaynakAdi: 'DW Türkçe' },
  { url: 'https://www.aljazeera.com/xml/rss/all.xml', varsayilanKat: 'Ortadoğu & Avrasya', kaynakAdi: 'Al Jazeera' },
  { url: 'https://www.middleeasteye.net/rss', varsayilanKat: 'Ortadoğu & Avrasya', kaynakAdi: 'Middle East Eye' },
  { url: 'https://thediplomat.com/feed/', varsayilanKat: 'Ortadoğu & Avrasya', kaynakAdi: 'The Diplomat' },
  { url: 'https://www.aa.com.tr/tr/rss/default?cat=dunya', varsayilanKat: 'Dış Politika', kaynakAdi: 'Anadolu Ajansı' },
  { url: 'https://www.aa.com.tr/tr/rss/default?cat=ekonomi', varsayilanKat: 'Ekonomi', kaynakAdi: 'AA Ekonomi' },
  { url: 'https://feeds.bbci.co.uk/turkce/rss.xml', varsayilanKat: 'Dış Politika', kaynakAdi: 'BBC Türkçe' },
];

async function topluGeminiAnalizEt(haberListesi, apiKey) {
  const haberMetinleri = haberListesi
    .map(
      (h, idx) =>
        `[${idx}] Kaynak: ${h.kaynakAdi} | Başlık: ${h.title} | İçerik: ${h.content.slice(0, 600)}`
    )
    .join('\n\n');

  const prompt = `Sen Uluslararası İlişkiler ve Siyaset Bilimi öğrencileri için yayın yapan PERSPEKTİF adlı dijital strateji gazetesinin baş editörüsün.
Aşağıdaki ${haberListesi.length} haberi (İngilizce olanları dış politika terminolojisiyle Türkçeye çevirerek) analiz et ve SADECE geçerli bir JSON dizisi (array) döndür. Markdown veya kod bloğu kullanma.

ÖNEM PUANI KURALLARI (Çok Titiz Uygula):
- 1-5: Rutin yerel asayiş, magazin, spor, sıradan açıklamalar veya düşük etkili gelişmeler (bunlar elenecek).
- 6-7: Uluslararası İlişkiler, diplomasi, dış politika veya makroekonomi açısından takip edilmesi gereken kayda değer gelişmeler.
- 8-10: Savaş/çatışma kırılmaları, kritik antlaşmalar, yaptırımlar, liderler zirvesi, rejim değişiklikleri veya küresel dengeleri etkileyen yüksek öncelikli gelişmeler.

Haberler:
${haberMetinleri}

İstenen JSON Formatı (Her haber için bir obje, aynı sırayla):
[
  {
    "index": 0,
    "baslik": "Ciddi, analitik ve net bir dış politika / siyaset manşeti (Türkçe)",
    "net_bilgi": "Ana akış kartında görünecek; ne olduğunu net ve olgusal biçimde özetleyen 2 cümlelik spot giriş",
    "arka_plan": "Habere tıklandığında okunacak; olayın tüm detaylarına, perde arkasına, tarafların tezlerine, tarihsel ve jeopolitik bağlamına inen, akıcı bir gazete makalesi üslubunda yazılmış en az 2 uzun paragraf (paragraflar arasına \\n\\n koy)",
    "kilit_aktorler": ["En fazla 4 aktör; sadece isim ve gerekiyorsa 1-2 kelimelik çok kısa rol: Örn: ABD (Arabulucu), NATO"],
    "olasi_etkiler": ["Bölgesel veya küresel dengelere olası etki 1", "Diplomatik / ekonomik sonuç 2"],
    "kategori": "Türkiye | Dış Politika | Ortadoğu & Avrasya | Ekonomi seçeneklerinden en uygunu",
    "onem_puani": 7
  }
]`;

  const res = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent',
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
  const rawText = (data.candidates?.[0]?.content?.parts?.[0]?.text || '')
    .replace(/```json|```/g, '')
    .trim();
  return JSON.parse(rawText);
}

async function kritikBildirimGonder(supabase, kritikHaber) {
  const pubKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privKey = process.env.VAPID_PRIVATE_KEY;
  if (!pubKey || !privKey || !kritikHaber) return 0;

  webpush.setVapidDetails('mailto:editor@perspektif.app', pubKey, privKey);

  const { data: aboneler } = await supabase.from('bildirim_abonelikleri').select('*');
  if (!aboneler || aboneler.length === 0) return 0;

  const payload = JSON.stringify({
    title: `PERSPEKTİF • ${kritikHaber.kategori}`,
    body: kritikHaber.baslik,
    url: '/',
  });

  let gonderilen = 0;
  await Promise.allSettled(
    aboneler.map(async (abone) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: abone.endpoint,
            keys: { p256dh: abone.p256dh, auth: abone.auth },
          },
          payload
        );
        gonderilen++;
      } catch (err) {
        if (err.statusCode === 404 || err.statusCode === 410) {
          await supabase.from('bildirim_abonelikleri').delete().eq('id', abone.id);
        }
      }
    })
  );

  return gonderilen;
}

export async function GET() {
  try {
    const supabase = getServiceSupabase();

    const { data: sonHaber } = await supabase
      .from('haberler')
      .select('created_at')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (sonHaber?.created_at) {
      const gecenSure = Date.now() - new Date(sonHaber.created_at).getTime();
      if (gecenSure < 5 * 60 * 1000) {
        return NextResponse.json({
          success: true,
          bekleme: true,
          eklenen: 0,
          mesaj: 'Son 5 dakika içinde güncelleme yapıldı, akış güncel.',
        });
      }
    }

    const parser = new Parser({
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PerspektifBot/1.0)' },
      timeout: 3000,
    });
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();

    const sonuclar = await Promise.allSettled(
      RSS_KAYNAKLARI.map(async (kaynak) => {
        const feed = await parser.parseURL(kaynak.url);
        return feed.items.slice(0, 6).map((item) => ({
          title: item.title || '',
          content: item.contentSnippet || item.content || '',
          link: item.link || '',
          kategori: kaynak.varsayilanKat,
          kaynakAdi: kaynak.kaynakAdi,
          tarih: item.isoDate ? new Date(item.isoDate).getTime() : Date.now(),
        }));
      })
    );

    let hamHaberler = [];
    for (const sonuc of sonuclar) {
      if (sonuc.status === 'fulfilled') hamHaberler.push(...sonuc.value);
    }

    hamHaberler.sort((a, b) => b.tarih - a.tarih);

    const linkler = hamHaberler.slice(0, 60).map((h) => h.link).filter(Boolean);
    const { data: mevcutlar } = await supabase
      .from('haberler')
      .select('kaynak_url')
      .in('kaynak_url', linkler);

    const mevcutSet = new Set((mevcutlar || []).map((m) => m.kaynak_url));
    const yeniHaberler = hamHaberler
      .filter((h) => h.link && !mevcutSet.has(h.link))
      .slice(0, 14);

    if (yeniHaberler.length === 0) {
      return NextResponse.json({
        success: true,
        cekilen_ham: hamHaberler.length,
        eklenen: 0,
        mesaj: 'Tüm güncel haberler zaten yayında.',
      });
    }

    const analizler = await topluGeminiAnalizEt(yeniHaberler, apiKey);

    let eklenenSayisi = 0;
    let elenenSayisi = 0;
    let enKritikHaber = null;

    for (const analiz of analizler) {
      const orijinal = yeniHaberler[analiz.index];
      if (!orijinal) continue;

      const puan = Number(analiz.onem_puani) || 5;
      if (puan < 6) {
        elenenSayisi++;
        continue;
      }

      const kayitObjesi = {
        baslik: analiz.baslik,
        net_bilgi: analiz.net_bilgi,
        arka_plan: analiz.arka_plan,
        kilit_aktorler: analiz.kilit_aktorler || [],
        olasi_etkiler: analiz.olasi_etkiler || [],
        kategori: analiz.kategori || orijinal.kategori,
        onem_puani: puan,
        kaynak_url: orijinal.link,
      };

      const { error: insertErr } = await supabase.from('haberler').insert(kayitObjesi);

      if (!insertErr) {
        eklenenSayisi++;
        if (puan >= 8 && (!enKritikHaber || puan > enKritikHaber.onem_puani)) {
          enKritikHaber = kayitObjesi;
        }
      }
    }

    let bildirimGonderilen = 0;
    if (enKritikHaber) {
      bildirimGonderilen = await kritikBildirimGonder(supabase, enKritikHaber);
    }

    return NextResponse.json({
      success: true,
      cekilen_ham: hamHaberler.length,
      eklenen: eklenenSayisi,
      elenen_dusuk_onem: elenenSayisi,
      bildirim_gonderilen: bildirimGonderilen,
    });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
