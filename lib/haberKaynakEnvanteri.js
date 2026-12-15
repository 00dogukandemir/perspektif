import { RSS_KAYNAKLARI } from './rssKaynaklari.js';

/**
 * PERSPEKTİF365 — kaynak envanteri (ilk kademe).
 *
 * "resmi_kurum" kaynakları birincil belge/açıklama kaynağıdır; bağımsız
 * gazetecilik yerine geçmez. RSS erişimi, yeniden yayınlama lisansı anlamına
 * gelmediğinden tüm adaylar izin incelemesi tamamlanana kadar pasiftir.
 */
export const HABER_KAYNAK_ENVANTERI = [
  {
    id: 'un-news-en',
    ad: 'UN News',
    tur: 'resmi_kurum',
    bolge: ['küresel'],
    diller: ['en'],
    konular: ['uluslararasi-iliskiler', 'guvenlik', 'insani-yardim', 'iklim'],
    feedUrl: 'https://news.un.org/feed/subscribe/en/news/all/rss.xml',
    webUrl: 'https://news.un.org/',
    durum: 'aday',
    izinDurumu: 'kosullar_incelenmeli',
    kullanim: 'başlık_kisa_aciklama_orijinal_link',
    not: 'BM sistemi ve uluslararası gündem için birincil kaynak; bağımsız doğrulama ile birlikte kullanılmalı.',
  },
  {
    id: 'eu-council',
    ad: 'Council of the European Union',
    tur: 'resmi_kurum',
    bolge: ['avrupa'],
    diller: ['en'],
    konular: ['ab', 'dis-politika', 'guvenlik', 'yaptirimlar'],
    feedUrl: null,
    webUrl: 'https://www.consilium.europa.eu/about-site/rss/',
    durum: 'aday',
    izinDurumu: 'kosullar_incelenmeli',
    kullanim: 'başlık_kisa_aciklama_orijinal_link',
    not: 'AB Konseyi açıklamaları ve kararları; olayın resmi tarafını gösterir, tarafsız haber kaynağı değildir.',
  },
  {
    id: 'eurostat',
    ad: 'Eurostat',
    tur: 'resmi_veri',
    bolge: ['avrupa'],
    diller: ['en'],
    konular: ['ekonomi', 'ticaret', 'demografi', 'enerji'],
    feedUrl: null,
    webUrl: 'https://ec.europa.eu/eurostat/web/rss',
    durum: 'aday',
    izinDurumu: 'kosullar_incelenmeli',
    kullanim: 'başlık_kisa_aciklama_orijinal_link',
    not: 'AB istatistikleri ve veri bültenleri; ekonomik haberlerin sayısal doğrulamasında kullanılmalı.',
  },
  {
    id: 'ecb-news',
    ad: 'European Central Bank',
    tur: 'resmi_kurum',
    bolge: ['avrupa'],
    diller: ['en'],
    konular: ['para-politikasi', 'bankacilik', 'ekonomi'],
    feedUrl: 'https://www.bankingsupervision.europa.eu/home/rss/html/index.en.html',
    webUrl: 'https://www.ecb.europa.eu/',
    durum: 'aday',
    izinDurumu: 'kosullar_incelenmeli',
    kullanim: 'başlık_kisa_aciklama_orijinal_link',
    not: 'ECB/bankacılık denetimi açıklamaları; karar ve konuşmaların birincil kaydı.',
  },
  {
    id: 'ecdc-news',
    ad: 'European Centre for Disease Prevention and Control',
    tur: 'resmi_kurum',
    bolge: ['avrupa'],
    diller: ['en'],
    konular: ['saglik', 'salgın', 'kamu-politikasi'],
    feedUrl: null,
    webUrl: 'https://www.ecdc.europa.eu/en/rss-feeds',
    durum: 'aday',
    izinDurumu: 'kosullar_incelenmeli',
    kullanim: 'başlık_kisa_aciklama_orijinal_link',
    not: 'Halk sağlığı risk değerlendirmeleri ve epidemiyolojik raporlar.',
  },
  {
    id: 'european-commission-presscorner',
    ad: 'European Commission Presscorner',
    tur: 'resmi_kurum',
    bolge: ['avrupa'],
    diller: ['en'],
    konular: ['ab', 'dis-politika', 'ticaret', 'enerji', 'yaptirimlar'],
    feedUrl: 'https://ec.europa.eu/commission/presscorner/api/rss?language=en',
    webUrl: 'https://ec.europa.eu/commission/presscorner/',
    durum: 'aday',
    izinDurumu: 'kosullar_incelenmeli',
    kullanim: 'başlık_kisa_aciklama_orijinal_link',
    not: 'AB Komisyonunun birincil açıklamaları; kullanım şartları doğrulanana kadar aktif RSS listesine alınmayacak.',
  },
  {
    id: 'gdelt-doc',
    ad: 'GDELT DOC 2.0',
    tur: 'kesif_indeksi',
    bolge: ['küresel'],
    diller: ['çok dilli'],
    konular: ['olay-kesfi', 'kapsam-kontrolu'],
    feedUrl: null,
    webUrl: 'https://www.gdeltproject.org/',
    durum: 'aday',
    izinDurumu: 'veri_seti_kosullari_kontrol_edildi',
    kullanim: 'yalnızca_keşif_ve_orijinal_link',
    not: 'GDELT haberleri doğrulamaz; yayıncı makalelerinin telifini devralmaz. Kaynak çeşitliliği ve olay keşfi için kullanılır.',
  },
];


