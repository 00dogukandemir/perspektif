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

// Dış servisler tarayıcıdan çağrılmaz; CORS hatası yerine kendi sunucumuz
// üzerinden okunur.
async function sunucudanOku(parametreler) {
  const sorgu = new URLSearchParams(parametreler).toString();
  let res;
  try {
    res = await fetch(`/api/ulke-verisi?${sorgu}`, { cache: 'no-store' });
  } catch {
    throw new Error('Canlı veri bağlantısı kurulamadı. Bağlantınızı kontrol edin.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error || 'Canlı veri şu an alınamadı.');
  }
  return data;
}

export async function ulkeGenelVerisi(ad) {
  return sunucudanOku({ tip: 'genel', ad: ulkeAramaAdi(ad) });
}

export async function ulkeEkonomiVerisi(ulkeKodu) {
  if (!ulkeKodu) return null;
  return sunucudanOku({ tip: 'ekonomi', kod: ulkeKodu });
}

export async function ulkeGostergeleri(ulkeKodu) {
  if (!ulkeKodu) return null;
  return sunucudanOku({ tip: 'gostergeler', kod: ulkeKodu });
}

// Sabit yedek liste: yalnızca canlı Wikidata üyeliği (P463) alınamazsa
// kullanılır. Ülke profili ve karşılaştırma önce canlı listeyi dener; sabit
// liste canlı veri gibi gösterilmez, "sabit yedek" olarak etiketlenir.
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
  return sunucudanOku({ tip: 'yonetim', ad });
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
