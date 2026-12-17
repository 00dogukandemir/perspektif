const MAX_GUN = 30;
const GUN_MS = 24 * 60 * 60 * 1000;

function metinTemizle(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function urlKanonik(value) {
  try {
    const url = new URL(String(value || '').trim());
    if (!['http:', 'https:'].includes(url.protocol)) return '';
    url.hash = '';
    return url.toString();
  } catch {
    return '';
  }
}

const MUgLAK_TAHMIN = /\b(muhtemelen|muhtemel|olabilir|olası|bekleniyor|beklenmektedir|sürebilir|artabilir|azalabilir|devam edebilir|gündeme gelebilir|adım atabilir|ihtimal dahilinde)\b/iu;

/**
 * Öngörüleri yalnızca açık başarı koşulu, doğrulama göstergesi ve
 * 30 günlük gerçek bir son tarih varsa kayda alır.
 */
export function ongoruNormalize(ongoru, now = new Date()) {
  if (!ongoru || typeof ongoru !== 'object' || Array.isArray(ongoru)) return {};
  const tahmin = metinTemizle(ongoru.tahmin);
  const basariKosulu = metinTemizle(ongoru.basari_kosulu);
  const olculebilirGosterge = metinTemizle(ongoru.olculebilir_gosterge);
  const hedefTarih = metinTemizle(ongoru.hedef_tarih);
  const olasilikHam = typeof ongoru.olasilik === 'string'
    ? ongoru.olasilik.replace('%', '').trim()
    : ongoru.olasilik;
  const olasilik = Number(olasilikHam);

  if (tahmin.length < 35 || tahmin.length > 360 || MUgLAK_TAHMIN.test(tahmin)) return {};
  if (basariKosulu.length < 18 || basariKosulu.length > 500) return {};
  if (olculebilirGosterge.length < 12 || olculebilirGosterge.length > 300) return {};
  if (!Number.isInteger(olasilik) || olasilik < 5 || olasilik > 95) return {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(hedefTarih)) return {};

  const hedefBaslangic = Date.parse(hedefTarih + 'T00:00:00.000Z');
  const hedefGunSonu = hedefBaslangic + GUN_MS - 1;
  const simdi = now.getTime();
  // Hedef günün gece yarısı geçmiş olsa bile günün geri kalanı geçerlidir.
  if (!Number.isFinite(hedefBaslangic) || hedefGunSonu <= simdi || hedefBaslangic > simdi + MAX_GUN * GUN_MS) return {};

  const simdiIso = now.toISOString();
  const hedefIso = new Date(hedefBaslangic).toISOString();
  return {
    tahmin,
    baslangic_durumu: metinTemizle(ongoru.baslangic_durumu).slice(0, 500),
    basari_kosulu: basariKosulu,
    durum: 'bekliyor',
    kanit: '',
    kanit_url: '',
    olasilik,
    hedef_tarih: hedefIso,
    olculebilir_gosterge: olculebilirGosterge,
    tetikleyici: metinTemizle(ongoru.tetikleyici).slice(0, 300),
    olusturma_tarihi: simdiIso,
    gecerlilik_tarihi: hedefIso,
  };
}

/**
 * Sonuç durumunu modelin beyanına göre değil, kaynak kanıtı ve son tarih
 * kontrollerinden geçirerek kabul eder.
 */
export function ongoruDegerlendirmeGecerliMi({ dog, haber, kanitKaynaklari = [], now = new Date() }) {
  if (!dog || !haber?.ongoruler || !['tuttu', 'kismen', 'degisti', 'belirsiz'].includes(dog.durum)) return false;
  const ongoru = haber.ongoruler;
  if (!metinTemizle(ongoru.basari_kosulu) || !metinTemizle(ongoru.olculebilir_gosterge)) return false;

  const sonTarihHam = ongoru.hedef_tarih || ongoru.gecerlilik_tarihi;
  const sonTarih = Date.parse(String(sonTarihHam || ''));
  if (!Number.isFinite(sonTarih)) return false;
  const sonTarihSonu = sonTarih + GUN_MS - 1;
  const sonTarihGecti = now.getTime() > sonTarihSonu;

  if (dog.durum === 'belirsiz') {
    return sonTarihGecti && metinTemizle(dog.kanit).length >= 20;
  }

  const kanit = metinTemizle(dog.kanit);
  const kanitUrl = urlKanonik(dog.kanit_url);
  if (kanit.length < 35 || !kanitUrl) return false;

  const kaynak = kanitKaynaklari.find((item) =>
    !item.metadataOnly &&
    !item.sendikasyon &&
    metinTemizle(item.aciklama).length >= 30 &&
    urlKanonik(item.url) === kanitUrl
  );
  if (!kaynak) return false;

  // Erken sonuç ancak gerçekleşmiş olayı anlatan güncel kaynak açıklamasıyla
  // doğrulanır; olasılık, niyet ve beklenti cümleleri tek başına kabul edilmez.
  const kanitMetni = metinTemizle(kaynak.aciklama);
  if (/\b(muhtemelen|olabilir|bekleniyor|beklenmektedir|ihtimal|planlıyor|hedefliyor|görüşmeler sürüyor|gündeme gelebilir)\b/iu.test(kanitMetni)) return false;

  return true;
}
