import test from 'node:test';
import assert from 'node:assert/strict';
import {
  rssUrlDogrula,
  rssXmlGuvenliCek,
  rssIzinliHostlariOlustur,
} from '../lib/rssGuvenliCek.js';
import {
  gdeltSorguUrl,
  gdeltMakaleleriniNormalizeEt,
  gdeltKesifAra,
} from '../lib/gdeltKesif.js';
import { HABER_KAYNAK_ENVANTERI, MEVCUT_RSS_KAYNAK_ENVANTERI, PASIF_BING_KAYNAKLARI, ADAY_DOGRUDAN_RSS_KAYNAKLARI, TUM_HABER_KAYNAK_ENVANTERI, kaynakEnvanteriBul } from '../lib/haberKaynakEnvanteri.js';
import { havuzuTekillestir, analizeUygunHaberler } from '../lib/haberSecimi.js';
import { RSS_KAYNAKLARI } from '../lib/rssKaynaklari.js';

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

test('GDELT makaleleri metadata-only normalize edilir ve IP URL reddedilir', () => {
  const items = gdeltMakaleleriniNormalizeEt({ articles: [
    { title: '  Global   diplomacy ', url: 'https://example.org/story', domain: 'example.org', language: 'English', sourcecountry: 'United States' },
    { title: 'Insecure', url: 'http://example.org/story' },
    { title: 'Local', url: 'https://127.0.0.1/private' },
    { title: 'Custom port', url: 'https://example.org:8443/story' },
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

test('RSS URL yalnızca HTTPS ve envanterdeki hostlara izin verir', () => {
  const allowed = new Set(['feeds.example.org']);
  assert.equal(rssUrlDogrula('https://feeds.example.org/rss', allowed).hostname, 'feeds.example.org');
  assert.throws(() => rssUrlDogrula('http://feeds.example.org/rss', allowed), /HTTPS/);
  assert.throws(() => rssUrlDogrula('https://127.0.0.1/rss', allowed), /güvenli/);
  assert.throws(() => rssUrlDogrula('https://attacker.example/rss', allowed), /izin listesinde/);
});

test('RSS istemcisi yönlendirmeyi kapatır, XML doğrular ve DTD/ENTITY reddeder', async () => {
  const allowed = new Set(['feeds.example.org']);
  let options;
  const validFetch = async (_url, opts) => {
    options = opts;
    return new Response('<?xml version="1.0"?><rss><channel></channel></rss>', {
      status: 200,
      headers: { 'content-type': 'application/rss+xml' },
    });
  };
  const xml = await rssXmlGuvenliCek({ url: 'https://feeds.example.org/rss' }, { izinliHostlar: allowed, fetchImpl: validFetch });
  assert.match(xml, /<rss>/);
  assert.equal(options.redirect, 'error');
  assert.equal(options.cache, 'no-store');

  const dtdFetch = async () => new Response('<!DOCTYPE rss [<!ENTITY x "boom">]><rss/>', {
    status: 200, headers: { 'content-type': 'application/rss+xml' },
  });
  await assert.rejects(() => rssXmlGuvenliCek(
    { url: 'https://feeds.example.org/rss' }, { izinliHostlar: allowed, fetchImpl: dtdFetch }
  ), /DTD\/ENTITY/);
});

test('RSS yanıt boyutu ve host allowlist sınırları uygulanır', async () => {
  const allowed = new Set(['feeds.example.org']);
  const largeFetch = async () => new Response('x'.repeat(200), {
    status: 200, headers: { 'content-type': 'application/rss+xml', 'content-length': '200' },
  });
  await assert.rejects(() => rssXmlGuvenliCek(
    { url: 'https://feeds.example.org/rss' },
    { izinliHostlar: allowed, fetchImpl: largeFetch, maxBytes: 100 }
  ), /boyut sınırını/);
  assert.equal(rssIzinliHostlariOlustur([{ url: 'https://feeds.example.org/rss' }]).has('feeds.example.org'), true);
});

test('GDELT keşfi bağımsız yayıncı doğrulaması sayılmaz', () => {
  const merged = havuzuTekillestir([
    { kaynak: 'DW World', title: 'Global diplomacy talks continue in Geneva', link: 'https://dw.com/a/1', desc: 'Global diplomacy talks continue in Geneva between officials.' },
    { kaynak: 'GDELT keşif', title: 'Global diplomacy talks continue in Geneva', link: 'https://dw.com/a/1?utm_source=gdelt', desc: 'Publisher: dw.com' },
  ]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].kaynakSayisi, 1);
});

test('metadata-only başlıklar bağımsız açıklamalı yayıncıyla doğrulanmadan AI analizine girmez', () => {
  const tekBaslik = havuzuTekillestir([
    { kaynak: 'TRT Haber', title: "ABD Başkanı Türkiye ile Ankara'da yeni diplomatik anlaşma imzaladı", link: 'https://www.trthaber.com/haber/1', desc: '', metadataOnly: true },
  ]);
  assert.equal(tekBaslik[0].metadataOnly, true);
  assert.equal(analizeUygunHaberler(tekBaslik).length, 0);

  const desteklenen = havuzuTekillestir([
    { kaynak: 'TRT Haber', title: "ABD Başkanı Türkiye ile Ankara'da yeni diplomatik anlaşma imzaladı", link: 'https://www.trthaber.com/haber/1', desc: '', metadataOnly: true },
    { kaynak: 'DW World', title: "ABD Başkanı Türkiye ile Ankara'da yeni diplomatik anlaşmayı imzaladı", link: 'https://www.dw.com/en/story/2', desc: 'The government announced a new diplomatic initiative during a formal briefing.', metadataOnly: false },
  ]);
  assert.equal(desteklenen.length, 1);
  assert.equal(desteklenen[0].metadataOnly, false);
  assert.equal(desteklenen[0].desc, 'The government announced a new diplomatic initiative during a formal briefing.');
  assert.equal(desteklenen[0].kaynak, 'DW World');
  assert.equal(analizeUygunHaberler(desteklenen).length, 1);
});

test('kaynak envanteri mevcut RSS akışlarını da kapsar ve hepsini otomatik aktifleştirmez', () => {
  assert.ok(HABER_KAYNAK_ENVANTERI.length >= 5);
  assert.ok(MEVCUT_RSS_KAYNAK_ENVANTERI.length > 10);
  assert.ok(kaynakEnvanteriBul('gdelt-doc'));
  assert.ok(MEVCUT_RSS_KAYNAK_ENVANTERI.every((kaynak) => kaynak.durum === 'mevcut'));
  assert.ok(PASIF_BING_KAYNAKLARI.length >= 10);
  assert.ok(PASIF_BING_KAYNAKLARI.every((kaynak) => kaynak.durum === 'pasif' && kaynak.izinDurumu === 'microsoft_kosullari_uygun_degil'));
  assert.ok(PASIF_BING_KAYNAKLARI.every((kaynak) => TUM_HABER_KAYNAK_ENVANTERI.some((kayit) => kayit.feedUrl === kaynak.url && kayit.id)));
  assert.ok(ADAY_DOGRUDAN_RSS_KAYNAKLARI.length >= 15);
  assert.ok(ADAY_DOGRUDAN_RSS_KAYNAKLARI.every((kaynak) => ['aday', 'pasif', 'mevcut', 'kontrollu'].includes(kaynak.durum) && kaynak.izinDurumu));
  assert.ok(ADAY_DOGRUDAN_RSS_KAYNAKLARI.every((kaynak) => ['izin_alinana_kadar_kapali', 'abonelik_ve_yazili_izin_olmadan_kapali', 'yazili_izin_olmadan_kapali', 'resmi_aciklama_ve_orijinal_link', 'yalniz_baslik_kaynak_orijinal_link'].includes(kaynak.kullanim)));
  assert.equal(kaynakEnvanteriBul('aa-yesilhat').izinDurumu, 'abonelik_sozlesmesi_gerekli');
  assert.equal(kaynakEnvanteriBul('haberturk-all').durum, 'pasif');
  assert.equal(kaynakEnvanteriBul('bloomberght').durum, 'pasif');
  assert.ok(kaynakEnvanteriBul('trt-son-dakika'));
  assert.ok(!MEVCUT_RSS_KAYNAK_ENVANTERI.some((kaynak) => kaynak.arac === 'Bing News RSS'));
  assert.ok(MEVCUT_RSS_KAYNAK_ENVANTERI.some((kaynak) => kaynak.ad === 'TRT Haber'));
  assert.ok(['TRT Haber', 'TRT Haber Gündem', 'TRT Haber Ekonomi', 'Hürriyet', 'NTV', 'CNN Türk', 'Milliyet'].every((ad) => RSS_KAYNAKLARI.some((kaynak) => kaynak.ad === ad && kaynak.metadataOnly === true)));
  assert.ok(RSS_KAYNAKLARI.filter((kaynak) => kaynak.metadataOnly).every((kaynak) => !['AA', 'Habertürk', 'Sözcü', 'Bloomberg HT'].includes(kaynak.ad)));
  assert.equal(kaynakEnvanteriBul('trt-son-dakika').durum, 'mevcut');
  assert.equal(kaynakEnvanteriBul('ntv-son-dakika').durum, 'kontrollu');
  assert.ok(MEVCUT_RSS_KAYNAK_ENVANTERI.every((kaynak) => kaynak.izinDurumu));
  assert.ok(MEVCUT_RSS_KAYNAK_ENVANTERI.filter((kaynak) => kaynak.ad === 'TRT Haber' || kaynak.ad === 'Hürriyet').every((kaynak) => kaynak.kullanim === 'yalniz_baslik_kaynak_orijinal_link'));
  assert.ok(['sozcu-gundem', 'aa-yesilhat', 'haberturk-all', 'bloomberght'].every((id) => ['pasif'].includes(kaynakEnvanteriBul(id).durum)));
});


test('kaynak kayıtlarında başlık-only ve açıklamalı kanıt rolleri ayrı korunur', () => {
  const merged = havuzuTekillestir([
    { kaynak: 'TRT Haber', title: 'Ankara Brüksel yeni görüşme takvimi açıkladı', link: 'https://www.trthaber.com/haber/1', desc: '', metadataOnly: true },
    { kaynak: 'DW Türkçe', title: 'Ankara Brüksel yeni görüşme takvimini duyurdu', link: 'https://www.dw.com/tr/story/2', desc: 'Taraflar görüşmelerin gelecek ay başlayacağını açıkladı.', metadataOnly: false },
    { kaynak: 'Hürriyet', title: 'Ankara Brüksel yeni görüşme takvimi açıkladı', link: 'https://www.hurriyet.com.tr/haber/3', desc: '', metadataOnly: true },
  ]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].metadataOnly, false);
  assert.equal(merged[0].kaynakKayitlari.length, 3);
  assert.equal(merged[0].kaynakKayitlari.filter((k) => k.metadataOnly).length, 2);
  assert.equal(merged[0].kaynakKayitlari.filter((k) => !k.metadataOnly).length, 1);
  assert.equal(merged[0].kaynakKayitlari.find((k) => k.ad === 'DW Türkçe').aciklama, 'Taraflar görüşmelerin gelecek ay başlayacağını açıkladı.');
  assert.equal(merged[0].kaynakKayitlari.find((k) => k.ad === 'TRT Haber').aciklama, '');
  assert.equal(merged[0].kaynakKayitlari.every((k) => k.url.startsWith('https://')), true);
  assert.equal(analizeUygunHaberler(merged).length, 1);
});
