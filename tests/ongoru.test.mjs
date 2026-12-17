import test from 'node:test';
import assert from 'node:assert/strict';
import { ongoruNormalize, ongoruDegerlendirmeGecerliMi } from '../lib/ongoru.js';

const simdi = new Date('2026-12-17T12:00:00.000Z');
const gecerliTahmin = {
  tahmin: '2027 yılı net asgari ücretinin 30.000 TL veya üzerinde açıklanması.',
  baslangic_durumu: 'Mevcut net ücret 2026 yılı için açıklanan resmî tutardır.',
  basari_kosulu: 'Yetkili makamın 2027 yılı net asgari ücretini 30.000 TL veya üzerinde resmen açıklaması.',
  olasilik: 65,
  hedef_tarih: '2026-12-27',
  olculebilir_gosterge: 'Çalışma ve Sosyal Güvenlik Bakanlığının resmî açıklaması ve yayımlanan ücret tutarı.',
};

test('ölçülebilir, son tarihli öngörüyü kabul eder', () => {
  const sonuc = ongoruNormalize(gecerliTahmin, simdi);
  assert.equal(sonuc.durum, 'bekliyor');
  assert.equal(sonuc.basari_kosulu, gecerliTahmin.basari_kosulu);
  assert.equal(sonuc.olasilik, 65);
});

test('muğlak ve olasılık diliyle yazılmış tahmini reddeder', () => {
  assert.deepEqual(ongoruNormalize({
    ...gecerliTahmin,
    tahmin: 'Bölgede gerilimin önümüzdeki günlerde artabilir ve taraflar yeni adımlar atabilir.',
  }, simdi), {});
});

test('başarı koşulu veya doğrulama göstergesi olmayan tahmini reddeder', () => {
  assert.deepEqual(ongoruNormalize({ ...gecerliTahmin, basari_kosulu: '' }, simdi), {});
  assert.deepEqual(ongoruNormalize({ ...gecerliTahmin, olculebilir_gosterge: '' }, simdi), {});
});

test('30 günlük pencere dışındaki ve geçmiş son tarihli tahmini reddeder', () => {
  assert.deepEqual(ongoruNormalize({ ...gecerliTahmin, hedef_tarih: '2027-02-01' }, simdi), {});
  assert.deepEqual(ongoruNormalize({ ...gecerliTahmin, hedef_tarih: '2026-12-16' }, simdi), {});
  assert.equal(ongoruNormalize({ ...gecerliTahmin, hedef_tarih: '2026-12-17' }, simdi).durum, 'bekliyor');
});

const haber = { ongoruler: { ...ongoruNormalize(gecerliTahmin, simdi) } };
const kaynak = [{
  url: 'https://example.com/resmi-aciklama',
  aciklama: 'Bakanlık bugün yaptığı açıklamada 2027 yılı net asgari ücretini 31.000 TL olarak duyurdu.',
  metadataOnly: false,
  sendikasyon: false,
}];

test('son tarih gelmeden kanıtsız belirsiz sonucunu kabul etmez', () => {
  assert.equal(ongoruDegerlendirmeGecerliMi({
    dog: { durum: 'belirsiz', kanit: 'Şu ana kadar doğrulayıcı bir haber bulunamadı.' },
    haber,
    now: simdi,
  }), false);
});

test('kaynak bağlantısı olmayan gerçekleşti kararını kabul etmez', () => {
  assert.equal(ongoruDegerlendirmeGecerliMi({
    dog: { durum: 'tuttu', kanit: 'Resmî makam ücret tutarını başarı koşulundaki eşik üzerinde açıkladı.' },
    haber,
    kanitKaynaklari: kaynak,
    now: simdi,
  }), false);
});

test('güncel, açıklamalı ve sendikasyon olmayan kaynakla doğrulanmış sonucu kabul eder', () => {
  assert.equal(ongoruDegerlendirmeGecerliMi({
    dog: {
      durum: 'tuttu',
      kanit: 'Bakanlık 31.000 TL tutarı resmen açıkladı; bu tutar 30.000 TL başarı eşiğini karşılıyor.',
      kanit_url: 'https://example.com/resmi-aciklama',
    },
    haber,
    kanitKaynaklari: kaynak,
    now: simdi,
  }), true);
});

test('yalnızca başlık/link veya sendikasyon kaydını kanıt saymaz', () => {
  const karar = {
    durum: 'tuttu',
    kanit: 'Bakanlık 31.000 TL tutarı resmen açıkladı; bu tutar 30.000 TL başarı eşiğini karşılıyor.',
    kanit_url: 'https://example.com/resmi-aciklama',
  };
  assert.equal(ongoruDegerlendirmeGecerliMi({
    dog: karar, haber, kanitKaynaklari: [{ ...kaynak[0], metadataOnly: true }], now: simdi,
  }), false);
  assert.equal(ongoruDegerlendirmeGecerliMi({
    dog: karar, haber, kanitKaynaklari: [{ ...kaynak[0], sendikasyon: true }], now: simdi,
  }), false);
});

test('son tarihi geçmiş öngörü kanıtsızsa belirsiz olarak kapanabilir', () => {
  assert.equal(ongoruDegerlendirmeGecerliMi({
    dog: { durum: 'belirsiz', kanit: 'Son tarihe kadar başarı koşulunu doğrulayan birincil veya bağımsız kayıt bulunamadı.' },
    haber,
    now: new Date('2026-12-29T12:00:00.000Z'),
  }), true);
});

test('hedef günün gece yarısı geçmesi o günün kalanında öngörüyü geçersiz kılmaz', () => {
  const sonuc = ongoruNormalize({ ...gecerliTahmin, hedef_tarih: '2026-12-17' }, simdi);
  assert.equal(sonuc.durum, 'bekliyor');
  assert.equal(sonuc.hedef_tarih, '2026-12-17T00:00:00.000Z');
});
