// Haber seçiminin tek merkezi: Türkçe metin normalizasyonu, mükerrer
// (aynı olay) tespiti, kaynak kapsamı ve önem puanı.
//
// Neden ayrı modül: cron rotasında bu mantık satır aralarında dağınıktı,
// elle test edilemiyordu ve eşikler tek yerden ayarlanamıyordu. Artık seçim
// kuralları burada; rota yalnızca akışı yönetiyor.

const DURAK_KELIMELER = new Set([
  've', 'ile', 'için', 'bir', 'bu', 'da', 'de', 'olan', 'olarak', 'göre',
  'daha', 'yeni', 'son', 'üzerine', 'karşı', 'arasında', 'karar', 'açıklama',
  'the', 'and', 'for', 'with', 'from', 'that', 'after', 'over', 'into', 'says',
  'türkiye', 'dünya', 'haberi', 'son dakika', 'gündem', 'ülke', 'bakanı', 'başkanı',
  'hükümeti', 'devlet', 'uluslararası', 'küresel', 'bölgesel', 'önemli', 'kritik',
  'günü', 'gün', 'yıl', 'yılı', 'ay', 'hafta', 'saat', 'gazete', 'ajans',
]);

const ESANLAMLI_HARITA = {
  fed: 'merkezbankasi',
  tcmb: 'merkezbankasi',
  ecb: 'merkezbankasi',
  ab: 'avrupabirligi',
  eu: 'avrupabirligi',
  bm: 'birlesmismilletler',
  un: 'birlesmismilletler',
  nato: 'nato',
  imf: 'imf',
  opec: 'opec',
};

// Türkçe metni karşılaştırma için sadeleştirir. toLowerCase() "İ" harfini
// "i" + birleşik nokta (U+0307) olarak parçalıyor, büyük "I" ise "ı" oluyor;
// bu yüzden "İran" ile "IRAN" hiç eşleşmiyordu. Türkçe küçük harfe çevirip
// ı'yı i'ye katlıyor, aksanları (ç, ğ, ö, ş, ü) ASCII tabanına indiriyoruz.
export function metniSadelestir(metin) {
  return (metin || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '');
}

const DURAK_KELIMELER_NORM = new Set([...DURAK_KELIMELER].map(metniSadelestir));

export function metinNormalizeEt(metin) {
  if (!metin) return '';
  return metniSadelestir(metin)
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .map((k) => ESANLAMLI_HARITA[k] || k)
    .join(' ');
}

export function kelimeSetiCikar(metin) {
  const norm = metinNormalizeEt(metin);
  if (!norm) return new Set();
  const kelimeler = norm
    .split(/\s+/)
    .filter((k) => k.length > 2 && !DURAK_KELIMELER_NORM.has(k));
  return new Set(kelimeler);
}

export function aktorSetiCikar(aktorListesi) {
  const set = new Set();
  if (!Array.isArray(aktorListesi)) return set;
  aktorListesi.forEach((a) => {
    if (typeof a !== 'string') return;
    const temiz = a.split('(').at(0).trim();
    kelimeSetiCikar(temiz).forEach((k) => set.add(k));
  });
  return set;
}

export function ozelIsimleriCikar(metin) {
  if (!metin) return new Set();
  // \b yalnızca ASCII harfleri kelime karakteri saydığı için "İran", "Çin",
  // "Şam", "Ürdün" gibi jeopolitik haberlerin özel isimleri hiç yakalanmıyordu.
  const eslesmeler = (metin.match(/[\p{L}\p{N}]+/gu) || []).filter(
    (w) => /^\p{Lu}/u.test(w) && w.length > 2
  );
  return new Set(
    eslesmeler
      .map(metniSadelestir)
      .map((w) => ESANLAMLI_HARITA[w] || w)
      .filter((w) => !DURAK_KELIMELER_NORM.has(w) && w.length > 2)
  );
}