/**
 * Bing News RSS üzerinden gelen akışlar, Microsoft Hizmet Sözleşmesi'nin
 * Bing/News materyallerini kişisel ve ticari olmayan kullanımla sınırlaması
 * nedeniyle üretim taramasından çıkarılmıştır. Geçmiş kayıt/denetim için
 * burada tutulurlar; RSS_KAYNAKLARI içine eklenmemelidir.
 */
export const PASIF_BING_KAYNAKLARI = [
  { ad: "T24", url: "https://www.bing.com/news/search?q=site%3At24.com.tr&format=RSS", durum: 'pasif', izinDurumu: 'microsoft_kosullari_uygun_degil' },
  { ad: "NTV", url: "https://www.bing.com/news/search?q=site%3Antv.com.tr&format=RSS", durum: 'pasif', izinDurumu: 'microsoft_kosullari_uygun_degil' },
  { ad: "Hürriyet", url: "https://www.bing.com/news/search?q=site%3Ahurriyet.com.tr&format=RSS", durum: 'pasif', izinDurumu: 'microsoft_kosullari_uygun_degil' },
  { ad: "T24 Siyaset", url: "https://www.bing.com/news/search?q=site%3At24.com.tr%20siyaset%20OR%20meclis%20OR%20h%C3%BCk%C3%BCmet&format=RSS", durum: 'pasif', izinDurumu: 'microsoft_kosullari_uygun_degil' },
  { ad: "Medyascope İç Siyaset", url: "https://www.bing.com/news/search?q=site%3Amedyascope.tv%20i%C3%A7%20siyaset%20OR%20TBMM&format=RSS", durum: 'pasif', izinDurumu: 'microsoft_kosullari_uygun_degil' },
  { ad: "Cumhuriyet Siyaset", url: "https://www.bing.com/news/search?q=site%3Acumhuriyet.com.tr%20siyaset%20OR%20meclis&format=RSS", durum: 'pasif', izinDurumu: 'microsoft_kosullari_uygun_degil' },
  { ad: "BirGün Siyaset", url: "https://www.bing.com/news/search?q=site%3Abirgun.net%20siyaset%20OR%20h%C3%BCk%C3%BCmet&format=RSS", durum: 'pasif', izinDurumu: 'microsoft_kosullari_uygun_degil' },
  { ad: "ANKA Haber", url: "https://www.bing.com/news/search?q=site%3Aankahaber.net%20T%C3%BCrkiye%20siyaset&format=RSS", durum: 'pasif', izinDurumu: 'microsoft_kosullari_uygun_degil' },
  { ad: "Gazete Duvar Siyaset", url: "https://www.bing.com/news/search?q=site%3Agazeteduvar.com.tr%20siyaset%20OR%20TBMM&format=RSS", durum: 'pasif', izinDurumu: 'microsoft_kosullari_uygun_degil' },
  { ad: "Sözcü Siyaset", url: "https://www.bing.com/news/search?q=site%3Asozcu.com.tr%20siyaset%20OR%20meclis&format=RSS", durum: 'pasif', izinDurumu: 'microsoft_kosullari_uygun_degil' },
  { ad: "NTV Siyaset", url: "https://www.bing.com/news/search?q=site%3Antv.com.tr%20T%C3%BCrkiye%20siyaset%20OR%20meclis&format=RSS", durum: 'pasif', izinDurumu: 'microsoft_kosullari_uygun_degil' },
  { ad: "TRT Haber Türkiye Toplum", url: "https://www.bing.com/news/search?q=site%3Atrthaber.com%20e%C4%9Fitim%20OR%20sa%C4%9Fl%C4%B1k%20OR%20deprem%20OR%20belediye&format=RSS", durum: 'pasif', izinDurumu: 'microsoft_kosullari_uygun_degil' },
  { ad: "NTV Türkiye İç Gündem", url: "https://www.bing.com/news/search?q=site%3Antv.com.tr%20T%C3%BCrkiye%20i%C3%A7%20g%C3%BCndem%20OR%20yarg%C4%B1%20OR%20e%C4%9Fitim&format=RSS", durum: 'pasif', izinDurumu: 'microsoft_kosullari_uygun_degil' },
  { ad: "T24 Hukuk ve Yargı", url: "https://www.bing.com/news/search?q=site%3At24.com.tr%20AYM%20OR%20Yarg%C4%B1tay%20OR%20Dan%C4%B1%C5%9Ftay%20OR%20hukuk&format=RSS", durum: 'pasif', izinDurumu: 'microsoft_kosullari_uygun_degil' },
  { ad: "Cumhuriyet Kamu ve Yerel Yönetim", url: "https://www.bing.com/news/search?q=site%3Acumhuriyet.com.tr%20belediye%20OR%20kamu%20OR%20e%C4%9Fitim%20OR%20sa%C4%9Fl%C4%B1k&format=RSS", durum: 'pasif', izinDurumu: 'microsoft_kosullari_uygun_degil' },
  { ad: "Dünya Türkiye Ekonomi ve Emek", url: "https://www.bing.com/news/search?q=site%3Adunya.com%20asgari%20%C3%BCcret%20OR%20emekli%20OR%20enflasyon%20OR%20tar%C4%B1m&format=RSS", durum: 'pasif', izinDurumu: 'microsoft_kosullari_uygun_degil' },
  { ad: "Medyascope Türkiye Kamu Politikası", url: "https://www.bing.com/news/search?q=site%3Amedyascope.tv%20T%C3%BCrkiye%20kamu%20politikas%C4%B1%20OR%20yerel%20y%C3%B6netim%20OR%20e%C4%9Fitim&format=RSS", durum: 'pasif', izinDurumu: 'microsoft_kosullari_uygun_degil' },
  { ad: "ANKA Türkiye İç Gündem", url: "https://www.bing.com/news/search?q=site%3Aankahaber.net%20TBMM%20OR%20yarg%C4%B1%20OR%20belediye%20OR%20sosyal%20politika&format=RSS", durum: 'pasif', izinDurumu: 'microsoft_kosullari_uygun_degil' },
];

