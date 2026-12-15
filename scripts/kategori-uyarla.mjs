import { readFileSync } from 'node:fs';

// lib/konular.js ile ayni konu agaci (KATEGORILER) ve konuBul mantigi.
const KATEGORILER = [
  { id: 'turkiye', ad: 'Türkiye Gündemi', anahtarlar: ['tbmm','türkiye büyük millet meclisi','anayasa mahkemesi','yargıtay','danıştay','sayıştay','tüik','tcmb','sgk','chp','ak parti','akp','mhp','dem parti','iyi parti','zafer partisi','özgür özel','devlet bahçeli','recep tayyip erdoğan','ekrem imamoğlu','mansur yavaş','ibb','istanbul büyükşehir belediyesi','ankara büyükşehir belediyesi','izmir büyükşehir belediyesi','valilik','kaymakamlık'] },
  { id: 'siyaset', ad: 'Siyaset', anahtarlar: ['seçim', 'sandık', 'kabine', 'parlamento', 'meclis', 'cumhurbaşkanı', 'başbakan', 'muhalefet', 'parti', 'hükümet', 'siyasi', 'seçmen', 'kamuoyu', 'anket'], altKonular: [] },
  { id: 'diplomasi', ad: 'Diplomasi', anahtarlar: ['diplomasi', 'zirve', 'görüşme', 'müzakere', 'büyükelçi', 'dışişleri', 'normalleşme', 'mutabakat', 'konsolosluk', 'arabuluculuk', 'heyet', 'dış politika'], altKonular: [] },
  { id: 'ekonomi', ad: 'Ekonomi', anahtarlar: ['enflasyon', 'faiz', 'tcmb', 'merkez bankası', 'bütçe', 'vergi', 'cari açık', 'büyüme', 'asgari ücret', 'ekonomi', 'resesyon', 'işsizlik', 'gsyh'], altKonular: [] },
  { id: 'finans', ad: 'Finans', anahtarlar: ['borsa', 'dolar', 'euro', 'kur', 'tahvil', 'rezerv', 'kredi', 'piyasa', 'bankacılık', 'swap', 'sıcak para', 'kripto', 'kredi notu', 'risk primi'], altKonular: [] },
  { id: 'savunma', ad: 'Savunma', anahtarlar: ['savunma', 'nato', 'askeri', 'ordu', 'siha', 'iha', 'füze', 'silah', 'tatbikat', 'mobilizasyon', 'savunma sanayi', 'general'], altKonular: [] },
  { id: 'guvenlik', ad: 'Güvenlik', anahtarlar: ['güvenlik', 'terör', 'çatışma', 'ateşkes', 'saldırı', 'istihbarat', 'siber saldırı', 'hibrit', 'sınır ötesi', 'operasyon', 'güvenlik ikilemi'], altKonular: [] },
  { id: 'enerji', ad: 'Enerji', anahtarlar: ['enerji', 'doğalgaz', 'petrol', 'lng', 'boru hattı', 'nükleer', 'elektrik', 'opec', 'rafineri', 'yenilenebilir', 'karbon vergisi'], altKonular: [] },
  { id: 'ticaret', ad: 'Ticaret', anahtarlar: ['ticaret', 'tarife', 'gümrük', 'ihracat', 'ithalat', 'tedarik zinciri', 'kota', 'damping', 'dünya ticaret örgütü', 'ticaret savaşı'], altKonular: [] },
  { id: 'sanayi', ad: 'Sanayi', anahtarlar: ['sanayi', 'üretim', 'fabrika', 'kapasite kullanımı', 'yatırım teşviki', 'teşvik paketi', 'imalat', 'otomotiv', 'çelik'], altKonular: [] },
  { id: 'teknoloji', ad: 'Teknoloji', anahtarlar: ['teknoloji', 'yapay zekâ', 'yapay zeka', 'çip', 'yarı iletken', 'uydu', 'algoritma', 'açık kaynak', 'otomasyon'], altKonular: [] },
  { id: 'dijital', ad: 'Dijital', anahtarlar: ['dijital', 'siber', 'internet', 'veri', 'platform', 'yazılım', 'veri egemenliği', 'dijital para', 'kripto varlık'], altKonular: [] },
  { id: 'hukuk', ad: 'Hukuk', anahtarlar: ['mahkeme', 'yargı', 'dava', 'hukuk', 'soruşturma', 'tutuklama', 'mevzuat', 'tahkim', 'uluslararası sözleşme', 'dokunulmazlık'], altKonular: [] },
  { id: 'yonetim', ad: 'Yönetişim', anahtarlar: ['yönetişim', 'düzenleme', 'karar', 'kamu ihalesi', 'özelleştirme', 'idari', 'kurul', 'denetim', 'olağanüstü hal'], altKonular: [] },
  { id: 'kamu', ad: 'Kamu', anahtarlar: ['kamu', 'kamu yönetimi', 'kamu hizmeti', 'kamu diplomasisi', 'kamu ihalesi', 'kamu personeli', 'kamu denetimi', 'kamu güvenliği', 'kamu politikası', 'kamu reformu', 'kamu idaresi', 'devlet', 'kamu kurumu', 'kamu görevlisi'], altKonular: [] },
  { id: 'goc', ad: 'Göç', anahtarlar: ['göç', 'mülteci', 'sığınmacı', 'göçmen', 'geri kabul', 'iltica', 'düzensiz göç', 'sınır geçişi'], altKonular: [] },
  { id: 'toplum', ad: 'Toplum', anahtarlar: ['toplum', 'nüfus', 'demografi', 'eğitim', 'gelir dağılımı', 'sosyal güvenlik', 'gençlik', 'kadın', 'aile'], altKonular: [] },
  { id: 'saglik', ad: 'Sağlık', anahtarlar: ['sağlık', 'salgın', 'aşı', 'hastane', 'ilaç', 'pandemi', 'kamu sağlığı'], altKonular: [] },
  { id: 'cevre', ad: 'Çevre', anahtarlar: ['çevre', 'iklim', 'karbon', 'kuraklık', 'deprem', 'afet', 'yangın', 'emisyon', 'enerji geçişi'], altKonular: [] },
  { id: 'bolge', ad: 'Bölgesel Krizler', anahtarlar: ['orta doğu', 'ortadoğu', 'avrasya', 'balkan', 'kafkas', 'afrika', 'asya', 'latin amerika', 'körfez', 'akdeniz', 'karadeniz', 'iran', 'israil', 'filistin', 'suriye', 'ukrayna', 'rusya', 'lübnan', 'yemen'], altKonular: [] },
  { id: 'kuresel', ad: 'Küresel Düzen', anahtarlar: ['birleşmiş milletler', 'bm', 'g20', 'brics', 'imf', 'dünya bankası', 'küresel', 'batı', 'avrupa birliği', 'çok kutuplu', 'hegemonya', 'şanghay'], altKonular: [] },
];