// Başlıklardaki/özetlerdeki sayılar olayı ayırt eden güçlü sinyaldir
// (kayıp sayısı, faiz oranı, yaptırım maddesi). Yıllar ayırt edici değil.
export function sayiSetiCikar(metin) {
  const ham = (String(metin || '').match(/\d[\d.,]*/g) || []);
  const set = new Set();
  ham.forEach((parca) => {
    const temiz = parca.replace(/[.,]+$/, '');
    if (temiz.length < 2) return;
    const sayi = Number(temiz.replace(/[.,]/g, ''));
    if (!Number.isFinite(sayi)) return;
    if (sayi >= 1900 && sayi <= 2035) return;
    set.add(temiz.replace(/[.,]/g, ''));
  });
  return set;
}

// URL'ler haneye değil olaya bakmalı: aynı haberin takip parametreli hali
// (?utm_source=...) yeni haber sanılıyordu.
export function urlAnahtari(url) {
  try {
    const u = new URL(String(url));
    const kalan = [...u.searchParams.entries()].filter(
      ([anahtar]) => !/^utm_|^(fbclid|gclid|mc_cid|mc_eid|ref|source|s)$/i.test(anahtar)
    );
    const sorgu = kalan.length ? `?${new URLSearchParams(kalan).toString()}` : '';
    return `${u.hostname.replace(/^www\./i, '')}${u.pathname.replace(/\/+$/, '')}${sorgu}`
      .toLowerCase();
  } catch {
    return String(url || '').trim().toLowerCase().replace(/\/+$/, '');
  }
}

function kesisimSayisi(a, b) {
  let sayi = 0;
  a.forEach((deger) => {
    if (b.has(deger)) sayi += 1;
  });
  return sayi;
}

// Uzun "arka plan" metinleri karşılaştırmayı yavaşlatır ve gürültü üretir;
// olay kimliği başlık, özet, özel isim, sayı ve aktörden çıkar.
const KARSILASTIRMA_METIN_SINIRI = 600;

function olcumler(yeniHaber, mevcutHaber) {
  const yeniMetin = `${yeniHaber.baslik || ''} ${String(yeniHaber.net_bilgi || '').slice(0, KARSILASTIRMA_METIN_SINIRI)}`;
  const mevcutMetin = `${mevcutHaber.baslik || ''} ${String(mevcutHaber.net_bilgi || '').slice(0, KARSILASTIRMA_METIN_SINIRI)}`;

  const k1 = kelimeSetiCikar(yeniMetin);
  const k2 = kelimeSetiCikar(mevcutMetin);
  const ortakKelime = kesisimSayisi(k1, k2);
  const genelOran = k1.size && k2.size ? (2 * ortakKelime) / (k1.size + k2.size) : 0;

  const b1 = kelimeSetiCikar(yeniHaber.baslik);
  const b2 = kelimeSetiCikar(mevcutHaber.baslik);
  const ortakBaslik = kesisimSayisi(b1, b2);
  const baslikOrani = b1.size && b2.size ? (2 * ortakBaslik) / (b1.size + b2.size) : 0;

  const o1 = ozelIsimleriCikar(yeniMetin);
  const o2 = ozelIsimleriCikar(mevcutMetin);
  const ortakOzelIsim = kesisimSayisi(o1, o2);

  const s1 = sayiSetiCikar(yeniMetin);
  const s2 = sayiSetiCikar(mevcutMetin);
  const ortakSayi = kesisimSayisi(s1, s2);

  const a1 = aktorSetiCikar(yeniHaber.kilit_aktorler);
  const a2 = aktorSetiCikar(mevcutHaber.kilit_aktorler);
  const ortakAktor = kesisimSayisi(a1, a2);

  return {
    ortakKelime,
    genelOran,
    ortakBaslik,
    baslikOrani,
    ortakOzelIsim,
    ortakSayi,
    ortakAktor,
    isimler1: o1,
    isimler2: o2,
    sayilar1: s1,
    sayilar2: s2,
  };
}

/**
 * Genel benzerlik skoru (0-1). Yalnızca raporlama ve sıralama içindir;
 * mükerrer kararını tek başına vermez. Çünkü sıradan kelime örtüşmesi
 * ("Türkiye", "açıklama", "karar") her haberde vardır ve yanlış eleme
 * üretiyordu.
 */
export function benzerlikSkoru(yeniHaber, mevcutHaber) {
  const o = olcumler(yeniHaber, mevcutHaber);
  if (o.isimler1.size === 0 && o.sayilar1.size === 0 && o.isimler2.size === 0) return 0;
  return Math.max(o.baslikOrani, o.genelOran * 0.9);
}

