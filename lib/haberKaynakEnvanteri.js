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

export function kaynakEnvanteriBul(id) {
  return HABER_KAYNAK_ENVANTERI.find((kaynak) => kaynak.id === id) || null;
}
