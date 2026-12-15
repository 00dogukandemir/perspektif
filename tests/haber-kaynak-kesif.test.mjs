import test from 'node:test';
import assert from 'node:assert/strict';
import {
  gdeltSorguUrl,
  gdeltMakaleleriniNormalizeEt,
  gdeltKesifAra,
} from '../lib/gdeltKesif.js';
import { HABER_KAYNAK_ENVANTERI, kaynakEnvanteriBul } from '../lib/haberKaynakEnvanteri.js';

test('GDELT sorgusu sabit resmi uç noktaya ve sınırlandırılmış parametrelere gider', () => {
  const url = gdeltSorguUrl({ query: 'Ukraine diplomacy', maxRecords: 500, timespan: '24h' });
  assert.equal(url.origin, 'https://api.gdeltproject.org');
  assert.equal(url.searchParams.get('maxrecords'), '50');
  assert.equal(url.searchParams.get('mode'), 'ArtList');
  assert.equal(url.searchParams.get('format'), 'json');
});

test('boş veya aşırı uzun GDELT sorgusu reddedilir', () => {
  assert.throws(() => gdeltSorguUrl({ query: ' ' }), /boş/);
  assert.throws(() => gdeltSorguUrl({ query: 'x'.repeat(301) }), /300/);
  assert.throws(() => gdeltSorguUrl({ query: 'test', timespan: '365d' }), /zaman aralığı/);
});

test('GDELT makaleleri metadata-only normalize edilir ve güvenli URL şartı aranır', () => {
  const items = gdeltMakaleleriniNormalizeEt({ articles: [
    { title: '  Global   diplomacy ', url: 'https://example.org/story', domain: 'example.org', language: 'English', sourcecountry: 'United States' },
    { title: 'Insecure', url: 'http://example.org/story' },
    { title: 'Local', url: 'https://127.0.0.1/private' },
    { title: '', url: 'https://example.org/no-title' },
  ] });
  assert.equal(items.length, 1);
  assert.equal(items[0].baslik, 'Global diplomacy');
  assert.equal(items[0].tamMetinAlindi, false);
});

test('GDELT istemcisi yönlendirmeyi kapatır ve JSON olmayan yanıtı reddeder', async () => {
  let requestOptions;
  const fakeFetch = async (_url, options) => {
    requestOptions = options;
    return new Response('not json', { status: 200, headers: { 'content-type': 'text/plain' } });
  };
  await assert.rejects(() => gdeltKesifAra({ query: 'election', fetchImpl: fakeFetch }), /içerik türü/);
  assert.equal(requestOptions.redirect, 'error');
  assert.equal(requestOptions.cache, 'no-store');
});

test('kaynak envanteri yeni kurumsal kaynakları aktif etmeden kaydeder', () => {
  assert.ok(HABER_KAYNAK_ENVANTERI.length >= 5);
  assert.equal(kaynakEnvanteriBul('gdelt-doc').durum, 'aday');
  assert.ok(HABER_KAYNAK_ENVANTERI.every((kaynak) => kaynak.durum !== 'aktif'));
});