/**
 * İki haber aynı olayı mı anlatıyor?
 *
 * Kural: karar kanıta dayanır, kelime yüzdesine değil. Mükerrer saymak için
 * en az biri şu kanıtlardan biri gerekir:
 *   - aynı URL,
 *   - neredeyse aynı başlık (>= 0.86),
 *   - aynı özel isim kümesi + en az bir ortak sayı,
 *   - aynı kilit aktörler + aynı özel isimler,
 *   - çok yüksek özel isim örtüşmesi (>= 4) ve başlık benzerliği >= 0.4.
 *
 * Sadece ortak kelime oranı yüksekse mükerrer DENMEZ. Böylece "İran'a yeni
 * yaptırım" ile "İran ile nükleer görüşme" ayrı haber kalır. Sayı çelişkisi
 * (12 ölü / 30 ölü) da olayı ayrı tutar; yalnızca başlık neredeyse birebir
 * aynıysa bu, aynı olayın güncellenmiş hali sayılır.
 */
export function ayniOlayMi(yeniHaber, mevcutHaber) {
  if (
    yeniHaber.kaynak_url &&
    mevcutHaber.kaynak_url &&
    urlAnahtari(yeniHaber.kaynak_url) === urlAnahtari(mevcutHaber.kaynak_url)
  ) {
    return { ayni: true, skor: 1, neden: 'aynı URL' };
  }

  const o = olcumler(yeniHaber, mevcutHaber);
  const skor = benzerlikSkoru(yeniHaber, mevcutHaber);

  // Sayıların açıklama metninde farklı geçmesi tek başına yeni olay kanıtı
  // değildir (ör. haberin içinde başka tarihler, bütçe kalemleri veya tutarlar
  // bulunabilir). Sayı çelişkisini yalnızca iki başlığın da ayırt edici sayı
  // taşıdığı ve bu sayıların tamamen farklı olduğu durumda uygula.
  const baslikSayilari1 = sayiSetiCikar(yeniHaber.baslik);
  const baslikSayilari2 = sayiSetiCikar(mevcutHaber.baslik);
  const baslikSayiCeliski =
    baslikSayilari1.size > 0 &&
    baslikSayilari2.size > 0 &&
    kesisimSayisi(baslikSayilari1, baslikSayilari2) === 0;

  if (baslikSayiCeliski && o.baslikOrani < 0.95) {
    return { ayni: false, skor, neden: '' };
  }

  // 2) Başlık neredeyse birebir aynı: en güvenli mükerrer işareti.
  if (o.baslikOrani >= 0.86 && (o.ortakOzelIsim >= 1 || o.ortakKelime >= 4)) {
    return { ayni: true, skor: Math.max(0.95, skor), neden: 'başlık neredeyse aynı' };
  }

  // 3) Aynı özel isim kümesi + ortak sayı: aynı olayın farklı ajans metni.
  if (o.ortakOzelIsim >= 3 && o.ortakSayi >= 1) {
    return { ayni: true, skor: 0.9, neden: 'özel isim + sayı örtüşmesi' };
  }
  if (o.ortakOzelIsim >= 2 && o.ortakSayi >= 2) {
    return { ayni: true, skor: 0.88, neden: 'özel isim + sayı örtüşmesi' };
  }
  // Model başlığı yeniden yazdığı için başlık benzerliği düşük kalabilir;
  // iki özel isim, bir sayı ve içerik örtüşmesi aynı olay için yeterli kanıttır.
  if (o.ortakOzelIsim >= 2 && o.ortakSayi >= 1 && o.genelOran >= 0.3) {
    return { ayni: true, skor: 0.86, neden: 'özel isim + sayı + içerik örtüşmesi' };
  }

  // 4) Aynı aktörler + aynı özel isimler + benzer başlık.
  if (o.ortakOzelIsim >= 2 && o.ortakAktor >= 2 && o.baslikOrani >= 0.3) {
    return { ayni: true, skor: 0.84, neden: 'aktör + başlık örtüşmesi' };
  }

  // 5) Çok güçlü isim örtüşmesi, başlık yeniden yazılmış olsa bile.
  if (o.ortakOzelIsim >= 4 && o.baslikOrani >= 0.4 && o.genelOran >= 0.3) {
    return { ayni: true, skor: 0.8, neden: 'güçlü isim örtüşmesi' };
  }

  // 6) Olay aynı kaldığı hâlde editoryal başlık baştan yazılmış olabilir.
  // En az iki ortak özel isim + üç ortak içerik kelimesi + anlamlı metin
  // örtüşmesi aranır. Yalnızca aynı ülke/kurumdan söz etmek yeterli değildir.
  if (
    o.ortakOzelIsim >= 2 &&
    o.ortakKelime >= 3 &&
    o.genelOran >= 0.22
  ) {
    return { ayni: true, skor: Math.max(0.76, skor), neden: 'olay ve içerik örtüşmesi' };
  }

  // 7) Model aktörleri tutarlı çıkardıysa, başlık farklı olsa bile aynı
  // aktörler + en az bir ortak özel isim + içerik örtüşmesi güçlü sinyaldir.
  if (
    o.ortakAktor >= 2 &&
    o.ortakOzelIsim >= 1 &&
    o.ortakKelime >= 3 &&
    o.genelOran >= 0.2
  ) {
    return { ayni: true, skor: Math.max(0.74, skor), neden: 'aktör ve olay örtüşmesi' };
  }

  return { ayni: false, skor, neden: '' };
}

