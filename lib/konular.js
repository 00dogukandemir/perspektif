// Konu ağacı: ana kategoriler ve onların alt başlıkları.
// Her ana kategori tek başına durur; birleşik ad ("Siyaset & Diplomasi") yoktur.
// Alt başlıklar yalnızca ana kategorisi seçilince gösterilir.

export const KATEGORILER = [
  {
    id: 'turkiye',
    ad: 'Türkiye Gündemi',
    anahtarlar: ['tbmm','türkiye büyük millet meclisi','anayasa mahkemesi','yargıtay','danıştay','sayıştay','ysk','tüik','tcmb','sgk','meb','yök','ösym','chp','ak parti','akp','mhp','dem parti','iyi parti','zafer partisi','özgür özel','devlet bahçeli','recep tayyip erdoğan','ekrem imamoğlu','mansur yavaş','ibb','istanbul büyükşehir belediyesi','ankara büyükşehir belediyesi','izmir büyükşehir belediyesi','valilik','kaymakamlık'],
    altKonular: [
      { id: 'tr-ic-siyaset', ad: 'İç Siyaset ve Yasama', anahtarlar: ['tbmm','meclis','siyasi parti','chp','ak parti','akp','mhp','dem parti','iyi parti','zafer partisi','özgür özel','devlet bahçeli','recep tayyip erdoğan','ekrem imamoğlu','mansur yavaş','seçim','anayasa değişikliği','muhalefet','iktidar','milletvekili'] },
      { id: 'tr-ekonomi-emek', ad: 'Ekonomi ve Çalışma Hayatı', anahtarlar: ['tcmb','tüik','enflasyon','faiz','bütçe','vergi','asgari ücret','emekli','işçi','işsizlik','sendika','çiftçi','tarım','ihracat','ithalat','ekonomi'] },
      { id: 'tr-kamu-yerel', ad: 'Kamu Yönetimi ve Yerel Yönetimler', anahtarlar: ['belediye','valilik','kaymakamlık','kamu kurumu','kamu personeli','kamu ihalesi','bakanlık','bürokrasi','yerel yönetim','kamu hizmeti'] },
      { id: 'tr-hukuk-yargi', ad: 'Hukuk ve Yargı', anahtarlar: ['anayasa mahkemesi','yargıtay','danıştay','sayıştay','ysk','mahkeme','savcılık','soruşturma','tutuklama','yargı kararı','hukuk','mevzuat'] },
      { id: 'tr-toplum-egitim', ad: 'Toplum ve Eğitim', anahtarlar: ['meb','yök','ösym','eğitim','üniversite','öğrenci','öğretmen','sınav','nüfus','sosyal yardım','yoksulluk','aile','gençlik'] },
      { id: 'tr-saglik', ad: 'Sağlık Politikaları', anahtarlar: ['sağlık bakanlığı','hastane','sağlık sistemi','sağlık çalışanı','ilaç','halk sağlığı','sağlık politikası'] },
      { id: 'tr-guvenlik', ad: 'İç Güvenlik', anahtarlar: ['emniyet','jandarma','polis','içişleri bakanlığı','terörle mücadele','asayiş','sınır güvenliği','operasyon'] },
      { id: 'tr-afet-cevre', ad: 'Afet ve Çevre', anahtarlar: ['deprem','afad','yangın','sel','heyelan','kuraklık','orman','çevre kirliliği','afet','iklim'] }
    ]
  },
  {
    id: 'siyaset',
    ad: 'Siyaset',
    anahtarlar: [
      'seçim', 'sandık', 'kabine', 'parlamento', 'meclis', 'tbmm', 'türkiye büyük millet meclisi',
      'cumhurbaşkanı', 'başbakan', 'muhalefet', 'parti', 'hükümet', 'siyasi', 'seçmen', 'kamuoyu',
      'anket', 'milletvekili', 'meclis genel kurulu', 'grup toplantısı', 'parti kongresi',
      'kurultay', 'erken seçim', 'siyasi yasak', 'seçim barajı', 'anayasa değişikliği',
      'belediye başkanı', 'belediye meclisi', 'yerel yönetim', 'iç siyaset', 'iktidar partisi',
      'ana muhalefet', 'ak parti', 'akp', 'chp', 'mhp', 'dem parti', 'iyi parti',
      'zafer partisi', 'yeniden refah', 'deva partisi', 'gelecek partisi', 'özgür özel',
      'devlet bahçeli', 'recep tayyip erdoğan', 'ekrem imamoğlu', 'mansur yavaş',
    ],
    altKonular: [
      { id: 'turkiye-ic-siyaset', ad: 'Türkiye İç Siyaseti', anahtarlar: ['tbmm', 'türkiye büyük millet meclisi', 'ak parti', 'akp', 'chp', 'mhp', 'dem parti', 'iyi parti', 'zafer partisi', 'yeniden refah', 'özgür özel', 'devlet bahçeli', 'recep tayyip erdoğan', 'ekrem imamoğlu', 'mansur yavaş', 'iç siyaset', 'ana muhalefet', 'iktidar partisi', 'meclis grup toplantısı', 'siyasi yasak', 'erken seçim'] },
      { id: 'secimler', ad: 'Seçimler ve Sandık', anahtarlar: ['seçim', 'sandık', 'oy verme', 'seçmen', 'seçim kurulu', 'ikinci tur', 'aday'] },
      { id: 'partiler', ad: 'Partiler ve Liderler', anahtarlar: ['parti', 'lider', 'genel başkan', 'muhalefet', 'kongre', 'ittifak', 'kurultay', 'grup toplantısı'] },
      { id: 'yasama', ad: 'Yasama', anahtarlar: ['meclis', 'parlamento', 'kanun teklifi', 'yasa tasarısı', 'komisyon', 'milletvekili', 'tbmm', 'genel kurul'] },
      { id: 'yurutme', ad: 'Yürütme ve Kabine', anahtarlar: ['kabine', 'bakan', 'cumhurbaşkanı', 'başbakan', 'kararname', 'hükümet', 'bakanlar kurulu'] },
      { id: 'yerel-yonetim', ad: 'Yerel Yönetim', anahtarlar: ['belediye', 'belediye başkanı', 'il özel idaresi', 'muhtar', 'yerel seçim', 'büyükşehir'] },
      { id: 'kamuoyu', ad: 'Kamuoyu ve Anketler', anahtarlar: ['kamuoyu', 'anket', 'araştırma şirketi', 'popülerlik', 'destek oranı'] },
    ],
  },
  {
    id: 'diplomasi',
    ad: 'Diplomasi',
    anahtarlar: ['diplomasi', 'zirve', 'görüşme', 'müzakere', 'büyükelçi', 'dışişleri', 'normalleşme', 'mutabakat', 'konsolosluk', 'arabuluculuk', 'heyet', 'dış politika'],
    altKonular: [
      { id: 'ikili-iliskiler', ad: 'İkili İlişkiler', anahtarlar: ['ikili', 'büyükelçi', 'dışişleri bakanı', 'resmi ziyaret', 'normalleşme', 'ilişkiler'] },
      { id: 'cok-tarafli', ad: 'Çok Taraflı Diplomasi', anahtarlar: ['çok taraflı', 'zirve', 'forum', 'konferans', 'mutabakat', 'deklarasyon'] },
      { id: 'muzakereler', ad: 'Zirveler ve Müzakereler', anahtarlar: ['müzakere', 'zirve', 'tur', 'masa', 'anlaşma taslağı', 'arabuluculuk'] },
      { id: 'konsolosluk', ad: 'Konsolosluk ve Vatandaşlık', anahtarlar: ['konsolosluk', 'vize', 'pasaport', 'vatandaşlık', 'konsolos'] },
      { id: 'kamu-diplomasisi', ad: 'Kamu Diplomasisi', anahtarlar: ['kamu diplomasisi', 'yumuşak güç', 'kültürel diplomasi', 'enstitu', 'tanıtım'] },
    ],
  },
  {
    id: 'ekonomi',
    ad: 'Ekonomi',
    anahtarlar: ['enflasyon', 'faiz', 'tcmb', 'merkez bankası', 'bütçe', 'vergi', 'cari açık', 'büyüme', 'asgari ücret', 'ekonomi', 'resesyon', 'işsizlik', 'gsyh'],
    altKonular: [
      { id: 'makroekonomi', ad: 'Makroekonomi', anahtarlar: ['büyüme', 'gsyh', 'enflasyon', 'resesyon', 'cari açık', 'durgunluk', 'ekonomik büyüme'] },
      { id: 'para-politikasi', ad: 'Para Politikası', anahtarlar: ['faiz', 'tcmb', 'merkez bankası', 'para politikası', 'rezerv', 'swap', 'emisyon'] },
      { id: 'maliye', ad: 'Maliye ve Bütçe', anahtarlar: ['bütçe', 'vergi', 'maliye', 'kamu harcaması', 'açık', 'sübvansiyon', 'teşvik'] },
      { id: 'istihdam', ad: 'İşgücü ve İstihdam', anahtarlar: ['işsizlik', 'istihdam', 'asgari ücret', 'çalışan', 'işgücü', 'ücret', 'sendika'] },
      { id: 'dis-ekonomi', ad: 'Dış Ekonomi', anahtarlar: ['ihracat', 'ithalat', 'dış ticaret açığı', 'cari denge', 'doğrudan yatırım', 'turizm geliri'] },
      { id: 'tarim', ad: 'Tarım ve Gıda', anahtarlar: ['tarım', 'çiftçi', 'gıda', 'hububat', 'rekolte', 'hayvancılık', 'gıda fiyatı'] },
    ],
  },
  {
    id: 'finans',
    ad: 'Finans',
    anahtarlar: ['borsa', 'dolar', 'euro', 'kur', 'tahvil', 'rezerv', 'kredi', 'piyasa', 'bankacılık', 'swap', 'sıcak para', 'kripto', 'kredi notu', 'risk primi'],
    altKonular: [
      { id: 'piyasalar', ad: 'Piyasalar', anahtarlar: ['borsa', 'hisse', 'endeks', 'dolar', 'euro', 'kur', 'altın', 'tahvil', 'piyasa'] },
      { id: 'bankacilik', ad: 'Bankacılık', anahtarlar: ['banka', 'bankacılık', 'kredi', 'mevduat', 'faiz oranı', 'şube'] },
      { id: 'sermaye-piyasasi', ad: 'Sermaye Piyasası', anahtarlar: ['sermaye piyasası', 'halka arz', 'spk', 'fon', 'menkul kıymet', 'borsa istanbul'] },
      { id: 'kripto', ad: 'Kripto Varlıklar', anahtarlar: ['kripto', 'bitcoin', 'blockchain', 'dijital varlık', 'token', 'stablecoin'] },
      { id: 'risk', ad: 'Kredi ve Risk', anahtarlar: ['kredi notu', 'risk primi', 'cds', 'derecelendirme', 'temerrüt', 'takipteki kredi'] },
    ],
  },
  {
    id: 'savunma',
    ad: 'Savunma',
    anahtarlar: ['savunma', 'nato', 'askeri', 'ordu', 'siha', 'iha', 'füze', 'silah', 'tatbikat', 'mobilizasyon', 'savunma sanayi', 'general'],
    altKonular: [
      { id: 'savunma-sanayii', ad: 'Savunma Sanayii', anahtarlar: ['savunma sanayi', 'siha', 'iha', 'silahlı insansız', 'ihracat anlaşması', 'üretim hattı', 'tasarım'] },
      { id: 'askeri-operasyon', ad: 'Askeri Operasyonlar', anahtarlar: ['operasyon', 'harekât', 'harekat', 'saldırı', 'cephe', 'birlik', 'general'] },
      { id: 'ittifaklar', ad: 'İttifaklar ve NATO', anahtarlar: ['nato', 'ittifak', 'üyelik', 'güvenlik garantisi', 'müttefik', 'askeri işbirliği'] },
      { id: 'silahlanma', ad: 'Silahlanma ve Anlaşmalar', anahtarlar: ['füze', 'silah', 'nükleer başlık', 'silah kontrolü', 'anlaşma', 'tatbikat'] },
      { id: 'askeri-teknoloji', ad: 'Askeri Teknoloji', anahtarlar: ['askeri teknoloji', 'siber savunma', 'uydu', 'radar', 'elektronik harp', 'mobilizasyon'] },
    ],
  },
  {
    id: 'guvenlik',
    ad: 'Güvenlik',
    anahtarlar: ['güvenlik', 'terör', 'çatışma', 'ateşkes', 'saldırı', 'istihbarat', 'siber saldırı', 'hibrit', 'sınır ötesi', 'operasyon', 'güvenlik ikilemi'],
    altKonular: [
      { id: 'terorle-mucadele', ad: 'Terörle Mücadele', anahtarlar: ['terör', 'terör örgütü', 'saldırı', 'bombalı', 'eylem', 'operasyon'] },
      { id: 'istihbarat', ad: 'İstihbarat', anahtarlar: ['istihbarat', 'casusluk', 'ajan', 'mit', 'istihbarat raporu', 'sızma'] },
      { id: 'siber-guvenlik', ad: 'Siber Güvenlik', anahtarlar: ['siber', 'siber saldırı', 'fidye yazılımı', 'veri sızıntısı', 'siber güvenlik'] },
      { id: 'ic-guvenlik', ad: 'İç Güvenlik', anahtarlar: ['iç güvenlik', 'polis', 'jandarma', 'asayiş', 'gösteri', 'müdahale'] },
      { id: 'sinir-guvenligi', ad: 'Sınır Güvenliği', anahtarlar: ['sınır', 'sınır ötesi', 'duvar', 'tel örgü', 'sınır karakolu', 'geçiş noktası'] },
      { id: 'hibrit-tehdit', ad: 'Hibrit Tehditler', anahtarlar: ['hibrit', 'dezenformasyon', 'propaganda', 'gölge savaş', 'dron saldırısı'] },
    ],
  },
  {
    id: 'enerji',
    ad: 'Enerji',
    anahtarlar: ['enerji', 'doğalgaz', 'petrol', 'lng', 'boru hattı', 'nükleer', 'elektrik', 'opec', 'rafineri', 'yenilenebilir', 'karbon vergisi'],
    altKonular: [
      { id: 'petrol-gaz', ad: 'Petrol ve Doğalgaz', anahtarlar: ['petrol', 'doğalgaz', 'lng', 'opec', 'rafineri', 'sondaj', 'varil'] },
      { id: 'elektrik', ad: 'Elektrik ve Şebeke', anahtarlar: ['elektrik', 'şebeke', 'santral', 'kesinti', 'tarife', 'kapasite'] },
      { id: 'nukleer', ad: 'Nükleer Enerji', anahtarlar: ['nükleer', 'uranyum', 'reaktör', 'santral lisansı', 'radyasyon'] },
      { id: 'yenilenebilir', ad: 'Yenilenebilir Enerji', anahtarlar: ['yenilenebilir', 'güneş', 'rüzgâr', 'rüzgar', 'hidroelektrik', 'jeotermal', 'yeşil enerji'] },
      { id: 'koridorlar', ad: 'Enerji Koridorları', anahtarlar: ['boru hattı', 'koridor', 'terminal', 'tanker', 'transit', 'boğazlar'] },
    ],
  },
  {
    id: 'ticaret',
    ad: 'Ticaret',
    anahtarlar: ['ticaret', 'tarife', 'gümrük', 'ihracat', 'ithalat', 'tedarik zinciri', 'kota', 'damping', 'dünya ticaret örgütü', 'ticaret savaşı'],
    altKonular: [
      { id: 'dis-ticaret', ad: 'Dış Ticaret', anahtarlar: ['ihracat', 'ithalat', 'dış ticaret', 'ticaret hacmi', 'ticaret açığı'] },
      { id: 'gumruk', ad: 'Gümrük ve Tarifeler', anahtarlar: ['gümrük', 'tarife', 'kota', 'damping', 'vergi artışı', 'anti-damping'] },
      { id: 'ticaret-politikasi', ad: 'Ticaret Politikası', anahtarlar: ['ticaret savaşı', 'dünya ticaret örgütü', 'dtö', 'serbest ticaret', 'anlaşma'] },
      { id: 'tedarik-zinciri', ad: 'Tedarik Zinciri', anahtarlar: ['tedarik zinciri', 'sevkiyat', 'konteyner', 'liman', 'navlun', 'stok'] },
      { id: 'lojistik', ad: 'Lojistik ve Ulaşım', anahtarlar: ['lojistik', 'kargo', 'demiryolu', 'tır', 'taşımacılık', 'güzergâh', 'guzergah'] },
    ],
  },
  {
    id: 'sanayi',
    ad: 'Sanayi',
    anahtarlar: ['sanayi', 'üretim', 'fabrika', 'kapasite kullanımı', 'yatırım teşviki', 'teşvik paketi', 'imalat', 'otomotiv', 'çelik'],
    altKonular: [
      { id: 'uretim', ad: 'Üretim ve Kapasite', anahtarlar: ['üretim', 'fabrika', 'kapasite kullanımı', 'imalat', 'sanayi üretimi', 'istihdam'] },
      { id: 'otomotiv', ad: 'Otomotiv', anahtarlar: ['otomotiv', 'araç', 'elektrikli araç', 'fabrika yatırımı', 'üretim bandı'] },
      { id: 'celik-metal', ad: 'Çelik ve Metal', anahtarlar: ['çelik', 'demir', 'metal', 'alüminyum', 'döküm'] },
      { id: 'tesvik', ad: 'Teşvikler ve Yatırım', anahtarlar: ['teşvik', 'yatırım teşviki', 'hazine desteği', 'osb', 'sanayi bölgesi'] },
      { id: 'insaat', ad: 'İnşaat ve Altyapı', anahtarlar: ['inşaat', 'altyapı', 'ihale', 'konut', 'baraj', 'yol projesi'] },
    ],
  },
  {
    id: 'teknoloji',
    ad: 'Teknoloji',
    anahtarlar: ['teknoloji', 'yapay zekâ', 'yapay zeka', 'çip', 'yarı iletken', 'uydu', 'algoritma', 'açık kaynak', 'otomasyon'],
    altKonular: [
      { id: 'yapay-zeka', ad: 'Yapay Zekâ', anahtarlar: ['yapay zekâ', 'yapay zeka', 'model', 'algoritma', 'otomasyon', 'makine öğrenmesi'] },
      { id: 'cip', ad: 'Yarı İletken ve Çip', anahtarlar: ['çip', 'yarı iletken', 'fabrika', 'üretim tesisi', 'tsmc', 'litografi'] },
      { id: 'uzay', ad: 'Uzay', anahtarlar: ['uzay', 'uydu', 'roket', 'fırlatma', 'astronot', 'yörünge'] },
      { id: 'arge', ad: 'Ar-Ge ve İnovasyon', anahtarlar: ['ar-ge', 'arge', 'inovasyon', 'patent', 'araştırma merkezi', 'girişim'] },
      { id: 'buyuk-teknoloji', ad: 'Büyük Teknoloji Şirketleri', anahtarlar: ['google', 'apple', 'microsoft', 'amazon', 'meta', 'openai', 'nvidia'] },
    ],
  },
  {
    id: 'dijital',
    ad: 'Dijital',
    anahtarlar: ['dijital', 'siber', 'internet', 'veri', 'platform', 'yazılım', 'veri egemenliği', 'dijital para', 'kripto varlık'],
    altKonular: [
      { id: 'dijital-kamu', ad: 'Dijital Kamu Hizmetleri', anahtarlar: ['e-devlet', 'dijital kamu', 'dijital dönüşüm', 'elektronik imza', 'çevrim içi hizmet'] },
      { id: 'veri-gizliligi', ad: 'Veri ve Gizlilik', anahtarlar: ['veri', 'gizlilik', 'kişisel veri', 'kvkk', 'gdpr', 'veri egemenliği'] },
      { id: 'platform-duzenleme', ad: 'Platform Düzenlemesi', anahtarlar: ['platform', 'sosyal medya', 'içerik', 'dezenformasyon', 'düzenleme', 'algoritma'] },
      { id: 'dijital-para', ad: 'Dijital Para', anahtarlar: ['dijital para', 'merkez bankası dijital', 'cbdc', 'kripto varlık', 'ödeme sistemi'] },
      { id: 'altyapi', ad: 'İnternet ve Altyapı', anahtarlar: ['internet', 'altyapı', 'fiber', '5g', 'veri merkezi', 'bulut'] },
    ],
  },
  {
    id: 'hukuk',
    ad: 'Hukuk',
    anahtarlar: ['mahkeme', 'yargı', 'dava', 'hukuk', 'soruşturma', 'tutuklama', 'mevzuat', 'tahkim', 'uluslararası sözleşme', 'dokunulmazlık'],
    altKonular: [
      { id: 'anayasa-hukuku', ad: 'Anayasa Hukuku', anahtarlar: ['anayasa', 'anayasa mahkemesi', 'norm denetimi', 'iptal davası', 'temel hak'] },
      { id: 'kamu-hukuku', ad: 'Kamu Hukuku', anahtarlar: ['idare hukuku', 'kamu hukuku', 'idari dava', 'idari işlem', 'kamu görevlisi', 'idare'] },
      { id: 'ceza-hukuku', ad: 'Ceza Hukuku', anahtarlar: ['ceza', 'soruşturma', 'tutuklama', 'savcı', 'sanık', 'hapis', 'beraat'] },
      { id: 'medeni-hukuk', ad: 'Medeni Hukuk', anahtarlar: ['boşanma', 'velayet', 'miras', 'mülkiyet', 'tazminat', 'aile mahkemesi'] },
      { id: 'ticaret-hukuku', ad: 'Ticaret Hukuku', anahtarlar: ['ticaret hukuku', 'şirket', 'iflas', 'konkordato', 'haksız rekabet', 'tahkim'] },
      { id: 'uluslararasi-hukuk', ad: 'Uluslararası Hukuk', anahtarlar: ['uluslararası hukuk', 'lahey', 'cenevre sözleşmesi', 'uluslararası mahkeme', 'egemenlik', 'savaş suçu', 'soykırım'] },
      { id: 'insan-haklari', ad: 'İnsan Hakları Hukuku', anahtarlar: ['insan hakları', 'aihm', 'avrupa insan hakları', 'işkence', 'ifade özgürlüğü', 'göçmen hakları'] },
      { id: 'yargi', ad: 'Yargı ve Yüksek Mahkemeler', anahtarlar: ['yargı', 'yargıtay', 'danıştay', 'hsyk', 'hakim', 'mahkeme', 'dokunulmazlık'] },
    ],
  },
  {
    id: 'yonetim',
    ad: 'Yönetişim',
    anahtarlar: ['yönetişim', 'düzenleme', 'karar', 'kamu ihalesi', 'özelleştirme', 'idari', 'kurul', 'denetim', 'olağanüstü hal'],
    altKonular: [
      { id: 'kamu-yonetimi', ad: 'Kamu Yönetimi', anahtarlar: ['kamu yönetimi', 'idari', 'bürokrasi', 'valilik', 'kaymakam', 'kamu kurumu'] },
      { id: 'kamu-ihaleleri', ad: 'Kamu İhaleleri', anahtarlar: ['kamu ihalesi', 'ihale', 'şartname', 'sözleşme', 'özelleştirme', 'kamu alımı'] },
      { id: 'denetim', ad: 'Denetim ve Şeffaflık', anahtarlar: ['denetim', 'sayıştay', 'teftiş', 'şeffaflık', 'hesap verebilirlik', 'rapor'] },
      { id: 'yolsuzluk', ad: 'Yolsuzlukla Mücadele', anahtarlar: ['yolsuzluk', 'rüşvet', 'usal', 'mal varlığı', 'soruşturma', 'dokunulmazlık'] },
      { id: 'duzenleyici-kurumlar', ad: 'Düzenleyici Kurumlar', anahtarlar: ['düzenleyici', 'kurul', 'rekabet kurumu', 'bddk', 'spk', 'karar'] },
      { id: 'olaganustu-hal', ad: 'Olağanüstü Hal', anahtarlar: ['olağanüstü hal', 'ohal', 'sıkıyönetim', 'kararname', 'kısıtlama'] },
    ],
  },
  {
    id: 'kamu',
    ad: 'Kamu',
    anahtarlar: ['kamu', 'kamu yönetimi', 'kamu hizmeti', 'kamu diplomasisi', 'kamu ihalesi', 'kamu personeli', 'kamu denetimi', 'kamu güvenliği', 'kamu politikası', 'kamu reformu', 'kamu idaresi', 'devlet', 'kamu kurumu', 'kamu görevlisi'],
    altKonular: [
      { id: 'kamu-diplomasisi', ad: 'Kamu Diplomasisi', anahtarlar: ['kamu diplomasisi', 'yumuşak güç', 'kültürel diplomasi', 'enstitü', 'tanıtım', 'kamuoyu diplomasisi'] },
      { id: 'kamu-yonetimi', ad: 'Kamu Yönetimi', anahtarlar: ['kamu yönetimi', 'idari', 'bürokrasi', 'valilik', 'kaymakam', 'kamu kurumu', 'kamu idaresi'] },
      { id: 'kamu-ihaleleri', ad: 'Kamu İhaleleri', anahtarlar: ['kamu ihalesi', 'ihale', 'satın alma', 'özelleştirme', 'kamu alımı', 'şartname'] },
      { id: 'kamu-hizmetleri', ad: 'Kamu Hizmetleri', anahtarlar: ['kamu hizmeti', 'e-devlet', 'dijital kamu', 'çevrim içi hizmet', 'vatandaş hizmeti', 'belediye hizmeti'] },
      { id: 'kamu-personeli', ad: 'Kamu Personeli', anahtarlar: ['kamu personeli', 'memur', 'atama', 'kadrolaşma', 'sendika', 'kamu görevlisi'] },
      { id: 'kamu-denetimi', ad: 'Kamu Denetimi', anahtarlar: ['kamu denetimi', 'sayıştay', 'teftiş', 'şeffaflık', 'hesap verebilirlik', 'denetim'] },
      { id: 'kamu-guvenligi', ad: 'Kamu Güvenliği', anahtarlar: ['kamu güvenliği', 'asayiş', 'polis', 'jandarma', 'güvenlik', 'iç güvenlik'] },
    ],
  },
  {
    id: 'goc',
    ad: 'Göç',
    anahtarlar: ['göç', 'mülteci', 'sığınmacı', 'göçmen', 'geri kabul', 'iltica', 'düzensiz göç', 'sınır geçişi'],
    altKonular: [
      { id: 'duzensiz-goc', ad: 'Düzensiz Göç', anahtarlar: ['düzensiz göç', 'göçmen', 'kaçak geçiş', 'sınır geçişi', 'göçmen kaçakçılığı'] },
      { id: 'iltica', ad: 'İltica ve Sığınma', anahtarlar: ['iltica', 'sığınma', 'mülteci', 'sığınmacı', 'statü', 'koruma'] },
      { id: 'goc-politikasi', ad: 'Göç Politikası', anahtarlar: ['göç politikası', 'göç idaresi', 'vize', 'oturum', 'geri kabul', 'anlaşma'] },
      { id: 'uyum', ad: 'Uyum ve Entegrasyon', anahtarlar: ['uyum', 'entegrasyon', 'göçmen topluluk', 'dil kursu', 'vatandaşlık'] },
    ],
  },
  {
    id: 'toplum',
    ad: 'Toplum',
    anahtarlar: ['toplum', 'nüfus', 'demografi', 'eğitim', 'gelir dağılımı', 'sosyal güvenlik', 'gençlik', 'kadın', 'aile'],
    altKonular: [
      { id: 'egitim', ad: 'Eğitim', anahtarlar: ['eğitim', 'okul', 'üniversite', 'öğrenci', 'öğretmen', 'sınav', 'müfredat'] },
      { id: 'demografi', ad: 'Demografi ve Nüfus', anahtarlar: ['nüfus', 'demografi', 'doğum oranı', 'yaşlanma', 'göç istatistiği', 'sayım'] },
      { id: 'aile-genclik', ad: 'Aile ve Gençlik', anahtarlar: ['aile', 'gençlik', 'genç', 'çocuk', 'evlilik', 'doğum'] },
      { id: 'gelir-dagilimi', ad: 'Gelir Dağılımı', anahtarlar: ['gelir dağılımı', 'yoksulluk', 'eşitsizlik', 'gini', 'sosyal yardım'] },
      { id: 'kadin', ad: 'Kadın ve Toplumsal Cinsiyet', anahtarlar: ['kadın', 'toplumsal cinsiyet', 'kadına şiddet', 'eşitlik', 'istihdam oranı'] },
      { id: 'sosyal-guvenlik', ad: 'Sosyal Güvenlik', anahtarlar: ['sosyal güvenlik', 'emeklilik', 'sgk', 'sağlık sigortası', 'prim'] },
    ],
  },
  {
    id: 'saglik',
    ad: 'Sağlık',
    anahtarlar: ['sağlık', 'salgın', 'aşı', 'hastane', 'ilaç', 'pandemi', 'kamu sağlığı'],
    altKonular: [
      { id: 'kamu-sagligi', ad: 'Kamu Sağlığı', anahtarlar: ['kamu sağlığı', 'halk sağlığı', 'koruyucu hekimlik', 'tarama', 'sağlık bakanlığı'] },
      { id: 'salgin', ad: 'Salgın ve Hastalık', anahtarlar: ['salgın', 'pandemi', 'vaka', 'virüs', 'bulaşıcı', 'karantina'] },
      { id: 'saglik-politikasi', ad: 'Sağlık Politikası', anahtarlar: ['sağlık politikası', 'hastane', 'sağlık sistemi', 'şehir hastanesi', 'sağlık bütçesi'] },
      { id: 'ilac-asi', ad: 'İlaç ve Aşı', anahtarlar: ['ilaç', 'aşı', 'ruhsat', 'eczane', 'fiyatlandırma', 'klinik çalışma'] },
    ],
  },
  {
    id: 'cevre',
    ad: 'Çevre',
    anahtarlar: ['çevre', 'iklim', 'karbon', 'kuraklık', 'deprem', 'afet', 'yangın', 'emisyon', 'enerji geçişi'],
    altKonular: [
      { id: 'iklim', ad: 'İklim Değişikliği', anahtarlar: ['iklim', 'karbon', 'emisyon', 'sera gazı', 'net sıfır', 'cop', 'ısınma'] },
      { id: 'afet', ad: 'Afet ve Deprem', anahtarlar: ['deprem', 'afet', 'sel', 'yangın', 'heyelan', 'acil durum', 'hasar'] },
      { id: 'su', ad: 'Su ve Kuraklık', anahtarlar: ['su', 'kuraklık', 'baraj', 'yağış', 'sulama', 'su krizi'] },
      { id: 'kirlilik', ad: 'Kirlilik', anahtarlar: ['kirlilik', 'atık', 'hava kirliliği', 'deniz kirliliği', 'müsilaj', 'geri dönüşüm'] },
      { id: 'biyocesitlilik', ad: 'Biyoçeşitlilik', anahtarlar: ['biyoçeşitlilik', 'tür', 'orman', 'ekosistem', 'koruma alanı', 'yaban hayatı'] },
    ],
  },
  {
    id: 'bolge',
    ad: 'Bölgesel Krizler',
    anahtarlar: ['orta doğu', 'ortadoğu', 'avrasya', 'balkan', 'kafkas', 'afrika', 'asya', 'latin amerika', 'körfez', 'akdeniz', 'karadeniz', 'iran', 'israil', 'filistin', 'suriye', 'ukrayna', 'rusya', 'lübnan', 'yemen'],
    altKonular: [
      { id: 'orta-dogu', ad: 'Orta Doğu', anahtarlar: ['orta doğu', 'ortadoğu', 'israil', 'filistin', 'gazze', 'iran', 'suriye', 'lübnan', 'yemen', 'körfez'] },
      { id: 'avrupa', ad: 'Avrupa', anahtarlar: ['avrupa', 'balkan', 'ukrayna', 'rusya', 'ab', 'batı avrupa'] },
      { id: 'asya-pasifik', ad: 'Asya ve Pasifik', anahtarlar: ['asya', 'çin', 'japonya', 'hindistan', 'tayvan', 'pasifik', 'kore'] },
      { id: 'afrika', ad: 'Afrika', anahtarlar: ['afrika', 'sahel', 'nil', 'somali', 'libya', 'sudan', 'sahra'] },
      { id: 'amerika', ad: 'Amerika', anahtarlar: ['abd', 'amerika', 'latin amerika', 'brezilya', 'meksika', 'venezuela', 'kanada'] },
      { id: 'kafkasya', ad: 'Kafkasya ve Orta Asya', anahtarlar: ['kafkas', 'kafkasya', 'azerbaycan', 'ermenistan', 'gürcistan', 'orta asya', 'kazakistan', 'özbekistan'] },
    ],
  },
  {
    id: 'kuresel',
    ad: 'Küresel Düzen',
    anahtarlar: ['birleşmiş milletler', 'bm', 'g20', 'brics', 'imf', 'dünya bankası', 'küresel', 'batı', 'avrupa birliği', 'çok kutuplu', 'hegemonya', 'şanghay'],
    altKonular: [
      { id: 'bm', ad: 'Birleşmiş Milletler', anahtarlar: ['birleşmiş milletler', 'bm', 'güvenlik konseyi', 'genel kurul', 'veto'] },
      { id: 'ab', ad: 'Avrupa Birliği', anahtarlar: ['avrupa birliği', 'ab', 'komisyon', 'brüksel', 'aday ülke', 'müktesebat'] },
      { id: 'g20-brics', ad: 'G20 ve BRICS', anahtarlar: ['g20', 'brics', 'şanghay', 'zirve', 'blok', 'çok kutuplu'] },
      { id: 'finans-kuruluslari', ad: 'Uluslararası Finans Kuruluşları', anahtarlar: ['imf', 'dünya bankası', 'kredi anlaşması', 'tahvil', 'program'] },
      { id: 'kutupluluk', ad: 'İttifaklar ve Kutupluluk', anahtarlar: ['hegemonya', 'kutuplu', 'batı', 'ittifak', 'nüfuz', 'denge'] },
    ],
  },
];

