import test from 'node:test';
import assert from 'node:assert/strict';
import { somutEtkiTemizle, olasiEtkilerTemizle } from '../lib/somutEtki.js';
test('kanıtsız veya genel etki alanlarını boş bırakır', () => {
  assert.deepEqual(somutEtkiTemizle({ turkiye_etkisi: 'Belirtilmemiş', cuzdan_etkisi: 'Doğrudan etki yok', kazananlar: ['Yok'], kaybedenler: [] }), { kazananlar: [], kaybedenler: [] });
});
test('doğrudan etki metnini korur, diğer alanları uydurmaz', () => {
  assert.deepEqual(somutEtkiTemizle({ turkiye_etkisi: 'Yayımlanan tarife 1 Ocak itibarıyla ithalat maliyetini artırıyor.', cuzdan_etkisi: '', kazananlar: ['Yerli üreticiler'], kaybedenler: ['İthalatçılar'] }), {
    turkiye_etkisi: 'Yayımlanan tarife 1 Ocak itibarıyla ithalat maliyetini artırıyor.', kazananlar: ['Yerli üreticiler'], kaybedenler: ['İthalatçılar'],
  });
});
test('spekülatif ve kısa stratejik etki maddelerini dışarıda bırakır', () => {
  assert.deepEqual(olasiEtkilerTemizle(['Etkisi olabilir', 'Bölgesel güç dengelerinde doğrulanmış kurumsal değişiklik meydana geldi.']), ['Bölgesel güç dengelerinde doğrulanmış kurumsal değişiklik meydana geldi.']);
});
