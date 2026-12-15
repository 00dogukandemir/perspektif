/**
 * Güvenli RSS indirme katmanı.
 * Yalnızca uygulama içinde tanımlı RSS_KAYNAKLARI hostlarına erişir.
 * Yönlendirmeler kapalıdır; böylece izinli bir feed başka bir hedefe sıçrayamaz.
 */
const MAKS_RSS_BYTE = 1_500_000;
const RSS_TIMEOUT_MS = 8000;
const XML_MIME = /(?:application\/(?:rss\+xml|atom\+xml|xml)|text\/xml)/i;

function hostnameTemizle(host) {
  return String(host || '').toLowerCase().replace(/\.$/, '');
}

function ipLiteralMi(host) {
  // RSS kaynakları sabit alan adları olmalı; IP literal hedefleri reddet.
  return /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) || host.includes(':');
}

export function rssUrlDogrula(value, izinliHostlar) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error('RSS URL geçersiz.');
  }
  const host = hostnameTemizle(url.hostname);
  if (url.protocol !== 'https:') throw new Error('RSS yalnızca HTTPS üzerinden alınabilir.');
  if (!host || ipLiteralMi(host) || url.username || url.password) {
    throw new Error('RSS hedefi güvenli değil.');
  }
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) {
    throw new Error('Yerel ağ hedeflerine erişilemez.');
  }
  if (!izinliHostlar?.has(host)) throw new Error('RSS hostu izin listesinde değil.');
  return url;
}

async function sinirliMetinOku(response, maxBytes) {
  const length = Number(response.headers.get('content-length') || 0);
  if (length > maxBytes) throw new Error('RSS yanıtı boyut sınırını aşıyor.');
  if (!response.body) throw new Error('RSS yanıtı boş.');
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new Error('RSS yanıtı boyut sınırını aşıyor.');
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
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
}

export async function rssXmlGuvenliCek(kaynak, {
  izinliHostlar,
  fetchImpl = fetch,
  timeoutMs = RSS_TIMEOUT_MS,
  maxBytes = MAKS_RSS_BYTE,
} = {}) {
  const url = rssUrlDogrula(kaynak?.url, izinliHostlar);
  const response = await fetchImpl(url, {
    method: 'GET',
    headers: {
      accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9',
      'user-agent': 'Perspektif365-NewsBot/1.0 (+https://www.perspektif365.com)',
    },
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`RSS HTTP ${response.status}`);
  const contentType = response.headers.get('content-type') || '';
  const xml = await sinirliMetinOku(response, maxBytes);
  if (/(?:<!DOCTYPE|<!ENTITY)/i.test(xml)) throw new Error('RSS DTD/ENTITY bildirimi içeriyor.');
  const xmlGibi = /^\uFEFF?\s*(?:<\?xml|<rss\b|<feed\b|<rdf:RDF\b)/i.test(xml);
  if (!XML_MIME.test(contentType) && !xmlGibi) {
    throw new Error('RSS yanıtı XML içerik türünde değil.');
  }
  if (!xmlGibi) throw new Error('RSS yanıtı geçerli RSS/Atom başlangıcı içermiyor.');
  return xml;
}

export function rssIzinliHostlariOlustur(kaynaklar) {
  const hosts = new Set();
  for (const kaynak of kaynaklar || []) {
    try {
      const url = new URL(kaynak.url);
      if (url.protocol === 'https:' && !ipLiteralMi(hostnameTemizle(url.hostname))) {
        hosts.add(hostnameTemizle(url.hostname));
      }
    } catch {}
  }
  return hosts;
}