// Ana kategoriler; eski kod ile uyum için aynı alanları taşır.
export const KONULAR = KATEGORILER;

export const KONU_IDLERI = [
  ...new Set([
    ...KATEGORILER.map((k) => k.id),
    ...KATEGORILER.flatMap((k) => k.altKonular.map((a) => a.id)),
  ]),
];

function haberMetni(haber) {
  return `${haber?.baslik || ''} ${haber?.net_bilgi || ''} ${haber?.arka_plan || ''} ${(haber?.kilit_aktorler || []).join(' ')}`.toLocaleLowerCase('tr-TR');
}

function enIyiEslesme(konular, metin) {
  let enIyi = null;
  let enIyiSkor = 0;
  konular.forEach((konu) => {
    const skor = konu.anahtarlar.reduce((toplam, kelime) => (metin.includes(kelime) ? toplam + 1 : toplam), 0);
    if (skor > enIyiSkor) {
      enIyiSkor = skor;
      enIyi = konu;
    }
  });
  return { konu: enIyi, skor: enIyiSkor };
}

const TURKIYE_IC_SINYALLERI = [
  'tbmm','türkiye büyük millet meclisi','anayasa mahkemesi','yargıtay','danıştay','sayıştay',
  'yüksek seçim kurulu','tüik','tcmb','sgk','chp','ak parti','akp','mhp','dem parti',
  'iyi parti','zafer partisi','özgür özel','devlet bahçeli','recep tayyip erdoğan',
  'ekrem imamoğlu','mansur yavaş','ibb','istanbul büyükşehir belediyesi',
  'ankara büyükşehir belediyesi','izmir büyükşehir belediyesi','bursa büyükşehir belediyesi',
  'konya büyükşehir belediyesi','valilik','kaymakamlık','yükseköğretim kurulu',
  'öğrenci seçme ve yerleştirme merkezi','sosyal güvenlik kurumu',
  'enerji piyasası düzenleme kurumu','rekabet kurumu'
];
function turkiyeGundemiMi(haber, metin) {
  const eksen = String(haber?.konu_ekseni || '').toLocaleLowerCase('tr-TR');
  if (TURKIYE_IC_SINYALLERI.some((sinyal) => metin.includes(sinyal))) return true;
  if (/(^|[^a-zçğıöşü])(meb|yök|ösym|aym|ysk|tcmb|tüik|sgk)([^a-zçğıöşü]|$)/i.test(metin)) return true;
  const turkiyeBaglami = /türkiye|türkiye'nin|türkiye'de|ankara|istanbul|izmir|bursa|konya/.test(metin);
  const yerelKamuSinyali = /belediye|yerel yönetim|valilik|kaymakamlık|kamu ihalesi|bakanlık|emniyet|jandarma|sağlık bakanlığı|milli eğitim/.test(metin);
  return eksen === 'turkiye' && turkiyeBaglami || turkiyeBaglami && yerelKamuSinyali;
}

