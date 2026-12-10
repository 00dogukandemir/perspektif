// Ortak konu (alt başlık) listesi. Her konu tek başına durur; birleşik
// adlar ("Siyaset & Diplomasi") kullanılmaz.

export const KONULAR = [
  { id: 'siyaset', ad: 'Siyaset', anahtarlar: ['seçim', 'kabine', 'parlamento', 'meclis', 'cumhurbaşkanı', 'başbakan', 'muhalefet', 'parti', 'hükümet', 'siyasi', 'anayasa', 'seçmen'] },
  { id: 'diplomasi', ad: 'Diplomasi', anahtarlar: ['diplomasi', 'zirve', 'görüşme', 'müzakere', 'büyükelçi', 'dışişleri', 'normalleşme', 'mutabakat', 'konsolosluk', 'arabuluculuk', 'heyet'] },
  { id: 'ekonomi', ad: 'Ekonomi', anahtarlar: ['enflasyon', 'faiz', 'tcmb', 'merkez bankası', 'bütçe', 'vergi', 'cari açık', 'büyüme', 'asgari ücret', 'ekonomi', 'resesyon', 'işsizlik'] },
  { id: 'finans', ad: 'Finans', anahtarlar: ['borsa', 'dolar', 'euro', 'kur', 'tahvil', 'rezerv', 'kredi', 'piyasa', 'bankacılık', 'swap', 'sıcak para', 'kripto', 'kredi notu', 'risk primi'] },
  { id: 'savunma', ad: 'Savunma', anahtarlar: ['savunma', 'nato', 'askeri', 'ordu', 'siha', 'iha', 'füze', 'silah', 'tatbikat', 'mobilizasyon', 'savunma sanayi', 'general'] },
  { id: 'guvenlik', ad: 'Güvenlik', anahtarlar: ['güvenlik', 'terör', 'çatışma', 'ateşkes', 'saldırı', 'istihbarat', 'siber saldırı', 'hibrit', 'sınır ötesi', 'operasyon', 'güvenlik ikilemi'] },
  { id: 'enerji', ad: 'Enerji', anahtarlar: ['enerji', 'doğalgaz', 'petrol', 'lng', 'boru hattı', 'nükleer', 'elektrik', 'opec', 'rafineri', 'yenilenebilir', 'karbon vergisi'] },
  { id: 'ticaret', ad: 'Ticaret', anahtarlar: ['ticaret', 'tarife', 'gümrük', 'ihracat', 'ithalat', 'tedarik zinciri', 'kota', 'damping', 'dünya ticaret örgütü', 'ticaret savaşı'] },
  { id: 'sanayi', ad: 'Sanayi', anahtarlar: ['sanayi', 'üretim', 'fabrika', 'kapasite kullanımı', 'yatırım teşviki', 'teşvik paketi', 'imalat', 'otomotiv', 'çelik'] },
  { id: 'teknoloji', ad: 'Teknoloji', anahtarlar: ['teknoloji', 'yapay zekâ', 'yapay zeka', 'çip', 'yarı iletken', 'uydu', 'algoritma', 'açık kaynak', 'otomasyon'] },
  { id: 'dijital', ad: 'Dijital', anahtarlar: ['dijital', 'siber', 'internet', 'veri', 'platform', 'yazılım', 'veri egemenliği', 'dijital para', 'kripto varlık'] },
  { id: 'hukuk', ad: 'Hukuk', anahtarlar: ['mahkeme', 'yargı', 'dava', 'hukuk', 'soruşturma', 'tutuklama', 'mevzuat', 'tahkim', 'uluslararası sözleşme', 'dokunulmazlık'] },
  { id: 'yonetim', ad: 'Yönetişim', anahtarlar: ['yönetişim', 'düzenleme', 'karar', 'kamu ihalesi', 'özelleştirme', 'idari', 'kurul', 'denetim', 'olağanüstü hal'] },
  { id: 'goc', ad: 'Göç', anahtarlar: ['göç', 'mülteci', 'sığınmacı', 'göçmen', 'geri kabul', 'iltica', 'düzensiz göç', 'sınır geçişi'] },
  { id: 'toplum', ad: 'Toplum', anahtarlar: ['toplum', 'nüfus', 'demografi', 'eğitim', 'gelir dağılımı', 'sosyal güvenlik', 'gençlik', 'kadın', 'aile'] },
  { id: 'saglik', ad: 'Sağlık', anahtarlar: ['sağlık', 'salgın', 'aşı', 'hastane', 'ilaç', 'pandemi', 'kamu sağlığı'] },
  { id: 'cevre', ad: 'Çevre', anahtarlar: ['çevre', 'iklim', 'karbon', 'kuraklık', 'deprem', 'afet', 'yangın', 'emisyon', 'enerji geçişi'] },
  { id: 'bolge', ad: 'Bölgesel Krizler', anahtarlar: ['orta doğu', 'ortadoğu', 'avrasya', 'balkan', 'kafkas', 'afrika', 'asya', 'latin amerika', 'körfez', 'akdeniz', 'karadeniz', 'iran', 'israil', 'filistin', 'suriye', 'ukrayna', 'rusya', 'lübnan', 'yemen'] },
  { id: 'kuresel', ad: 'Küresel Düzen', anahtarlar: ['birleşmiş milletler', 'bm', 'g20', 'brics', 'imf', 'dünya bankası', 'küresel', 'batı', 'avrupa birliği', 'çok kutuplu', 'hegemonya', 'şanghay'] },
];

export const KONU_IDLERI = KONULAR.map((k) => k.id);

export function konuBul(haber) {
  const metin = `${haber?.baslik || ''} ${haber?.net_bilgi || ''} ${haber?.arka_plan || ''} ${(haber?.kilit_aktorler || []).join(' ')}`.toLocaleLowerCase('tr-TR');

  let enIyi = KONULAR[0];
  let enIyiSkor = 0;
  KONULAR.forEach((konu) => {
    const skor = konu.anahtarlar.filter((k) => metin.includes(k)).length;
    if (skor > enIyiSkor) {
      enIyiSkor = skor;
      enIyi = konu;
    }
  });

  // Hiçbir anahtar eşleşmezse eski kategori adından tek konu seç.
  if (enIyiSkor === 0) {
    const eski = String(haber?.kategori || '').toLocaleLowerCase('tr-TR');
    if (/ekonomi|finans/.test(eski)) return KONULAR.find((k) => k.id === 'ekonomi');
    if (/savunma|güvenlik/.test(eski)) return KONULAR.find((k) => k.id === 'savunma');
    if (/ortadoğu|avrasya|bölge/.test(eski)) return KONULAR.find((k) => k.id === 'bolge');
    if (/dış politika|diplomasi/.test(eski)) return KONULAR.find((k) => k.id === 'diplomasi');
  }

  return enIyi;
}

export function konuEtiketi(haber) {
  return konuBul(haber).ad;
}

export function konuKimligi(haber) {
  return konuBul(haber).id;
}
