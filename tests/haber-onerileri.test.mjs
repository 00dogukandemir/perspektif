import test from 'node:test';
import assert from 'node:assert/strict';
import { haberOneriProfiliOlustur, haberOneriSkoru } from '../lib/haberOnerileri.js';

const ilgilenilen = [
  { id: '1', kategori: 'Siyaset', konu_ekseni: 'siyaset', baslik: 'TBMM seçim reformu ve anayasa görüşmeleri', net_bilgi: 'Meclis komisyonu seçim düzenlemesini ele aldı.', kilit_aktorler: ['TBMM', 'CHP'] },
  { id: '2', kategori: 'Siyaset', konu_ekseni: 'siyaset', baslik: 'CHP kurultayında yeni yönetim seçildi', net_bilgi: 'Parti kongresinde yeni kararlar alındı.', kilit_aktorler: ['CHP', 'Özgür Özel'] },
];

test('tek ortak kelime tek başına öneri üretmez', () => {
  const profil = haberOneriProfiliOlustur(ilgilenilen, ['1', '2']);
  const sonuc = haberOneriSkoru({ id: '3', konu_ekseni: 'diplomasi', baslik: 'Yeni görüşme açıklaması', net_bilgi: 'Görüşme bugün yapıldı.', kilit_aktorler: [] }, profil);
  assert.equal(sonuc.oneriliyor, false);
});

test('konu ve ortak aktör sinyali güçlü öneri üretir', () => {
  const profil = haberOneriProfiliOlustur(ilgilenilen, ['1', '2']);
  const sonuc = haberOneriSkoru({ id: '3', konu_ekseni: 'siyaset', baslik: 'CHP ve TBMM yeni anayasa teklifini görüştü', net_bilgi: 'Meclis komisyonunda seçim düzenlemesi ele alındı.', kilit_aktorler: ['CHP', 'TBMM'], onem_puani: 7 }, profil);
  assert.equal(sonuc.oneriliyor, true);
  assert.ok(sonuc.nedenler.length >= 2);
});

test('uzmanlık alanı, editoryal önemle birlikte öneri üretebilir', () => {
  const profil = haberOneriProfiliOlustur([], []);
  const sonuc = haberOneriSkoru({ id: '4', kategori: 'Siyaset', baslik: 'Anayasa hukuku ve seçim sistemi', net_bilgi: 'Parlamento yeni seçim kanununu tartışıyor.', onem_puani: 9 }, profil, ['Anayasa Hukuku']);
  assert.equal(sonuc.oneriliyor, true);
});


test('eski Dış Politika etiketi kişisel öneri profilinde diplomasi olarak sayılır', () => {
  const profil = haberOneriProfiliOlustur([
    { id: '5', kategori: 'Dış Politika', konu_ekseni: 'siyaset', baslik: 'Bölgesel diplomasi ve dış politika', kilit_aktorler: [] },
  ], ['5']);
  assert.equal(profil.kategoriler.diplomasi, 1);
  assert.equal(profil.kategoriler.siyaset, undefined);
});
