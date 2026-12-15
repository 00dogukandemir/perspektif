import test from 'node:test';
import assert from 'node:assert/strict';
import { konuBul, altKonuBul } from '../lib/konular.js';

test('Türkiye iç siyaseti ayrı Türkiye Gündemi kategorisine alınır', () => {
  const haber = { baslik: 'TBMM komisyonunda yeni kanun teklifi görüşüldü', net_bilgi: 'Türkiye Büyük Millet Meclisi komisyonu teklifi ele aldı.' };
  assert.equal(konuBul(haber).id, 'turkiye');
  assert.equal(altKonuBul(haber).id, 'tr-ic-siyaset');
});

test('Türkiye kamu ekonomisi ve çalışma hayatı ayrı alt başlıkta sınıflanır', () => {
  const haber = { baslik: 'TÜİK yeni enflasyon verilerini açıkladı', net_bilgi: 'Veriler Türkiye ekonomisi ve ücret politikası açısından değerlendirildi.' };
  assert.equal(konuBul(haber).id, 'turkiye');
  assert.equal(altKonuBul(haber).id, 'tr-ekonomi-emek');
});

test('Türkiye ile ilgili dış politika haberi iç gündeme yanlışlıkla alınmaz', () => {
  const haber = { baslik: 'Türkiye ve Katar dışişleri bakanları görüştü', net_bilgi: 'İki ülke bölgesel gelişmeleri ele aldı.', konu_ekseni: 'diplomasi' };
  assert.equal(konuBul(haber).id, 'diplomasi');
});

test('Yabancı ülkenin iç siyaseti Türkiye Gündemi sayılmaz', () => {
  const haber = { baslik: 'ABD Kongresi yeni bütçe tasarısını görüştü', net_bilgi: 'Temsilciler Meclisi oylama yaptı.', konu_ekseni: 'siyaset' };
  assert.equal(konuBul(haber).id, 'siyaset');
});
