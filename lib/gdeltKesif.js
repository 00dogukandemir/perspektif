/**
 * GDELT DOC 2.0 — yalnızca haber keşfi ve kapsam karşılaştırması.
 * Bu modül makale metni/görseli indirmez; yayıncı URL'si ve metadata döndürür.
 */
const GDELT_ENDPOINT = 'https://api.gdeltproject.org/api/v2/doc/doc';
const MAKS_YANIT_BYTE = 1_000_000;
const VARSAYILAN_ZAMAN_ARALIGI = '24h';

function pozitifTamSayi(value, fallback, max) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(parsed, max);
}

export function gdeltSorguUrl({ query, maxRecords = 25, timespan = VARSAYILAN_ZAMAN_ARALIGI }) {
  const ifade = String(query || '').trim();
  if (!ifade) throw new Error('GDELT sorgusu boş olamaz.');
  if (ifade.length > 300) throw new Error('GDELT sorgusu 300 karakteri aşamaz.');
  if (!/^(1h|3h|6h|12h|24h|48h|72h|1week)$/i.test(timespan)) {
    throw new Error('Geçersiz GDELT zaman aralığı.');
  }

  const url = new URL(GDELT_ENDPOINT);
  url.search = new URLSearchParams({
    query: ifade,
    mode: 'ArtList',
    format: 'json',
    sort: 'DateDesc',
    maxrecords: String(pozitifTamSayi(maxRecords, 25, 50)),
    timespan,
  }).toString();
  return url;
}

function guvenliMetin(value, max = 500) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';
}

function makaleUrlDogrula(value) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const ipLiteral = /^\\d{1,3}(?:\\.\\d{1,3}){3}$/.test(host) || host.startsWith('[') || host.includes(':');
    if (url.protocol !== 'https:' || !host || url.username || url.password || ipLiteral) return null;
    if (url.port || host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function gdeltMakaleleriniNormalizeEt(payload) {
  const articles = Array.isArray(payload?.articles) ? payload.articles : [];
  return articles.slice(0, 50).flatMap((item) => {
    const url = makaleUrlDogrula(item?.url);
    const baslik = guvenliMetin(item?.title, 300);
    if (!url || !baslik) return [];
    return [{
      baslik,
      kaynakUrl: url,
      yayinci: guvenliMetin(item?.domain, 160),
      dil: guvenliMetin(item?.language, 20),
      ulke: guvenliMetin(item?.sourcecountry, 80),
      yayinZamani: guvenliMetin(item?.seendate, 32),
      kesifKaynak: 'GDELT DOC 2.0',
      tamMetinAlindi: false,
    }];
  });
}

async function sinirliJsonOku(response) {
  const contentLength = Number(response.headers.get('content-length') || 0);
  if (contentLength > MAKS_YANIT_BYTE) throw new Error('GDELT yanıtı boyut sınırını aşıyor.');
  if (!response.body) throw new Error('GDELT boş yanıt döndürdü.');

  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAKS_YANIT_BYTE) {
        await reader.cancel();
        throw new Error('GDELT yanıtı boyut sınırını aşıyor.');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}

export async function gdeltKesifAra({
  query,
  maxRecords = 25,
  timespan = VARSAYILAN_ZAMAN_ARALIGI,
  fetchImpl = fetch,
  timeoutMs = 8000,
} = {}) {
  const url = gdeltSorguUrl({ query, maxRecords, timespan });
  const response = await fetchImpl(url, {
    method: 'GET',
    headers: { accept: 'application/json' },
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`GDELT HTTP ${response.status}`);
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('json')) {
    throw new Error('GDELT beklenmeyen içerik türü döndürdü.');
  }
  const payload = await sinirliJsonOku(response);
  return gdeltMakaleleriniNormalizeEt(payload);
}
