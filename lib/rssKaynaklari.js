// RSS haber kaynakları
export const RSS_KAYNAKLARI = [
  // Türkiye Siyaset, Dış Politika & Ekonomi
  // AA ve BBC akışları, ticari yayın/yeniden kullanım izinleri yazılı olarak doğrulanana kadar devre dışı.
  // { ad: 'AA Gündem', url: 'https://www.aa.com.tr/tr/rss/default?cat=guncel' },
  // { ad: 'AA Dünya', url: 'https://www.aa.com.tr/tr/rss/default?cat=dunya' },
  // { ad: 'AA Ekonomi', url: 'https://www.aa.com.tr/tr/rss/default?cat=ekonomi' },
  // { ad: 'BBC Türkçe', url: 'https://feeds.bbci.co.uk/turkce/rss.xml' },
  { ad: 'DW Türkçe', url: 'https://rss.dw.com/xml/rss-tur-all' },

  // Küresel Ana Akım & Avrupa
  // { ad: 'BBC World', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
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
  // SCMP devre dışı: yayıncı şartları otomatik erişim, TDM, AI/RAG ve türetilmiş çıktı kullanımını yazılı izne bağlıyor.
  { ad: 'TASS World', url: 'https://tass.com/rss/v2.xml' },

  // Küresel Ekonomi & Enerji
  { ad: 'CNBC World', url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100727362' },
  { ad: 'MarketWatch', url: 'https://feeds.content.dowjones.io/public/rss/mw_topstories' },

  // Türkiye: bağımsız ve köklü yayınlar (mevcut akışlar korunur).
  { ad: 'Cumhuriyet', url: 'https://www.cumhuriyet.com.tr/rss/1.xml' },
  { ad: 'BirGün', url: 'https://www.birgun.net/rss/home' },
  { ad: 'Medyascope', url: 'https://medyascope.tv/feed/' },
  { ad: 'Dünya', url: 'https://www.dunya.com/rss?list=ekonomi' },

  // Türkiye ana akım kaynakları: yalnız başlık + kaynak adı + özgün bağlantı.
  // Açıklama metni, tam metin ve görsel RSS'ten alınmaz; yayıncı koşulları ayrıca izlenir.
  { ad: 'TRT Haber', url: 'https://www.trthaber.com/sondakika_articles.rss', metadataOnly: true },
  { ad: 'TRT Haber Gündem', url: 'https://www.trthaber.com/gundem_articles.rss', metadataOnly: true },
  { ad: 'TRT Haber Ekonomi', url: 'https://www.trthaber.com/ekonomi_articles.rss', metadataOnly: true },
  { ad: 'Hürriyet', url: 'https://www.hurriyet.com.tr/rss/anasayfa', metadataOnly: true },
  { ad: 'NTV', url: 'https://www.ntv.com.tr/son-dakika.rss', metadataOnly: true },
  { ad: 'CNN Türk', url: 'https://www.cnnturk.com/feed/rss/all/news', metadataOnly: true },
  { ad: 'Milliyet', url: 'https://www.milliyet.com.tr/rss/rssnew/gundemrss.xml', metadataOnly: true },

  // Türkiye iç siyaseti için kaynak bazlı RSS aramaları; genel haber ve ekonomi akışlarına ek katman.

  // Türkiye iç siyaseti için kaynak bazlı RSS aramaları; mevcut genel akışları
  // tamamlar, ekonomi ve dış politika kaynaklarını azaltmaz.


  // Teknoloji, dijital dönüşüm, iklim/enerji, sağlık ve küresel ticaret.
  // Ek kaynaklar mevcut ekonomi ve jeopolitik akışını azaltmadan konu çeşitliliğini artırır.
  // { ad: 'BBC Technology', url: 'https://feeds.bbci.co.uk/news/technology/rss.xml' },
  { ad: 'TechCrunch', url: 'https://techcrunch.com/feed/' },
  { ad: 'The Verge', url: 'https://www.theverge.com/rss/index.xml' },
  { ad: 'MIT Technology Review', url: 'https://www.technologyreview.com/feed/' },
  { ad: 'Carbon Brief', url: 'https://www.carbonbrief.org/feed/' },
  { ad: 'Mongabay', url: 'https://news.mongabay.com/feed/' },
  { ad: 'WHO News', url: 'https://www.who.int/rss-feeds/news-english.xml' },
  { ad: 'WTO News', url: 'https://www.wto.org/library/rss/latest_news_e.xml' },
  { ad: 'BleepingComputer', url: 'https://www.bleepingcomputer.com/feed/' },

  // Türkiye'nin iç gündemi: siyaset dışındaki kamu, hukuk, ekonomi ve toplumsal gelişmeler.
  // { ad: 'AA Türkiye Kamu ve Yargı', url: 'https://www.bing.com/news/search?q=site%3Aaa.com.tr%20TBMM%20OR%20yarg%C4%B1%20OR%20belediye%20OR%20kamu&format=RSS' },

  // Analiz, düşünce kuruluşları ve çok taraflı kurumlar
  { ad: 'Foreign Policy', url: 'https://foreignpolicy.com/feed/' },
  { ad: 'ECFR', url: 'https://ecfr.eu/feed/' },
  { ad: 'War on the Rocks', url: 'https://warontherocks.com/feed/' },
  { ad: 'Al-Monitor', url: 'https://www.al-monitor.com/rss' },
  { ad: 'The Moscow Times', url: 'https://www.themoscowtimes.com/rss/news' },
  { ad: 'UN News', url: 'https://news.un.org/feed/subscribe/en/news/all/rss.xml' },
  { ad: 'Crisis Group', url: 'https://www.crisisgroup.org/rss' },
];
