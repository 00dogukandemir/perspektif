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
  { ad: 'SCMP Asia', url: 'https://www.scmp.com/rss/91/feed' },
  { ad: 'TASS World', url: 'https://tass.com/rss/v2.xml' },

  // Küresel Ekonomi & Enerji
  { ad: 'CNBC World', url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100727362' },
  { ad: 'MarketWatch', url: 'https://feeds.content.dowjones.io/public/rss/mw_topstories' },

  // Türkiye: bağımsız ve köklü yayınlar
  // T24 kendi RSS adresini veri merkezi IP'lerine kapatıyor (403). Bing Haberler
  // RSS'i aynı haberleri orijinal t24.com.tr bağlantısıyla veriyor.
  { ad: 'T24', url: 'https://www.bing.com/news/search?q=site%3At24.com.tr&format=RSS' },
  { ad: 'NTV', url: 'https://www.bing.com/news/search?q=site%3Antv.com.tr&format=RSS' },
  { ad: 'Hürriyet', url: 'https://www.bing.com/news/search?q=site%3Ahurriyet.com.tr&format=RSS' },
  { ad: 'Cumhuriyet', url: 'https://www.cumhuriyet.com.tr/rss/1.xml' },
  { ad: 'BirGün', url: 'https://www.birgun.net/rss/home' },
  { ad: 'Medyascope', url: 'https://medyascope.tv/feed/' },
  { ad: 'TRT Haber', url: 'https://www.trthaber.com/manset_articles.rss' },
  { ad: 'Dünya', url: 'https://www.dunya.com/rss?list=ekonomi' },

  // Türkiye iç siyaseti için kaynak bazlı RSS aramaları; genel haber ve ekonomi akışlarına ek katman.

  // Türkiye iç siyaseti için kaynak bazlı RSS aramaları; mevcut genel akışları
  // tamamlar, ekonomi ve dış politika kaynaklarını azaltmaz.
  { ad: 'T24 Siyaset', url: 'https://www.bing.com/news/search?q=site%3At24.com.tr%20siyaset%20OR%20meclis%20OR%20h%C3%BCk%C3%BCmet&format=RSS' },
  { ad: 'Medyascope İç Siyaset', url: 'https://www.bing.com/news/search?q=site%3Amedyascope.tv%20i%C3%A7%20siyaset%20OR%20TBMM&format=RSS' },
  { ad: 'Cumhuriyet Siyaset', url: 'https://www.bing.com/news/search?q=site%3Acumhuriyet.com.tr%20siyaset%20OR%20meclis&format=RSS' },
  { ad: 'BirGün Siyaset', url: 'https://www.bing.com/news/search?q=site%3Abirgun.net%20siyaset%20OR%20h%C3%BCk%C3%BCmet&format=RSS' },
  { ad: 'ANKA Haber', url: 'https://www.bing.com/news/search?q=site%3Aankahaber.net%20T%C3%BCrkiye%20siyaset&format=RSS' },
  { ad: 'Gazete Duvar Siyaset', url: 'https://www.bing.com/news/search?q=site%3Agazeteduvar.com.tr%20siyaset%20OR%20TBMM&format=RSS' },
  { ad: 'Sözcü Siyaset', url: 'https://www.bing.com/news/search?q=site%3Asozcu.com.tr%20siyaset%20OR%20meclis&format=RSS' },
  { ad: 'NTV Siyaset', url: 'https://www.bing.com/news/search?q=site%3Antv.com.tr%20T%C3%BCrkiye%20siyaset%20OR%20meclis&format=RSS' },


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
  // AA kaynaklı içerik, lisans doğrulanana kadar Bing üzerinden de etkin akışa alınmıyor.
  // { ad: 'AA Türkiye Kamu ve Yargı', url: 'https://www.bing.com/news/search?q=site%3Aaa.com.tr%20TBMM%20OR%20yarg%C4%B1%20OR%20belediye%20OR%20kamu&format=RSS' },
  { ad: 'TRT Haber Türkiye Toplum', url: 'https://www.bing.com/news/search?q=site%3Atrthaber.com%20e%C4%9Fitim%20OR%20sa%C4%9Fl%C4%B1k%20OR%20deprem%20OR%20belediye&format=RSS' },
  { ad: 'NTV Türkiye İç Gündem', url: 'https://www.bing.com/news/search?q=site%3Antv.com.tr%20T%C3%BCrkiye%20i%C3%A7%20g%C3%BCndem%20OR%20yarg%C4%B1%20OR%20e%C4%9Fitim&format=RSS' },
  { ad: 'T24 Hukuk ve Yargı', url: 'https://www.bing.com/news/search?q=site%3At24.com.tr%20AYM%20OR%20Yarg%C4%B1tay%20OR%20Dan%C4%B1%C5%9Ftay%20OR%20hukuk&format=RSS' },
  { ad: 'Cumhuriyet Kamu ve Yerel Yönetim', url: 'https://www.bing.com/news/search?q=site%3Acumhuriyet.com.tr%20belediye%20OR%20kamu%20OR%20e%C4%9Fitim%20OR%20sa%C4%9Fl%C4%B1k&format=RSS' },
  { ad: 'Dünya Türkiye Ekonomi ve Emek', url: 'https://www.bing.com/news/search?q=site%3Adunya.com%20asgari%20%C3%BCcret%20OR%20emekli%20OR%20enflasyon%20OR%20tar%C4%B1m&format=RSS' },
  { ad: 'Medyascope Türkiye Kamu Politikası', url: 'https://www.bing.com/news/search?q=site%3Amedyascope.tv%20T%C3%BCrkiye%20kamu%20politikas%C4%B1%20OR%20yerel%20y%C3%B6netim%20OR%20e%C4%9Fitim&format=RSS' },
  { ad: 'ANKA Türkiye İç Gündem', url: 'https://www.bing.com/news/search?q=site%3Aankahaber.net%20TBMM%20OR%20yarg%C4%B1%20OR%20belediye%20OR%20sosyal%20politika&format=RSS' },

  // Birincil kaynaklar: resmî kurum açıklamaları bağımsız haber yerine geçmez.
  { ad: 'European Commission Presscorner', url: 'https://ec.europa.eu/commission/presscorner/api/rss?language=en' },

  // Analiz, düşünce kuruluşları ve çok taraflı kurumlar
  { ad: 'Foreign Policy', url: 'https://foreignpolicy.com/feed/' },
  { ad: 'ECFR', url: 'https://ecfr.eu/feed/' },
  { ad: 'War on the Rocks', url: 'https://warontherocks.com/feed/' },
  { ad: 'Al-Monitor', url: 'https://www.al-monitor.com/rss' },
  { ad: 'The Moscow Times', url: 'https://www.themoscowtimes.com/rss/news' },
  { ad: 'UN News', url: 'https://news.un.org/feed/subscribe/en/news/all/rss.xml' },
  { ad: 'Crisis Group', url: 'https://www.crisisgroup.org/rss' },
];
