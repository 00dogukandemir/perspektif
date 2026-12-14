import test from 'node:test';
import assert from 'node:assert/strict';

import {
  konuBul,
  konuEtiketi,
  altKonuBul,
  ustKonuId,
  konuBulById,
  KONU_IDLERI,
} from '../lib/konular.js';

test('konuBul NATO ve füze için Savunma döner', () => {
  const haber = { baslik: 'NATO füze savunma sistemi', net_bilgi: '' };
  assert.equal(konuBul(haber).id, 'savunma');
});

test('konuBul enflasyon için Ekonomi döner', () => {
  const haber = { baslik: 'Enflasyon ve faiz kararı', net_bilgi: '' };
  assert.equal(konuBul(haber).id, 'ekonomi');
});

test('konuEtiketi string döner', () => {
  const haber = { baslik: 'Lahey uluslararası hukuk', net_bilgi: '' };
  assert.equal(typeof konuEtiketi(haber), 'string');
  assert.ok(konuEtiketi(haber).length > 0);
});

test('ustKonuId alt başlık için ana kategori döner', () => {
  const altId = KONU_IDLERI.find((id) => konuBulById(id)?.ustId);
  assert.ok(altId);
  const ustId = ustKonuId(altId);
  assert.ok(ustId);
  assert.notEqual(ustId, altId);
});

test('konuBulById alt başlığı bulur', () => {
  const altId = KONU_IDLERI.find((id) => id.includes('-') && konuBulById(id)?.ustId);
  assert.ok(altId);
  const konu = konuBulById(altId);
  assert.ok(konu);
  assert.ok(konu.ustId);
});

test('altKonuBul null veya nesne döner', () => {
  const haber = { baslik: 'Genel haber', net_bilgi: '' };
  const sonuc = altKonuBul(haber);
  assert.ok(sonuc === null || typeof sonuc === 'object');
});

test('KONU_IDLERI tekrar içermez', () => {
  const benzersiz = new Set(KONU_IDLERI);
  assert.equal(benzersiz.size, KONU_IDLERI.length);
});

test('Türkiye iç siyaseti, TBMM ve parti haberleri Siyaset olarak sınıflanır', () => {
  const haber = { baslik: 'TBMM komisyonunda CHP ve AK Parti seçim kanunu teklifini görüştü', net_bilgi: 'Milletvekilleri yeni düzenlemeyi ele aldı.' };
  assert.equal(konuBul(haber).id, 'siyaset');
  assert.equal(altKonuBul(haber)?.id, 'turkiye-ic-siyaset');
});

test('Metin belirsizse geçerli model konu ekseni kullanılır', () => {
  const haber = { baslik: 'Yeni gelişme açıklandı', net_bilgi: '', konu_ekseni: 'siyaset' };
  assert.equal(konuBul(haber).id, 'siyaset');
});


test('Eski Dış Politika etiketi modelin genel siyaset eksenini ezmez', () => {
  const haber = { kategori: 'Dış Politika', konu_ekseni: 'siyaset', baslik: 'Yeni gelişme açıklandı', net_bilgi: '' };
  assert.equal(konuBul(haber).id, 'diplomasi');
});
