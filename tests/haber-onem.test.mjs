import test from 'node:test';
import assert from 'node:assert/strict';
import { onemDegerlendir, kritikleriSec } from '../lib/haberSecimi.js';

test('8/10 önem puanı kritik sayılmaz', () => {
  const sonuc = onemDegerlendir({
    onem_degerlendirmesi: {
      kuresel_etki: 4,
      kalici_sonuc: 4,
      aciliyet: 2,
      turkiye_etkisi: 2,
      haber_degeri: 2,
    },
  }, 2);
  assert.equal(sonuc.puan, 8);
  assert.equal(sonuc.kritik, false);
});

test('9/10 ve üzeri, yeterli ölçüt/kaynak koşuluyla kritiktir', () => {
  const sonuc = onemDegerlendir({
    onem_degerlendirmesi: {
      kuresel_etki: 4,
      kalici_sonuc: 4,
      aciliyet: 4,
      turkiye_etkisi: 2,
      haber_degeri: 2,
    },
  }, 2);
  assert.equal(sonuc.puan, 9);
  assert.equal(sonuc.kritik, true);
});

test('tek bir taramada en fazla bir kritik haber seçilir', () => {
  const adaylar = [
    { id: 'a', puan: 10, kritik: true },
    { id: 'b', puan: 9, kritik: true },
    { id: 'c', puan: 8, kritik: false },
  ];
  assert.deepEqual(kritikleriSec(adaylar).map((x) => x.id), ['a']);
});
