import { NextResponse } from 'next/server';

// Ülke verisi tarayıcıdan doğrudan dış servise gitmiyordu: CORS ve ağ
// engelleri "Failed to fetch" üretiyordu. Tüm dış çağrılar sunucuda yapılır.
export const dynamic = 'force-dynamic';

const BASLIKLAR = {
  'User-Agent': 'PERSPEKTIF/1.0 (strateji ve dis politika analizi)',
  Accept: 'application/json',
};

// REST Countries eski sürümleri kapatıldı. Çekirdek ülke bilgisi Wikidata'dan
// okunur; böylece ek API anahtarı gerekmez.
const bellek = new Map();

async function jsonAl(url) {
  const res = await fetch(url, { headers: BASLIKLAR, next: { revalidate: 86400 } });
  if (!res.ok) throw new Error(`Kaynak yanıtı: HTTP ${res.status}`);
  return res.json();
}

function etiketlerGetir(veri) {
  const harita = {};
  Object.entries(veri?.entities || {}).forEach(([anahtar, deger]) => {
    harita[anahtar] = deger?.labels?.tr?.value || deger?.labels?.en?.value || '';
  });
  return harita;
}

// Wikidata aramasında ilk sonuç her zaman ülke değildir; aynı adı taşıyan
// kişi, kurum veya yerleşim yeri çıkabilir. Ülke varlığı P31 (instance of)
// ülke/egemen devlet sınıfı ya da ISO 3166 kodlarıyla doğrulanır.
const ULKE_TURLERI = new Set(['Q6256', 'Q3624078', 'Q7275']);

function ulkeVarligiMi(iddialar) {
  const turler = (iddialar?.P31 || [])
    .map((v) => v?.mainsnak?.datavalue?.value?.id)
    .filter(Boolean);
  if (turler.some((t) => ULKE_TURLERI.has(t))) return true;
  return Boolean(iddialar?.P297?.[0] || iddialar?.P298?.[0]);
}

function sadelestir(metin) {
  return String(metin || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .replace(/[^a-z0-9]/g, '');
}

function ilkId(iddialar, ozellik) {
  const adaylar = iddialar[ozellik] || [];
  const tercih = adaylar.find((v) => v.rank === 'preferred') || adaylar[0];
  const d = tercih?.mainsnak?.datavalue?.value;
  return typeof d === 'object' ? d?.id : d;
}

function idler(iddialar, ozellik, sinir = 6) {
  return (iddialar[ozellik] || [])
    .map((v) => v?.mainsnak?.datavalue?.value)
    .filter((d) => d && typeof d === 'object' && d.id)
    .map((d) => d.id)
    .slice(0, sinir);
}

function enBuyukNufus(iddialar) {
  const adaylar = (iddialar.P1082 || [])
    .map((v) => ({
      deger: Number(v?.mainsnak?.datavalue?.value?.amount),
      yil: Number(String(v?.qualifiers?.P585?.[0]?.datavalue?.value?.time || '').slice(1, 5)) || null,
    }))
    .filter((x) => Number.isFinite(x.deger) && x.deger > 0)
    .sort((a, b) => b.deger - a.deger);
  return adaylar[0] || null;
}

async function varlikGetir(ad) {
  const anahtar = String(ad || '').toLocaleLowerCase('tr-TR');
  const kayit = bellek.get(anahtar);
  if (kayit && Date.now() - kayit.zaman < 10 * 60 * 1000) return kayit.deger;

  const arama = await jsonAl(
    `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(ad)}&language=tr&uselang=tr&format=json`
  );
  const adaylar = (arama?.search || []).slice(0, 5).map((x) => x.id).filter(Boolean);
  if (adaylar.length === 0) {
    bellek.set(anahtar, { zaman: Date.now(), deger: null });
    return null;
  }

  const veri = await jsonAl(
    `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${adaylar.join('|')}&props=claims|labels&languages=tr|en&format=json`
  );
  const ulkeler = adaylar
    .map((id) => ({ id, varlik: veri?.entities?.[id] }))
    .filter(({ varlik }) => ulkeVarligiMi(varlik?.claims));

  const secilen =
    ulkeler.find(({ varlik }) =>
      sadelestir(varlik?.labels?.tr?.value || varlik?.labels?.en?.value) === sadelestir(ad)
    ) || ulkeler[0];

  if (!secilen) {
    bellek.set(anahtar, { zaman: Date.now(), deger: null });
    return null;
  }

  const deger = { id: secilen.id, iddialar: secilen.varlik?.claims || {} };
  bellek.set(anahtar, { zaman: Date.now(), deger });
  return deger;
}

async function etiketHaritasi(idListesi) {
  const tekler = Array.from(new Set(idListesi.filter(Boolean)));
  if (tekler.length === 0) return {};
  const veri = await jsonAl(
    `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${tekler.join('|')}&props=labels&languages=tr|en&format=json`
  );
  return etiketlerGetir(veri);
}

async function genelVeri(ad) {
  if (!ad) return null;
  const varlik = await varlikGetir(ad);
  if (!varlik) return null;
  const c = varlik.iddialar;

  const kapitalId = ilkId(c, 'P36');
  const paraId = ilkId(c, 'P38');
  const dilIdleri = idler(c, 'P37');
  const yonetimIdleri = idler(c, 'P122', 2);
  const uyelikIdleri = idler(c, 'P463', 12);
  const kitaId = ilkId(c, 'P30');
  const bayrakDosya = c.P41?.[0]?.mainsnak?.datavalue?.value;
  const nufus = enBuyukNufus(c);

  const etiketler = await etiketHaritasi([
    kapitalId,
    paraId,
    kitaId,
    ...dilIdleri,
    ...yonetimIdleri,
    ...uyelikIdleri,
  ]);

  const cca2 = c.P297?.[0]?.mainsnak?.datavalue?.value || '';
  const cca3 = c.P298?.[0]?.mainsnak?.datavalue?.value || '';

  return {
    ad,
    baskent: etiketler[kapitalId] || '',
    nufus: nufus?.deger || null,
    nufusYili: nufus?.yil || null,
    bolge: etiketler[kitaId] || '',
    altBolge: '',
    yonetim: yonetimIdleri.map((x) => etiketler[x]).filter(Boolean).join(', '),
    // P463 = member of. İttifaklar artık statik listeden değil, Wikidata'dan
    // canlı okunur; ülke profili ve karşılaştırma aynı kaynağı kullanır.
    ittifaklar: uyelikIdleri.map((x) => etiketler[x]).filter(Boolean),
    paraBirimi: etiketler[paraId] || '',
    diller: dilIdleri.map((x) => etiketler[x]).filter(Boolean),
    cca2,
    cca3,
    bayrak: bayrakDosya
      ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(bayrakDosya)}`
      : '',
    kaynak: `https://www.wikidata.org/wiki/${varlik.id}`,
  };
}