function haberMetni(haber) {
  return `${haber?.baslik || ''} ${haber?.net_bilgi || ''} ${haber?.arka_plan || ''} ${(haber?.kilit_aktorler || []).join(' ')}`.toLocaleLowerCase('tr-TR');
}

function turkiyeGundemiMi(haber, metin) {
  const guclu = ['tbmm','türkiye büyük millet meclisi','anayasa mahkemesi','yargıtay','danıştay','sayıştay','tüik','tcmb','sgk','chp','ak parti','akp','mhp','dem parti','iyi parti','zafer partisi','özgür özel','devlet bahçeli','recep tayyip erdoğan','ekrem imamoğlu','mansur yavaş','ibb','istanbul büyükşehir belediyesi','ankara büyükşehir belediyesi','izmir büyükşehir belediyesi','valilik','kaymakamlık'];
  if (guclu.some((x) => metin.includes(x))) return true;
  if (/(^|[^a-zçğıöşü])(meb|yök|ösym|aym|ysk|tcmb|tüik|sgk)([^a-zçğıöşü]|$)/i.test(metin)) return true;
  const turkiye = /türkiye|türkiye'nin|türkiye'de|ankara|istanbul|izmir|bursa|konya/.test(metin);
  const icSinyal = /belediye|yerel yönetim|valilik|kaymakamlık|kamu ihalesi|bakanlık|emniyet|jandarma|sağlık bakanlığı|milli eğitim/.test(metin);
  return String(haber?.konu_ekseni || '').toLowerCase() === 'turkiye' && turkiye || turkiye && icSinyal;
}

function konuBul(haber) {
  const metin = haberMetni(haber);
  if (turkiyeGundemiMi(haber, metin)) return KATEGORILER.find((k) => k.id === 'turkiye');
  let enIyi = null;
  let enIyiSkor = 0;
  for (const konu of KATEGORILER) {
    const skor = konu.anahtarlar.reduce((t, k) => (metin.includes(k) ? t + 1 : t), 0);
    if (skor > enIyiSkor) {
      enIyiSkor = skor;
      enIyi = konu;
    }
  }
  if (enIyi) return enIyi;
  const eski = String(haber?.kategori || '').toLocaleLowerCase('tr-TR');
  if (/ekonomi|finans/.test(eski)) return KATEGORILER.find((k) => k.id === 'ekonomi');
  if (/savunma|güvenlik/.test(eski)) return KATEGORILER.find((k) => k.id === 'savunma');
  if (/ortadoğu|avrasya|bölge/.test(eski)) return KATEGORILER.find((k) => k.id === 'bolge');
  if (/dış politika|diplomasi/.test(eski)) return KATEGORILER.find((k) => k.id === 'diplomasi');
  if (/hukuk|yargı/.test(eski)) return KATEGORILER.find((k) => k.id === 'hukuk');
  if (/kamu/.test(eski)) return KATEGORILER.find((k) => k.id === 'kamu');
  return KATEGORILER.find((k) => k.id === 'siyaset') || KATEGORILER[0];
}

function sqlEscape(s) {
  return String(s).replace(/'/g, "''");
}

const dosya = process.argv[2];
if (!dosya) {
  console.error('Kullanim: node scripts/kategori-uyarla.mjs <dump.json>');
  process.exit(1);
}
const veri = JSON.parse(readFileSync(dosya, 'utf8'));
const liste = Array.isArray(veri) ? veri : [veri];

const satirlar = [];
satirlar.push('-- Kategori uyarlamasi: mevcut konu agacina gore kategori ve konu_ekseni guncellenir.');
satirlar.push('-- Calistirma: Supabase -> SQL Editor -> bu dosyayi yapistir -> Run.');
satirlar.push('begin;');

for (const h of liste) {
  const konu = konuBul(h);
  satirlar.push(
    `update public.haberler set kategori = '${sqlEscape(konu.ad)}', konu_ekseni = '${sqlEscape(konu.id)}' where id = '${sqlEscape(h.id)}';`
  );
}

satirlar.push('commit;');
console.log(satirlar.join('\n'));
