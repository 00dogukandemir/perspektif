const ARAMA_ADLARI = {
  'Türkiye': 'Turkey',
  'ABD': 'United States',
  'Çin': 'China',
  'Rusya': 'Russia',
  'Ukrayna': 'Ukraine',
  'İran': 'Iran',
  'İsrail': 'Israel',
  'Almanya': 'Germany',
  'Fransa': 'France',
  'İngiltere': 'United Kingdom',
  'Yunanistan': 'Greece',
  'Suriye': 'Syria',
  'Lübnan': 'Lebanon',
  'Yemen': 'Yemen',
  'Suudi Arabistan': 'Saudi Arabia',
  'Katar': 'Qatar',
  'Mısır': 'Egypt',
  'İtalya': 'Italy',
  'İspanya': 'Spain',
  'Polonya': 'Poland',
  'Japonya': 'Japan',
  'Hindistan': 'India',
  'Brezilya': 'Brazil',
};

// Profil sayfası olan ülkeler: menü ve bağlantılar bu listeyi kullanır.
export const ULKE_ADLARI = Object.keys(ARAMA_ADLARI);

export function ulkeAramaAdi(ad) {
  return ARAMA_ADLARI[ad] || ad;
}

export async function ulkeGenelVerisi(ad) {
  const arama = encodeURIComponent(ulkeAramaAdi(ad));
  const url = `https://restcountries.com/v3.1/name/${arama}?fields=name,capital,population,region,subregion,government,currencies,languages,cca2,cca3,flags`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Ülke verisi alınamadı: HTTP ${res.status}`);
  const data = await res.json();
  const ulke = Array.isArray(data) ? data[0] : null;
  if (!ulke) return null;

  const para = ulke.currencies ? Object.values(ulke.currencies)[0] : null;
  const diller = ulke.languages ? Object.values(ulke.languages) : [];

  return {
    ad: ulke.name?.common || ad,
    baskent: Array.isArray(ulke.capital) ? ulke.capital.join(', ') : '',
    nufus: Number(ulke.population) || null,
    bolge: ulke.region || '',
    altBolge: ulke.subregion || '',
    yonetim: ulke.government || '',
    paraBirimi: para ? `${para.name} (${para.symbol || ''})` : '',
    diller,
    cca2: ulke.cca2 || '',
    cca3: ulke.cca3 || '',
    bayrak: ulke.flags?.svg || ulke.flags?.png || '',
    kaynak: `https://restcountries.com/v3.1/name/${arama}`,
  };
}

async function dunyaBankasi(ulkeKodu, gosterge) {
  const url = `https://api.worldbank.org/v2/country/${ulkeKodu}/indicator/${gosterge}?format=json&per_page=1&mrnev=1`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = await res.json();
  const satir = Array.isArray(data) && Array.isArray(data[1]) ? data[1][0] : null;
  if (!satir || satir.value == null) return null;
  return { deger: Number(satir.value), yil: satir.date || '' };
}

export async function ulkeEkonomiVerisi(ulkeKodu) {
  if (!ulkeKodu) return null;
  const [gsyh, enflasyon] = await Promise.all([
    dunyaBankasi(ulkeKodu, 'NY.GDP.MKTP.CD'),
    dunyaBankasi(ulkeKodu, 'FP.CPI.TOTL.ZG'),
  ]);
  return {
    gsyh,
    enflasyon,
    kaynak: `https://data.worldbank.org/country/${ulkeKodu}`,
  };
}

export async function ulkeGostergeleri(ulkeKodu) {
  if (!ulkeKodu) return null;
  const [askeri, ticaret, enerji] = await Promise.all([
    dunyaBankasi(ulkeKodu, 'MS.MIL.XPND.GD.ZS'),
    dunyaBankasi(ulkeKodu, 'NE.TRD.GNFS.ZS'),
    dunyaBankasi(ulkeKodu, 'EG.IMP.CONS.ZS'),
  ]);
  return { askeri, ticaret, enerji };
}

