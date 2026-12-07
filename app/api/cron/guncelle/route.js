import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../../lib/supabase';
import { istekYetkiliMi } from '../../../../lib/yetki';
import { abonelereBildirimGonder } from '../../../../lib/webpush';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Küresel ve yerel RSS haber kaynakları
const RSS_KAYNAKLARI = [
  // Türkiye Siyaset, Dış Politika & Ekonomi
  { ad: 'AA Gündem', url: 'https://www.aa.com.tr/tr/rss/default?cat=guncel' },
  { ad: 'AA Dünya', url: 'https://www.aa.com.tr/tr/rss/default?cat=dunya' },
  { ad: 'AA Ekonomi', url: 'https://www.aa.com.tr/tr/rss/default?cat=ekonomi' },
  { ad: 'BBC Türkçe', url: 'https://feeds.bbci.co.uk/turkce/rss.xml' },
  { ad: 'DW Türkçe', url: 'https://rss.dw.com/xml/rss-tur-all' },

  // Küresel Ana Akım & Avrupa
  { ad: 'BBC World', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
  { ad: 'Politico Europe', url: 'https://www.politico.eu/feed/' },
  { ad: 'Euronews', url: 'https://www.euronews.com/rss?format=mrss&level=theme&name=news' },
  { ad: 'France 24', url: 'https://www.france24.com/en/rss' },
  { ad: 'DW World', url: 'https://rss.dw.com/rdf/rss-en-world' },
  { ad: 'The Guardian World', url: 'https://www.theguardian.com/world/rss' },
  { ad: 'NPR World', url: 'https://feeds.npr.org/1004/rss.xml' },

  // Jeopolitik, Asya & Ortadoğu
  { ad: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml' },
  { ad: 'Middle East Eye', url: 'https://www.middleeasteye.net/rss' },
  { ad: 'The Diplomat', url: 'https://thediplomat.com/feed/' },
  { ad: 'SCMP Asia', url: 'https://www.scmp.com/rss/91/feed' },
  { ad: 'TASS World', url: 'https://tass.com/rss/v2.xml' },

  // Küresel Ekonomi & Enerji
  { ad: 'CNBC World', url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100727362' },
  { ad: 'MarketWatch', url: 'https://feeds.content.dowjones.io/public/rss/mw_topstories' },
];

const DURAK_KELIMELER = new Set([
  've', 'ile', 'için', 'bir', 'bu', 'da', 'de', 'olan', 'olarak', 'göre',
  'daha', 'yeni', 'son', 'üzerine', 'karşı', 'arasında', 'karar', 'açıklama',
  'the', 'and', 'for', 'with', 'from', 'that', 'after', 'over', 'into', 'says',
  'türkiye', 'dünya', 'haberi', 'son dakika', 'gündem', 'ülke', 'bakanı', 'başkanı',
  'hükümeti', 'devlet', 'uluslararası', 'küresel', 'bölgesel', 'önemli', 'kritik'
]);

const ESANLAMLI_HARITA = {
  'fed': 'merkezbankasi',
  'tcmb': 'merkezbankasi',
  'ecb': 'merkezbankasi',
  'ab': 'avrupabirligi',
  'eu': 'avrupabirligi',
  'bm': 'birlesmismilletler',
  'un': 'birlesmismilletler',
  'nato': 'nato',
  'imf': 'imf',
  'opec': 'opec',
};

const GECERLI_KONU_EKSENLERI = new Set(['siyaset', 'ekonomi', 'guvenlik', 'enerji']);

// Türkçe metni karşılaştırma için sadeleştirir. toLowerCase() "İ" harfini
// "i" + birleşik nokta (U+0307) olarak parçalıyor, büyük "I" ise "ı" oluyor;
// bu yüzden "İran" ile "IRAN" hiç eşleşmiyordu. Türkçe küçük harfe çevirip
// ı'yı i'ye katlıyor, aksanları (ç, ğ, ö, ş, ü) ASCII tabanına indiriyoruz.
function metniSadelestir(metin) {
  return (metin || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '');
}

const DURAK_KELIMELER_NORM = new Set([...DURAK_KELIMELER].map(metniSadelestir));

function metinNormalizeEt(metin) {
  if (!metin) return '';
  return metniSadelestir(metin)
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .map((k) => ESANLAMLI_HARITA[k] || k)
    .join(' ');
}

function kelimeSetiCikar(metin) {
  const norm = metinNormalizeEt(metin);
  if (!norm) return new Set();
  const kelimeler = norm
    .split(/\s+/)
    .filter((k) => k.length > 2 && !DURAK_KELIMELER_NORM.has(k));
  return new Set(kelimeler);
}

function aktorSetiCikar(aktorListesi) {
  const set = new Set();
  (aktorListesi || []).forEach((a) => {
    const temiz = a.split('(').at(0).trim();
    kelimeSetiCikar(temiz).forEach((k) => set.add(k));
  });
  return set;
}

function ozelIsimleriCikar(metin) {
  if (!metin) return new Set();
  // \b yalnızca ASCII harfleri kelime karakteri saydığı için "İran", "Çin",
  // "Şam", "Ürdün" gibi jeopolitik haberlerin özel isimleri hiç yakalanmıyordu.
  const eslesmeler = (metin.match(/[\p{L}\p{N}]+/gu) || []).filter(
    (w) => /^\p{Lu}/u.test(w) && w.length > 2
  );
  const temiz = eslesmeler
    .map(metniSadelestir)
    .map((w) => ESANLAMLI_HARITA[w] || w)
    .filter((w) => !DURAK_KELIMELER_NORM.has(w) && w.length > 2);
  return new Set(temiz);
}

function benzerlikSkoru(yeniHaber, mevcutHaber) {
  const yeniMetin = `${yeniHaber.baslik || ''} ${yeniHaber.net_bilgi || ''}`;
  const mevcutMetin = `${mevcutHaber.baslik || ''} ${mevcutHaber.net_bilgi || ''}`;

  const k1 = kelimeSetiCikar(yeniMetin);
  const k2 = kelimeSetiCikar(mevcutMetin);
  if (k1.size === 0 || k2.size === 0) return 0;

  let ortakKelime = 0;
  k1.forEach((k) => {
    if (k2.has(k)) ortakKelime++;
  });

  // Kesişim yerine Dice katsayısı: kısa başlıkların uzun metin içinde
  // "tamamen" bulunup yanlışlıkla mükerrer sayılmasını engeller.
  const genelOran = (2 * ortakKelime) / (k1.size + k2.size);

  const b1 = kelimeSetiCikar(yeniHaber.baslik);
  const b2 = kelimeSetiCikar(mevcutHaber.baslik);
  let ortakBaslik = 0;
  b1.forEach((k) => {
    if (b2.has(k)) ortakBaslik++;
  });
  const baslikOrani =
    b1.size > 0 && b2.size > 0 ? (2 * ortakBaslik) / (b1.size + b2.size) : 0;

  const o1 = ozelIsimleriCikar(`${yeniHaber.baslik} ${yeniHaber.net_bilgi}`);
  const o2 = ozelIsimleriCikar(`${mevcutHaber.baslik} ${mevcutHaber.net_bilgi}`);
  let ortakOzelIsim = 0;
  o1.forEach((o) => {
    if (o2.has(o)) ortakOzelIsim++;
  });

  const a1 = aktorSetiCikar(yeniHaber.kilit_aktorler);
  const a2 = aktorSetiCikar(mevcutHaber.kilit_aktorler);
  let ortakAktor = 0;
  a1.forEach((a) => {
    if (a2.has(a)) ortakAktor++;
  });

  // Aynı olayın tekrarı: hem başlık hem içerik belirgin biçimde örtüşmeli.
  if (ortakOzelIsim >= 3 && baslikOrani >= 0.34) return 0.95;
  if (ortakAktor >= 2 && baslikOrani >= 0.42 && ortakKelime >= 3) return 0.9;

  return Math.max(baslikOrani, genelOran * 0.9);
}

async function rssCek(kaynak) {
  try {
    const res = await fetch(kaynak.url, { next: { revalidate: 0 }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = [...xml.matchAll(/<item[\s\S]*?<\/item>/gi)].slice(0, 4);
    return items.map((m) => {
      const blok = m.at(0);
      const title = (blok.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/i)?.at(1) ||
                     blok.match(/<title>([\s\S]*?)<\/title>/i)?.at(1) || '').trim();
      const link = (blok.match(/<link><!\[CDATA\[([\s\S]*?)\]\]><\/link>/i)?.at(1) ||
                    blok.match(/<link>([\s\S]*?)<\/link>/i)?.at(1) || '').trim();
      const desc = (blok.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/i)?.at(1) ||
                    blok.match(/<description>([\s\S]*?)<\/description>/i)?.at(1) || '')
                    .replace(/<[^>]+>/g, ' ')
                    .replace(/\s+/g, ' ')
                    .trim()
                    .slice(0, 260);
      return { kaynak: kaynak.ad, title, link, desc };
    }).filter((x) => x.title && x.link);
  } catch {
    return [];
  }
}

function dengeliHavuzOlustur(kaynakListeleri, mevcutUrller, maxLimit = 36) {
  const dengeliListe = [];
  const maxUzunluk = Math.max(...kaynakListeleri.map((l) => l.length), 0);

  for (let i = 0; i < maxUzunluk; i++) {
    for (const liste of kaynakListeleri) {
      const haber = liste[i];
      if (haber && !mevcutUrller.has(haber.link)) {
        dengeliListe.push(haber);
        if (dengeliListe.length >= maxLimit) return dengeliListe;
      }
    }
  }
  return dengeliListe;
}

async function geminiYedekliCagir(apiKey, prompt) {
  let modeller = [
    'gemini-3.1-flash-lite-preview',
    'gemini-3-flash-preview',
    'gemma-3-27b-it',
  ];

  try {
    const listeRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
    );
    if (listeRes.ok) {
      const listeData = await listeRes.json();
      const uygunModeller = (listeData.models || [])
        .filter(
          (m) =>
            m.supportedGenerationMethods?.includes('generateContent') &&
            !m.name.includes('pro') &&
            !m.name.includes('tts') &&
            !m.name.includes('audio') &&
            !m.name.includes('image') &&
            !m.name.includes('vision') &&
            !m.name.includes('thinking') &&
            !m.name.includes('exp') &&
            !m.name.includes('embedding') &&
            !m.name.includes('aqa')
        )
        .map((m) => m.name.replace('models/', ''));

      if (uygunModeller.length > 0) {
        const liteModel = uygunModeller.find((ad) => ad.includes('3.1-flash-lite')) || uygunModeller.find((ad) => ad.includes('flash-lite'));
        const flashModel = uygunModeller.find((ad) => ad.includes('3-flash')) || uygunModeller.find((ad) => ad.includes('flash') && !ad.includes('flash-lite'));
        const gemmaModel = uygunModeller.find((ad) => ad.includes('gemma') && ad.includes('27b')) || uygunModeller.find((ad) => ad.includes('gemma'));

        const secilenler = [liteModel, flashModel, gemmaModel].filter(Boolean);
        if (secilenler.length > 0) {
          modeller = [...new Set(secilenler)];
        }
      }
    }
  } catch {}

  let sonHataMesaji = 'Gemini API hatası';

  for (let i = 0; i < modeller.length; i++) {
    const modelAdi = modeller[i];
    const gemmaMi = modelAdi.startsWith('gemma');

    try {
      const generationConfig = {
        temperature: 0.2,
        maxOutputTokens: 12288,
      };

      if (!gemmaMi) {
        generationConfig.responseMimeType = 'application/json';
      }

      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelAdi}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig,
          }),
        }
      );

      const geminiData = await geminiRes.json();

      if (geminiRes.ok) {
        return { ok: true, data: geminiData, model: modelAdi };
      }

      sonHataMesaji = `[${modelAdi}] ${geminiData?.error?.message || `HTTP ${geminiRes.status}`}`;

      if (i < modeller.length - 1) {
        await new Promise((r) => setTimeout(r, 1000));
      }
    } catch (err) {
      sonHataMesaji = `[${modelAdi}] ${err?.message || 'Bağlantı hatası'}`;
    }
  }

  return { ok: false, hata: `${sonHataMesaji} (Denenen: ${modeller.join(', ')})` };
}

