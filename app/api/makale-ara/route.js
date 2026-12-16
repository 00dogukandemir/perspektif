import { NextResponse } from 'next/server';
import { hizSiniriAsildiMi, sinirMesaji, istemciAnahtari } from '../../../lib/hizSiniri';

// Makale araması tarayıcıdan dış servise gitmiyordu (CORS + 429): sonuç
// "Failed to fetch" oluyordu. Arama sunucudan yapılır.
// Birincil kaynak OpenAlex'tir; anahtar gerektirmez ve özetleri verir.
export const dynamic = 'force-dynamic';

const OPENALEX = 'https://api.openalex.org/works';
const S2_BASE = 'https://api.semanticscholar.org/graph/v1/paper/search';

function ozetBirlestir(indeks) {
  if (!indeks || typeof indeks !== 'object') return '';
  const kelimeler = [];
  Object.entries(indeks).forEach(([kelime, yerler]) => {
    (Array.isArray(yerler) ? yerler : []).forEach((yer) => {
      kelimeler[Number(yer)] = kelime;
    });
  });
  return kelimeler.filter(Boolean).join(' ');
}

async function openAlexAra(sorgu) {
  const url = `${OPENALEX}?search=${encodeURIComponent(sorgu)}&per-page=5&select=id,doi,title,publication_year,cited_by_count,authorships,abstract_inverted_index,primary_location,open_access`;
  const res = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'PERSPEKTIF/1.0 (literatur karsilastirma)' },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) return [];
  const data = await res.json();
  return (Array.isArray(data?.results) ? data.results : [])
    .filter((m) => m?.title)
    .map((m) => {
      const doi = m.doi || '';
      const id = doi || m.id || m.title;
      const oa = m.open_access || {};
      return {
        id,
        title: m.title || '',
        abstract: ozetBirlestir(m.abstract_inverted_index),
        authors: (m.authorships || []).map((a) => a?.author?.display_name).filter(Boolean),
        year: m.publication_year || null,
        citationCount: m.cited_by_count || 0,
        url: m.primary_location?.landing_page_url || doi || m.id || '',
        pdf: oa?.oa_url || null,
      };
    });
}

async function semanticScholarAra(sorgu) {
  const anahtar = (process.env.SEMANTIC_SCHOLAR_API_KEY || '').trim();
  const headers = { Accept: 'application/json' };
  if (anahtar) headers['x-api-key'] = anahtar;
  const url = `${S2_BASE}?query=${encodeURIComponent(sorgu)}&limit=5&fields=paperId,title,abstract,url,authors,year,citationCount,openAccessPdf`;
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(15000) });
  if (!res.ok) return [];
  const data = await res.json();
  return (Array.isArray(data?.data) ? data.data : [])
    .filter((m) => m?.paperId && m?.title)
    .map((m) => ({
      id: m.paperId,
      title: m.title || '',
      abstract: m.abstract || '',
      authors: (m.authors || []).map((a) => a?.name).filter(Boolean),
      year: m.year || null,
      citationCount: m.citationCount || 0,
      url: m.url || `https://www.semanticscholar.org/paper/${m.paperId}`,
      pdf: m.openAccessPdf?.url || null,
    }));
}

export async function GET(request) {
  const sorgu = (new URL(request.url).searchParams.get('q') || '').trim();
  if (!sorgu) return NextResponse.json({ makaleler: [] });
  if (sorgu.length > 300) {
    return NextResponse.json({ error: 'Arama sorgusu en fazla 300 karakter olabilir.' }, { status: 400 });
  }

  const sinir = await hizSiniriAsildiMi(`makale-ara:${istemciAnahtari(request)}`, {
    sinir: 30,
    pencereMs: 60 * 1000,
  });
  if (sinir.asildi) {
    return NextResponse.json({ error: sinirMesaji(sinir.kalanSaniye) }, { status: 429 });
  }

  let makaleler = [];
  try {
    makaleler = await openAlexAra(sorgu);
  } catch {
    makaleler = [];
  }
  if (makaleler.length === 0) {
    try {
      makaleler = await semanticScholarAra(sorgu);
    } catch {
      makaleler = [];
    }
  }

  return NextResponse.json({ makaleler });
}