// Haberin ana kategorisi.
export function konuBul(haber) {
  const metin = haberMetni(haber);
  if (turkiyeGundemiMi(haber, metin)) return KONULAR.find((k) => k.id === 'turkiye');
  const { konu, skor } = enIyiEslesme(KONULAR, metin);
  // Metinde açık sinyal yoksa modelin verdiği geçerli ekseni kullan.
  // Güçlü anahtar eşleşmesi varsa metin, model etiketinden üstündür.
  if (konu && skor >= 2) return konu;
  // Eski kategori etiketleri hâlâ arşivde bulunuyor. Özellikle "Dış Politika"
  // etiketi modelin genel "siyaset" eksenini yanlışlıkla iç siyaset gibi
  // göstermesin; açık metin sinyali yoksa önce eski etiketin anlamını koru.
  const eski = String(haber?.kategori || '').toLocaleLowerCase('tr-TR');
  if (/dış politika|diplomasi/.test(eski)) return KONULAR.find((k) => k.id === 'diplomasi');
  if (/ortadoğu|avrasya|bölge/.test(eski)) return KONULAR.find((k) => k.id === 'bolge');
  if (/ekonomi|finans/.test(eski)) return KONULAR.find((k) => k.id === 'ekonomi');
  if (/savunma|güvenlik/.test(eski)) return KONULAR.find((k) => k.id === 'savunma');
  if (/hukuk|yargı/.test(eski)) return KONULAR.find((k) => k.id === 'hukuk');
  if (/kamu/.test(eski)) return KONULAR.find((k) => k.id === 'kamu');

  const modelEkseni = KONULAR.find((k) => k.id === String(haber?.konu_ekseni || '').toLowerCase());
  if (modelEkseni) return modelEkseni;
  if (konu) return konu;

  return KONULAR.find((k) => k.id === 'siyaset') || KONULAR[0];
}

// Haberin alt başlığı; eşleşme yoksa null döner.
export function altKonuBul(haber) {
  const kategori = konuBul(haber);
  if (!kategori?.altKonular?.length) return null;
  const { konu } = enIyiEslesme(kategori.altKonular, haberMetni(haber));
  if (!konu) return null;
  return { ...konu, ustId: kategori.id, ustAd: kategori.ad };
}

export function konuEtiketi(haber) {
  return konuBul(haber).ad;
}

export function altKonuEtiketi(haber) {
  return altKonuBul(haber)?.ad || null;
}

export function konuKimligi(haber) {
  return konuBul(haber).id;
}

// Kimliği (ana kategori veya alt başlık) verilen konuyu bulur.
export function konuBulById(id) {
  for (const kategori of KATEGORILER) {
    if (kategori.id === id) return kategori;
    const alt = kategori.altKonular?.find((a) => a.id === id);
    if (alt) return { ...alt, ustId: kategori.id, ustAd: kategori.ad };
  }
  return null;
}

// Verilen kimliğin bağlı olduğu ana kategori kimliği.
export function ustKonuId(id) {
  const konu = konuBulById(id);
  if (!konu) return null;
  return konu.ustId || konu.id;
}