/**
 * Doğrudan yayıncı RSS adayları. Teknik erişim veya RSS varlığı, ticari
 * yeniden kullanım izni anlamına gelmez; yazılı izin/şart teyidi olmadan pasiftir.
 */
export const ADAY_DOGRUDAN_RSS_KAYNAKLARI = [
  {
    id: 'ntv-direct',
    ad: 'NTV (doğrudan RSS adayı)',
    tur: 'haber_yayincisi',
    bolge: ['Türkiye'],
    diller: ['tr'],
    konular: ['iç-gündem', 'dış-politika', 'ekonomi'],
    feedUrl: 'https://www.ntv.com.tr/son-dakika.rss',
    webUrl: 'https://www.ntv.com.tr/',
    durum: 'aday',
    izinDurumu: 'kosullar_incelenmeli',
    kullanim: 'başlık_kisa_aciklama_orijinal_link',
    not: 'Doğrudan RSS adresi teknik olarak doğrulanmadan ve kullanım şartları incelenmeden etkinleştirilmemeli.',
  },
  {
    id: 'hurriyet-direct',
    ad: 'Hürriyet (doğrudan RSS adayı)',
    tur: 'haber_yayincisi',
    bolge: ['Türkiye'],
    diller: ['tr'],
    konular: ['iç-gündem', 'dış-politika', 'ekonomi'],
    feedUrl: 'https://www.hurriyet.com.tr/rss/anasayfa',
    webUrl: 'https://rss.hurriyet.com.tr/',
    durum: 'aday',
    izinDurumu: 'kosullar_incelenmeli',
    kullanim: 'başlık_kisa_aciklama_orijinal_link',
    not: 'Hürriyet resmi RSS servis sayfası mevcut; ticari kullanım izni ayrıca doğrulanmalı.',
  },
  {
    id: 'sozcu-direct',
    ad: 'Sözcü (doğrudan RSS adayı)',
    tur: 'haber_yayincisi',
    bolge: ['Türkiye'],
    diller: ['tr'],
    konular: ['iç-gündem', 'dış-politika', 'ekonomi'],
    feedUrl: 'https://www.sozcu.com.tr/feeds-rss-category-gundem',
    webUrl: 'https://www.sozcu.com.tr/rss-servisleri',
    durum: 'aday',
    izinDurumu: 'kosullar_incelenmeli',
    kullanim: 'başlık_kisa_aciklama_orijinal_link',
    not: 'Yayıncının resmi RSS servis listesinde kategori akışları bulunuyor; ticari kullanım izni ayrıca doğrulanmalı.',
  },
];