async function yonetimVerisi(ad) {
  if (!ad) return null;
  const varlik = await varlikGetir(ad);
  if (!varlik) return null;
  const c = varlik.iddialar;

  const devletBaskaniId = ilkId(c, 'P35');
  const hukumetBaskaniId = ilkId(c, 'P6');
  const yasamaId = ilkId(c, 'P194');
  const merkezBankasiId = ilkId(c, 'P238');
  const etiketler = await etiketHaritasi([
    devletBaskaniId,
    hukumetBaskaniId,
    yasamaId,
    merkezBankasiId,
  ]);

  return {
    devletBaskani: etiketler[devletBaskaniId] || '',
    hukumetBaskani: etiketler[hukumetBaskaniId] || '',
    yasama: etiketler[yasamaId] || '',
    merkezBankasi: etiketler[merkezBankasiId] || '',
    kaynak: `https://www.wikidata.org/wiki/${varlik.id}`,
  };
}

async function dunyaBankasi(ulkeKodu, gosterge) {
  const url = `https://api.worldbank.org/v2/country/${ulkeKodu}/indicator/${gosterge}?format=json&per_page=1&mrnev=1`;
  const data = await jsonAl(url);
  const satir = Array.isArray(data) && Array.isArray(data[1]) ? data[1][0] : null;
  if (!satir || satir.value == null) return null;
  return { deger: Number(satir.value), yil: satir.date || '' };
}

async function ekonomiVerisi(kod) {
  if (!kod) return null;
  const [gsyh, enflasyon] = await Promise.all([
    dunyaBankasi(kod, 'NY.GDP.MKTP.CD').catch(() => null),
    dunyaBankasi(kod, 'FP.CPI.TOTL.ZG').catch(() => null),
  ]);
  return { gsyh, enflasyon, kaynak: `https://data.worldbank.org/country/${kod}` };
}

async function gostergeVerisi(kod) {
  if (!kod) return null;
  const [askeri, ticaret, enerji] = await Promise.all([
    dunyaBankasi(kod, 'MS.MIL.XPND.GD.ZS').catch(() => null),
    dunyaBankasi(kod, 'NE.TRD.GNFS.ZS').catch(() => null),
    dunyaBankasi(kod, 'EG.IMP.CONS.ZS').catch(() => null),
  ]);
  return { askeri, ticaret, enerji };
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const tip = searchParams.get('tip') || 'genel';
  const ad = (searchParams.get('ad') || '').trim();
  const kod = (searchParams.get('kod') || '').trim();

  try {
    if (tip === 'genel') {
      const veri = await genelVeri(ad);
      if (!veri) return NextResponse.json({ error: 'Ülke bulunamadı.' }, { status: 404 });
      return NextResponse.json(veri);
    }
    if (tip === 'yonetim') return NextResponse.json(await yonetimVerisi(ad));
    if (tip === 'ekonomi') return NextResponse.json(await ekonomiVerisi(kod));
    if (tip === 'gostergeler') return NextResponse.json(await gostergeVerisi(kod));
    return NextResponse.json({ error: 'Bilinmeyen veri türü.' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Canlı ülke verisi şu an alınamadı.' }, { status: 502 });
  }
}