export async function GET(request) {
  const yetki = await istekYetkiliMi(request);
  if (!yetki.ok) {
    return NextResponse.json({ error: yetki.hata }, { status: yetki.status });
  }

  try {
    const supabase = getServiceSupabase();

    const { data: mevcutKayitlar } = await supabase
      .from('haberler')
      .select('id, kategori, baslik, net_bilgi, kaynak_url, kilit_aktorler, ongoruler, created_at')
      .order('created_at', { ascending: false })
      .limit(300);

    const tumMevcutListe = mevcutKayitlar || [];

    if (tumMevcutListe.length > 0) {
      const enSonTarih = new Date(tumMevcutListe.at(0).created_at).getTime();
      if (Date.now() - enSonTarih < 10 * 60 * 1000) {
        return NextResponse.json({ bekleme: true, mesaj: 'Akış zaten güncel (son 10 dk içinde tarandı).' });
      }
    }

    const mevcutUrller = new Set(tumMevcutListe.map((h) => h.kaynak_url).filter(Boolean));

    const sonBasliklarOzet = tumMevcutListe
      .slice(0, 35)
      .map((h) => `- [${h.kategori}] ${h.baslik}`)
      .join('\n');

    const bekleyenOngoruler = tumMevcutListe
      .filter((h) => h.ongoruler?.tahmin && h.ongoruler?.durum === 'bekliyor')
      .slice(0, 5);

    const tumSonuclar = await Promise.all(RSS_KAYNAKLARI.map(rssCek));
    const hamHaberler = dengeliHavuzOlustur(tumSonuclar, mevcutUrller, 36);

    if (hamHaberler.length === 0) {
      return NextResponse.json({ ok: true, eklenen: 0, detay: 'RSS kaynaklarında yeni URL bulunamadı.' });
    }

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return NextResponse.json({ error: 'GEMINI_API_KEY eksik' }, { status: 500 });
    }

    const ongorulerMetni = bekleyenOngoruler.length > 0
      ? bekleyenOngoruler.map((h) => `[ID: ${h.id}] Haber: "${h.baslik}" -> Öngörü: "${h.ongoruler.tahmin}"`).join('\n')
      : '(Bekleyen öngörü yok)';

    const prompt = `Sen Siyaset Bilimi, Uluslararası İlişkiler ve Küresel Ekonomi alanında uzman kıdemli bir stratejik istihbarat başeditörüsün.
Aşağıdaki ham haber akışından analize değer en fazla 8 benzersiz haberi seç ve Türkçe olarak derinlemesine, çok boyutlu analiz et.

MÜKERRER & ÇAPRAZ KAYNAK ÖNLEME KURALI:
1. Aşağıdaki "SİTEMİZDE ZATEN VAR OLAN SON HABERLER" listesini (TÜM KATEGORİLER DAHİL) dikkatle tara.
2. Dili, kaynağı veya kategorisi farklı olsa bile AYNI OLAYI, AYNI AÇIKLAMAYI veya AYNI KARARI konu alan hiçbir haberi tekrar seçme. Ancak aynı konunun YENİ GELİŞMESİ (yeni karar, yeni rakam, yeni açıklama, yeni tur/ziyaret) ayrı haberdir; bunları stratejik değeri varsa seç.
3. Yeni ham haber listesinin kendi içinde de aynı olayı anlatan 2 farklı ajans haberi varsa sadece 1 tanesini seç.
4. Seçtiğin haberlerin farklı coğrafya ve kategorilere dengeli dağılmasına özen göster.
5. "kaynak_url" alanına mutlaka ilgili ham haberin URL'sini birebir kopyala.
6. Listeden yeterli sayıda farklı olay bulabiliyorsan 8'e kadar doldur; aynı olayı bölerek yapay sayı üretme.

SİTEMİZDE ZATEN VAR OLAN SON HABERLER:
${sonBasliklarOzet || '(Henüz kayıt yok)'}

DOĞRULANMAYI BEKLEYEN GEÇMİŞ ÖNGÖRÜLER:
${ongorulerMetni}

YENİ HAM HABER AKIŞI:
${hamHaberler.map((h, i) => `[${i + 1}] (${h.kaynak}) ${h.title} | ${h.desc} | URL: ${h.link}`).join('\n')}

Çıktıyı SADECE geçerli bir JSON objesi olarak döndür:
{
  "yeni_haberler": [
    {
      "kategori": "Türkiye" | "Dış Politika" | "Ortadoğu & Avrasya" | "Ekonomi",
      "konu_ekseni": "siyaset" | "ekonomi" | "guvenlik" | "enerji",
      "baslik": "Çarpıcı, ciddi gazete manşeti",
      "net_bilgi": "Olayın ne olduğunu özetleyen 2 net cümle",
      "arka_plan": "Olayın tarihsel, diplomatik ve jeopolitik arka planını açıklayan 2 paragraf (paragraflar arası \\n\\n kullan)",
      "karsit_tezler": {
        "bati_okumasi": "Washington/Brüksel ve küresel piyasaların bu olayı nasıl okuduğu (1-2 net cümle)",
        "bolgesel_okuma": "Ankara, Moskova, Pekin veya ilgili bölgesel aktörlerin karşı perspektifi (1-2 net cümle)",
        "kor_nokta": "Ana akım medyanın manşete taşımadığı asıl pazarlık, zamanlama veya iç siyaset hesabı (1-2 net cümle)"
      },
      "somut_etki": {
        "turkiye_etkisi": "Türkiye'nin dış politikası, ticareti veya piyasalarına doğrudan yansıması (1-2 cümle)",
        "cuzdan_etkisi": "Sıradan vatandaşın alım gücüne, akaryakıta, dövize veya gündelik hayata olası etkisi (1 cümle)",
        "kazananlar": ["Kazanan aktör/sektör 1", "Kazanan aktör/sektör 2"],
        "kaybedenler": ["Kaybeden aktör/sektör 1", "Kaybeden aktör/sektör 2"]
      },
      "ongoruler": {
        "tahmin": "Bu gelişmeye dayanarak önümüzdeki 30 gün içinde gerçekleşmesi beklenen ölçülebilir 1 somut siyasi/ekonomik adım",
        "durum": "bekliyor",
        "kanit": ""
      },
      "olasi_etkiler": ["Stratejik sonuç 1", "Stratejik sonuç 2"],
      "kilit_aktorler": ["İsim/Kurum (Görevi/Rolü)"],
      "onem_puani": 1-10 arası tam sayı,
      "kaynak_url": "Haberin orijinal URL'si"
    }
  ],
  "dogrulanan_ongoruler": [
    {
      "id": "Bekleyen öngörünün ID'si",
      "durum": "tuttu" | "degisti",
      "kanit": "Öngörünün neden tuttuğunu veya senaryonun nasıl değiştiğini açıklayan 1 net cümle"
    }
  ]
}`;

    const geminiSonuc = await geminiYedekliCagir(apiKey, prompt);
    if (!geminiSonuc.ok) {
      return NextResponse.json({
        ok: false,
        eklenen: 0,
        hata: geminiSonuc.hata,
      });
    }

    const geminiData = geminiSonuc.data;
    // Düşünme (thought: true) parçasını atlayıp asıl JSON çıktısını alıyoruz
    const parcalar = geminiData?.candidates?.at(0)?.content?.parts || [];
    const rawText = (parcalar.find((p) => !p.thought && p.text) || parcalar.at(-1))?.text || '{}';

    const temizJson = rawText
      .replace(/```json|```/g, '')
      .replace(/,\s*([}\]])/g, '$1')
      .trim();

    let sonucObj;
    try {
      sonucObj = JSON.parse(temizJson);
    } catch {
      const kurtarilanHaberler = [];
      const eslesmeler = temizJson.match(/\{\s*"kategori"[\s\S]*?"kaynak_url"\s*:\s*"[^"]*"\s*\}/g) || [];
      for (const parca of eslesmeler) {
        try {
          kurtarilanHaberler.push(JSON.parse(parca.replace(/,\s*([}\]])/g, '$1')));
        } catch {}
      }
      sonucObj = { yeni_haberler: kurtarilanHaberler, dogrulanan_ongoruler: [] };
    }

    if (Array.isArray(sonucObj.dogrulanan_ongoruler) && sonucObj.dogrulanan_ongoruler.length > 0) {
      for (const dog of sonucObj.dogrulanan_ongoruler) {
        if (!dog.id || !['tuttu', 'degisti'].includes(dog.durum)) continue;
        const hedefHaber = bekleyenOngoruler.find((x) => String(x.id) === String(dog.id));
        if (hedefHaber) {
          await supabase
            .from('haberler')
            .update({
              ongoruler: {
                ...hedefHaber.ongoruler,
                durum: dog.durum,
                kanit: dog.kanit || '',
              },
            })
            .eq('id', hedefHaber.id);
        }
      }
    }

    const adayHaberler = Array.isArray(sonucObj.yeni_haberler) ? sonucObj.yeni_haberler : [];
    if (adayHaberler.length === 0) {
      return NextResponse.json({
        ok: true,
        eklenen: 0,
        model: geminiSonuc.model,
        detay: `Ham haber: ${hamHaberler.length}, model yeni aday üretmedi.`,
        ornekCikti: temizJson.slice(0, 300),
      });
    }

    const onaylananHaberler = [];
    const reddedilenler = [];
    const karsilastirmaHavuzu = tumMevcutListe.slice(0, 150);

    for (const aday of adayHaberler) {
      if (onaylananHaberler.length >= 8) break;
      if (!aday.baslik || !aday.net_bilgi) continue;
      if (aday.kaynak_url && mevcutUrller.has(aday.kaynak_url)) continue;

      const enYakin = karsilastirmaHavuzu
        .map((mevcut) => ({ mevcut, skor: benzerlikSkoru(aday, mevcut) }))
        .sort((a, b) => b.skor - a.skor)[0];

      if (enYakin && enYakin.skor >= 0.55) {
        reddedilenler.push({
          baslik: aday.baslik,
          skor: Number(enYakin.skor.toFixed(2)),
          benzer: enYakin.mevcut.baslik,
        });
      } else {
        const kategori = aday.kategori || 'Dış Politika';
        let konuEkseni = (aday.konu_ekseni || '').toLowerCase().trim();
        if (!GECERLI_KONU_EKSENLERI.has(konuEkseni)) {
          konuEkseni = kategori === 'Ekonomi' ? 'ekonomi' : 'siyaset';
        }

        const yeniKayit = {
          kategori,
          konu_ekseni: konuEkseni,
          baslik: aday.baslik,
          net_bilgi: aday.net_bilgi,
          arka_plan: aday.arka_plan || '',
          karsit_tezler: aday.karsit_tezler || {},
          somut_etki: aday.somut_etki || {},
          ongoruler: aday.ongoruler || {},
          olasi_etkiler: Array.isArray(aday.olasi_etkiler) ? aday.olasi_etkiler : [],
          kilit_aktorler: Array.isArray(aday.kilit_aktorler) ? aday.kilit_aktorler : [],
          onem_puani: Number(aday.onem_puani) || 5,
          kaynak_url: aday.kaynak_url || null,
        };

        onaylananHaberler.push(yeniKayit);
        karsilastirmaHavuzu.push(yeniKayit);
        if (aday.kaynak_url) mevcutUrller.add(aday.kaynak_url);
      }
    }

    if (onaylananHaberler.length === 0) {
      return NextResponse.json({
        ok: true,
        eklenen: 0,
        model: geminiSonuc.model,
        aday: adayHaberler.length,
        reddedilenler: reddedilenler.slice(0, 6),
        detay: `Model ${adayHaberler.length} aday üretti; ${reddedilenler.length} tanesi mevcut haberlerle aynı olay, kalanı eksik alanlı olduğu için eklenmedi.`,
      });
    }

    const { data: eklenenler, error } = await supabase
      .from('haberler')
      .upsert(onaylananHaberler, { onConflict: 'kaynak_url', ignoreDuplicates: true })
      .select();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // En yüksek önem puanlı haber kritik sayılır; yalnızca o bildirilir.
    const kritikHaber = (eklenenler || [])
      .filter((h) => (h.onem_puani || 0) >= 8)
      .sort((a, b) => (b.onem_puani || 0) - (a.onem_puani || 0))[0];

    let bildirim = null;

    if (kritikHaber) {
      const { data: tumAbonelikler } = await supabase
        .from('bildirim_abonelikleri')
        .select('id, endpoint, p256dh, auth');

      // Anahtarı boş abonelikler push servisinde reddedilir; hiç göndermeyelim.
      const abonelikler = (tumAbonelikler || []).filter((a) => a.p256dh && a.auth);

      if (abonelikler.length > 0) {
        const payload = JSON.stringify({
          title: `PERSPEKTİF • ${kritikHaber.kategori}`,
          body: kritikHaber.baslik,
          url: '/',
        });

        const gonderim = await abonelereBildirimGonder({ supabase, abonelikler, payload });
        bildirim = {
          gonderilen: gonderim.gonderilen,
          abonelik: abonelikler.length,
          hata: gonderim.hata || null,
          hatalar: (gonderim.hatalar || []).slice(0, 3),
        };
      } else {
        bildirim = { gonderilen: 0, abonelik: 0, hata: 'Kayıtlı push aboneliği yok.' };
      }
    }

    return NextResponse.json({
      ok: true,
      eklenen: eklenenler?.length || 0,
      model: geminiSonuc.model,
      aday: adayHaberler.length,
      reddedilenler: reddedilenler.slice(0, 6),
      kritik: kritikHaber
        ? { id: kritikHaber.id, baslik: kritikHaber.baslik, onem: kritikHaber.onem_puani }
        : null,
      bildirim,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Tarama hatası' }, { status: 500 });
  }
}