/**
 * Ham RSS havuzunu olay bazında tekilleştirir ve her temsilciye kaç farklı
 * kaynağın aynı olayı verdiğini ekler. Bu sayı hem prompt'a gidiyor hem de
 * kritiklik kararında "bağımsız kaynak doğrulaması" olarak kullanılıyor.
 * @returns {Array<object & {kaynakSayisi: number, kaynaklar: string[]}>}
 */
// Kaynak bağımsızlığı yayın türüne göre değil, yayıncı kimliğine göre
// hesaplanır. Aynı yayıncının farklı RSS akışları (AA Gündem / AA Dünya,
// BBC Türkçe / BBC World) tek yayıncı sayılır.
const YAYINCI_ESLESME = [
  [/^aa\b/, 'aa'],
  [/^techcrunch\b/, 'techcrunch'],
  [/^the\s*verge\b/, 'theverge'],
  [/^mit\s*technology\s*review\b/, 'mittechreview'],
  [/^carbon\s*brief\b/, 'carbonbrief'],
  [/^mongabay\b/, 'mongabay'],
  [/^who\b/, 'who'],
  [/^wto\b/, 'wto'],
  [/^bleepingcomputer\b/, 'bleepingcomputer'],
  [/^anka\b/, 'anka'],
  [/^gazete\s*duvar\b/, 'gazeteduvar'],
  [/^sözcü\b|^sozcu\b/, 'sozcu'],
  [/^ntv\b/, 'ntv'],
  [/^bbc\b/, 'bbc'],
  [/^dw\b/, 'dw'],
  [/^trt\b/, 'trt'],
  [/^cnbc\b/, 'cnbc'],
  [/^npr\b/, 'npr'],
  [/^scmp\b/, 'scmp'],
  [/^tass\b/, 'tass'],
  [/^un news\b/, 'un'],
  [/france\s*24/, 'france24'],
  [/al\s*jazeera/, 'aljazeera'],
  [/middle\s*east\s*eye/, 'middleeasteye'],
  [/moscow\s*times/, 'moscowtimes'],
  [/foreign\s*policy/, 'foreignpolicy'],
  [/war\s*on\s*the\s*rocks/, 'warontherocks'],
  [/al[-\s]*monitor/, 'almonitor'],
  [/crisis\s*group/, 'crisisgroup'],
  [/the\s*diplomat/, 'diplomat'],
  [/politico/, 'politico'],
  [/guardian/, 'guardian'],
  [/marketwatch/, 'marketwatch'],
  [/euronews/, 'euronews'],
  [/cumhuriyet/, 'cumhuriyet'],
  [/birg[uü]n/, 'birgun'],
  [/medyascope/, 'medyascope'],
  [/d[uü]nya/, 'dunya'],
  [/t24/, 't24'],
];

