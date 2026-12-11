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