const ITTIFAKLAR = {
  'Türkiye': ['NATO', 'G20'],
  'ABD': ['NATO', 'G7', 'G20', 'BM Güvenlik Konseyi'],
  'Çin': ['BRICS', 'G20', 'BM Güvenlik Konseyi', 'ŞİÖ'],
  'Rusya': ['BRICS', 'G20', 'BM Güvenlik Konseyi', 'KGAÖ', 'ŞİÖ'],
  'Ukrayna': ['Bağımsız Devletler Topluluğu (eski)'],
  'İran': ['BRICS', 'ŞİÖ'],
  'İsrail': ['BM üyesi'],
  'Almanya': ['NATO', 'AB', 'G7', 'G20'],
  'Fransa': ['NATO', 'AB', 'G7', 'G20', 'BM Güvenlik Konseyi'],
  'İngiltere': ['NATO', 'G7', 'G20', 'BM Güvenlik Konseyi'],
  'Yunanistan': ['NATO', 'AB'],
  'Suriye': ['Arap Birliği (askıda)'],
  'Lübnan': ['Arap Birliği'],
  'Yemen': ['Arap Birliği'],
  'Suudi Arabistan': ['G20', 'Körfez İşbirliği Konseyi', 'Arap Birliği'],
  'Katar': ['Körfez İşbirliği Konseyi', 'Arap Birliği'],
  'Mısır': ['BRICS', 'Arap Birliği'],
  'İtalya': ['NATO', 'AB', 'G7', 'G20'],
  'İspanya': ['NATO', 'AB'],
  'Polonya': ['NATO', 'AB'],
  'Japonya': ['G7', 'G20'],
  'Hindistan': ['BRICS', 'G20', 'ŞİÖ'],
  'Brezilya': ['BRICS', 'G20', 'Mercosur'],
};

export function ulkeIttifaklari(ad) {
  return ITTIFAKLAR[ad] || [];
}

export async function ulkeYonetimVerisi(ad) {
  const ara = await fetch(
    `https://www.wikidata.org/w/api.php?action=wbsearchentities&search=${encodeURIComponent(ad)}&language=tr&format=json&origin=*`
  ).then((r) => r.json());
  const id = ara?.search?.[0]?.id;
  if (!id) return null;

  const veri = await fetch(`https://www.wikidata.org/wiki/Special:EntityData/${id}.json`).then((r) => r.json());
  const varlik = veri?.entities?.[id];
  const iddialar = varlik?.claims || {};

  function ilkDeger(ozellik) {
    const d = iddialar[ozellik]?.[0]?.mainsnak?.datavalue?.value;
    return typeof d === 'object' ? d?.id : d;
  }

  const devletBaskaniId = ilkDeger('P35');
  const hukumetBaskaniId = ilkDeger('P6');
  const yasamaId = ilkDeger('P194');
  const merkezBankasiId = ilkDeger('P238');
  const idler = [devletBaskaniId, hukumetBaskaniId, yasamaId, merkezBankasiId].filter(Boolean);

  let etiketler = {};
  if (idler.length > 0) {
    const etiketVerisi = await fetch(
      `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${idler.join('|')}&props=labels&languages=tr|en&format=json&origin=*`
    ).then((r) => r.json());
    Object.entries(etiketVerisi?.entities || {}).forEach(([anahtar, deger]) => {
      etiketler[anahtar] = deger?.labels?.tr?.value || deger?.labels?.en?.value || anahtar;
    });
  }

  return {
    devletBaskani: etiketler[devletBaskaniId] || '',
    hukumetBaskani: etiketler[hukumetBaskaniId] || '',
    yasama: etiketler[yasamaId] || '',
    merkezBankasi: etiketler[merkezBankasiId] || '',
    kaynak: `https://www.wikidata.org/wiki/${id}`,
  };
}

export function sayiYaz(deger) {
  if (deger == null || Number.isNaN(Number(deger))) return '—';
  return new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(Number(deger));
}

export function paraYaz(deger) {
  if (deger == null || Number.isNaN(Number(deger))) return '—';
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Number(deger));
}