export function kaynakGrubu(ad) {
  const a = String(ad || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/[^a-z0-9çğıöşü\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (a.startsWith('gdelt')) return 'gdelt';

  for (const [desen, kimlik] of YAYINCI_ESLESME) {
    if (desen.test(a)) return kimlik;
  }

  // Bilinmeyen kaynak: ilk anlamlı kelime yayıncı kimliği olarak kullanılır.
  return a.split(' ').filter(Boolean).at(0) || 'bilinmeyen';
}

// Yayıncı güvenilirliği ayrı bir göstergedir; haberin somutluğu veya
// kaynak sayısı bu puanı otomatik yükseltmez. Bilinmeyen yayıncı 5 alır.
const YAYINCI_GUVENILIRLIGI = {
  un: 9,
  who: 9,
  wto: 9,
  mittechreview: 8,
  carbonbrief: 8,
  techcrunch: 7,
  theverge: 7,
  bleepingcomputer: 7,
  mongabay: 7,
  anka: 6,
  gazeteduvar: 6,
  sozcu: 6,
  ntv: 7,
  aa: 8,
  bbc: 8,
  dw: 8,
  euronews: 7,
  france24: 8,
  guardian: 8,
  npr: 8,
  politico: 8,
  foreignpolicy: 8,
  ecfr: 8,
  crisisgroup: 8,
  aljazeera: 7,
  scmp: 7,
  middleeasteye: 6,
  moscowtimes: 5,
  tass: 5,
  warontherocks: 7,
  almonitor: 7,
  diplomat: 7,
  trt: 7,
  cnbc: 7,
  marketwatch: 7,
  t24: 7,
  cumhuriyet: 6,
  birgun: 6,
  medyascope: 6,
  dunya: 6,
};

export function yayinciGuvenilirlikPuani(kaynaklar) {
  const liste = Array.isArray(kaynaklar) ? kaynaklar : [kaynaklar].filter(Boolean);
  if (liste.length === 0) return 5;
  const puanlar = liste.map((ad) => YAYINCI_GUVENILIRLIGI[kaynakGrubu(ad)] || 5);
  return Math.max(...puanlar);
}

function baslikAnahtari(metin) {
  return String(metin || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/[^a-z0-9çğıöşü\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function havuzuTekillestir(liste) {
  const sonuc = [];
  const gorulenUrl = new Set();

  for (const haber of liste || []) {
    const url = haber?.link ? urlAnahtari(haber.link) : null;
    if (url && gorulenUrl.has(url)) continue;
    if (url) gorulenUrl.add(url);

    const eslesen = sonuc.find((kume) =>
      ayniOlayMi(
        { baslik: haber.title, net_bilgi: haber.desc, kaynak_url: haber.link },
        { baslik: kume.title, net_bilgi: kume.desc, kaynak_url: kume.link }
      ).ayni
    );

    if (eslesen) {
      const sendikasyon = baslikAnahtari(haber.title) === baslikAnahtari(eslesen.title);

      // Başlık/link düzeyindeki bir kaynak, tek başına AI analizine dayanak olamaz.
      // Ancak farklı başlıkla gelen açıklamalı ve bağımsız bir yayıncı eşleşirse
      // olay analiz için yeterli içerik kazanır; ana bağlantı da o kaynağa taşınır.
      if (
        eslesen.metadataOnly &&
        !haber.metadataOnly &&
        !sendikasyon &&
        String(haber.desc || '').trim()
      ) {
        eslesen.metadataOnly = false;
        eslesen.title = haber.title || eslesen.title;
        eslesen.desc = haber.desc;
        eslesen.link = haber.link || eslesen.link;
        eslesen.kaynak = haber.kaynak || eslesen.kaynak;
      }

      if (!eslesen.kaynaklar.includes(haber.kaynak)) {
        eslesen.kaynaklar.push(haber.kaynak);
      }

      // Aynı başlık metni kopyalanmışsa bu bağımsız doğrulama değil,
      // sendikasyon kopyasıdır. Yalnızca farklı yayıncı kimlikleri ve
      // sendikasyon olmayan kaynaklar bağımsız sayılır.
      if (sendikasyon) {
        if (!eslesen.sendikasyon.includes(haber.kaynak)) {
          eslesen.sendikasyon.push(haber.kaynak);
        }
      } else {
        if (kaynakGrubu(haber.kaynak) !== 'gdelt') eslesen.bagimsizYayincilar.add(kaynakGrubu(haber.kaynak));
      }
      eslesen.kaynakSayisi = Math.max(1, eslesen.bagimsizYayincilar.size);
      // Kaynak doğrulama tablosu için yayıncı kimliği, orijinal URL ve
      // sendikasyon bilgisi ayrı kayıt olarak taşınır.
      if (!eslesen.kaynakKayitlari.some((k) => k.url === haber.link)) {
        eslesen.kaynakKayitlari.push({
          ad: haber.kaynak,
          yayinci: kaynakGrubu(haber.kaynak),
          url: haber.link,
          sendikasyon,
          metadataOnly: haber.metadataOnly === true || !String(haber.desc || '').trim(),
          aciklama: String(haber.desc || '').trim().slice(0, 260),
        });
      }
    } else {
      sonuc.push({
        ...haber,
        metadataOnly: haber.metadataOnly === true || !String(haber.desc || '').trim(),
        kaynaklar: [haber.kaynak],
        kaynakSayisi: 1,
        bagimsizYayincilar: new Set(kaynakGrubu(haber.kaynak) === 'gdelt' ? [] : [kaynakGrubu(haber.kaynak)]),
        sendikasyon: [],
        kaynakKayitlari: [
          {
            ad: haber.kaynak,
            yayinci: kaynakGrubu(haber.kaynak),
            url: haber.link,
            sendikasyon: false,
            metadataOnly: haber.metadataOnly === true || !String(haber.desc || '').trim(),
            aciklama: String(haber.desc || '').trim().slice(0, 260),
          },
        ],
      });
    }
  }

  return sonuc;
}

// Önem değerlendirmesi: modele 1-10 arası serbest bir sayı vermek yerine
// ölçülebilir alt boyutlar soruluyor. Ağırlıklı toplam, "her büyük toplantı
// kritik" enflasyonunu engeller; alt boyut yoksa eski puan temkinli kullanılır.
const ONEM_AGIRLIKLARI = [
  { anahtar: 'kuresel_etki', agirlik: 0.22, maks: 4 },
  { anahtar: 'kalici_sonuc', agirlik: 0.26, maks: 4 },
  { anahtar: 'aciliyet', agirlik: 0.18, maks: 4 },
  { anahtar: 'turkiye_etkisi', agirlik: 0.18, maks: 3 },
  { anahtar: 'haber_degeri', agirlik: 0.16, maks: 3 },
];

function kirp(deger, alt, ust) {
  const sayi = Number(deger);
  if (!Number.isFinite(sayi)) return 0;
  return Math.min(ust, Math.max(alt, sayi));
}

/**
 * @param {object} aday model çıktısı (onem_degerlendirmesi ve/veya onem_puani)
 * @param {number} kaynakSayisi aynı olayı veren bağımsız kaynak sayısı
 * @returns {{puan:number, kritik:boolean, gerekce:string}}
 */
export function analizeUygunHaberler(liste) {
  return (Array.isArray(liste) ? liste : []).filter((haber) => haber?.metadataOnly !== true);
}

export function onemDegerlendir(aday, kaynakSayisi = 1, yayinciPuani = 5) {
  const d = aday?.onem_degerlendirmesi;
  const kapsam = Math.max(1, Number(kaynakSayisi) || 1);
  let stratejikHam;
  let gerekce;

  if (d && typeof d === 'object' && ONEM_AGIRLIKLARI.some(({ anahtar }) => d[anahtar] != null)) {
    let toplam = 0;
    let agirlikToplami = 0;
    ONEM_AGIRLIKLARI.forEach(({ anahtar, agirlik, maks }) => {
      if (d[anahtar] == null) return;
      toplam += agirlik * (kirp(d[anahtar], 0, maks) / maks);
      agirlikToplami += agirlik;
    });
    stratejikHam = agirlikToplami > 0 ? (toplam / agirlikToplami) * 10 : 5;
    gerekce = 'ölçütlü değerlendirme';
  } else {
    const serbest = Number(aday?.onem_puani);
    stratejikHam = Number.isFinite(serbest) ? kirp(serbest, 1, 10) * 0.85 : 5;
    gerekce = 'model puanı (temkinli)';
  }

  // Stratejik önem, kaynak güvenilirliği ve bağımsız doğrulama ayrı tutulur.
  // Kaynak sayısı artık önem puanını otomatik yükseltmez; yalnızca doğrulama
  // puanını ve kritiklik kararını etkiler.
  const stratejikPuanHam = Math.round(Math.min(10, Math.max(1, stratejikHam)));
  // Yüksek sinyal kelimeleri yalnızca inceleme önerisi üretir. Tek başına
  // "yaptırım" kelimesi geçmesi puanı yükseltmez ve kritik kararını değiştirmez;
  // kritiklik yalnızca modelin ölçütlü değerlendirmesine dayanır. Böylece
  // kelime tabanlı istisna ile ölçütlü değerlendirme birbirine karışmaz.
  const yuksekSinyalKelimeleri = [
    'öldü', 'vefat', 'cinayet', 'suikast', 'istifa', 'görevden', 'zirve',
    'savaş', 'saldırı', 'patlama', 'deprem', 'yaptırım', 'barış', 'anlaşma',
    'imzalandı', 'darbe', 'devrildi',
  ];
  const adayMetni = `${aday?.baslik || ''} ${aday?.net_bilgi || ''}`.toLocaleLowerCase('tr-TR');
  const incelemeOnerisi = yuksekSinyalKelimeleri.some((k) => adayMetni.includes(k));
  const stratejikPuan = stratejikPuanHam;
  const kaynakGuvenilirligi = Math.round(Math.min(10, Math.max(1, Number(yayinciPuani) || 5)));
  const haberDegeri = d && typeof d === 'object'
    ? Math.round((kirp(d.haber_degeri, 0, 3) / 3) * 10)
    : Math.round(stratejikPuan * 0.8);
  const bagimsizDogrulama = Math.round(Math.min(10, Math.max(1, (kapsam - 1) * 3 + 1)));

  // Prompt'taki kritiklik kuralı: en az iki ölçüt 3 veya üzeri olmalı.
  const ustOlcuSayisi = d && typeof d === 'object'
    ? ONEM_AGIRLIKLARI.filter(({ anahtar, maks }) => kirp(d[anahtar], 0, maks) >= 3).length
    : 0;

  const tekBasinaBuyuk =
    Boolean(d) &&
    typeof d === 'object' &&
    kirp(d.kuresel_etki, 0, 4) >= 3 &&
    kirp(d.kalici_sonuc, 0, 4) >= 3 &&
    kirp(d.aciliyet, 0, 4) >= 3 &&
    stratejikPuan >= 9;

  return {
    puan: stratejikPuan,
    stratejikOnem: stratejikPuan,
    kaynakGuvenilirligi,
    haberDegeri,
    bagimsizDogrulama,
    // Kritiklik yalnızca ölçütlü değerlendirmeden gelir: yüksek stratejik puan
    // + yeterli bağımsız doğrulama + en az iki güçlü ölçüt. Tek kaynaklı
    // istisna yalnızca üç ölçütü de 3+ olan ve puanı 9+ olan sistemik olaydır.
    // Yüksek sinyal kelimesi bu kararı değiştirmez; yalnızca inceleme önerisidir.
    kritik:
      stratejikPuan >= 8 &&
      (kapsam >= 2 || tekBasinaBuyuk) &&
      (ustOlcuSayisi >= 2 || tekBasinaBuyuk),
    incelemeOnerisi,
    gerekce: `${gerekce}, stratejik: ${stratejikPuan}, haber değeri: ${haberDegeri}, kaynak güvenilirliği: ${kaynakGuvenilirligi}, doğrulama: ${bagimsizDogrulama}, üst ölçüt: ${ustOlcuSayisi}, kaynak sayısı: ${kapsam}${incelemeOnerisi ? ', inceleme önerisi: yüksek sinyal kelimesi' : ''}`,
  };
}

/**
 * Bir taramada en çok 2 kritik haber seçer. Aynı gün her aday "8+" olursa
 * bildirim yağmuru oluyordu; kritiklik göreli hale getirildi.
 */
export function kritikleriSec(adaylar, ustSinir = 2) {
  return (adaylar || [])
    .filter((a) => a.kritik)
    .sort((a, b) => b.puan - a.puan)
    .slice(0, ustSinir);
}