export function kaynakEnvanteriBul(id) {
  return TUM_HABER_KAYNAK_ENVANTERI.find((kaynak) => kaynak.id === id) || null;
}


function kaynakSlug(ad) {
  return String(ad || '')
    .toLocaleLowerCase('tr-TR')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Üretimde kullanılan mevcut RSS akışlarının otomatik envanteri.
 * Bing News bir dağıtım/keşif aracısıdır; nihai yayıncı ve kullanım izni
 * ayrıca doğrulanmalıdır. Hiçbir akış bu kayıtla kendiliğinden lisanslanmaz.
 */
export const MEVCUT_RSS_KAYNAK_ENVANTERI = RSS_KAYNAKLARI.map((kaynak) => {
  const url = new URL(kaynak.url);
  const bingAracili = /(^|\.)bing\.com$/i.test(url.hostname);
  const siteEslesmesi = bingAracili
    ? (url.searchParams.get('q') || '').match(/site:([a-z0-9.-]+)/i)?.[1] || null
    : url.hostname.replace(/^www\./i, '');
  return {
    id: `rss-${kaynakSlug(kaynak.ad)}`,
    ad: kaynak.ad,
    tur: 'haber_yayincisi',
    publisherDomain: siteEslesmesi,
    feedUrl: kaynak.url,
    arac: bingAracili ? 'Bing News RSS' : 'doğrudan RSS',
    durum: 'mevcut',
    izinDurumu: 'kosullar_incelenmeli',
    kullanim: 'başlık_kisa_aciklama_orijinal_link',
    not: bingAracili
      ? 'Bing üzerinden keşfedilen yayıncı; yayıncı şartları ve Bing kullanım koşulları ayrıca kontrol edilmeli.'
      : 'Mevcut akış; RSS erişimi ticari yeniden kullanım izni olarak yorumlanmamalı.',
  };
});

export const TUM_HABER_KAYNAK_ENVANTERI = [
  ...HABER_KAYNAK_ENVANTERI,
  ...MEVCUT_RSS_KAYNAK_ENVANTERI,
  ...PASIF_BING_KAYNAKLARI.map((kaynak) => ({ ...kaynak, id: `bing-pasif-${kaynakSlug(kaynak.ad)}`, tur: 'haber_yayincisi', publisherDomain: new URL(kaynak.url).searchParams.get('q')?.match(/site:([a-z0-9.-]+)/i)?.[1] || null, feedUrl: kaynak.url, arac: 'Bing News RSS', kullanim: 'kapali', not: 'Microsoft şartları nedeniyle üretim taramasından çıkarıldı; yeniden etkinleştirme yok.' })),
  ...ADAY_DOGRUDAN_RSS_KAYNAKLARI,
];
