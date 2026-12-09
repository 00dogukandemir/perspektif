import { NextResponse } from 'next/server';
import { geminiCagir } from '../../../lib/gemini';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const OPENALEX_BASE = 'https://api.openalex.org';

const KATEGORI_HARITASI = {
  'Dış Politika': { arama: 'international relations foreign policy', konu: 'International Relations and Foreign Policy' },
  'Güvenlik & Savunma': { arama: 'security defense military strategy', konu: 'Security Studies' },
  'Ekonomi & Finans': { arama: 'economics international trade finance', konu: 'Economics' },
  'Enerji & Koridorlar': { arama: 'energy policy corridors', konu: 'Energy Policy' },
  'Avrupa Birliği': { arama: 'European Union politics governance', konu: 'European Union' },
  'Ortadoğu & Avrasya': { arama: 'Middle East Eurasia politics', konu: 'Middle East' },
  'Uluslararası Hukuk': { arama: 'international law human rights', konu: 'International Law' },
  'Teknoloji & Yapay Zeka': { arama: 'technology artificial intelligence', konu: 'Artificial Intelligence' },
  'Çevre & İklim': { arama: 'climate change environment policy', konu: 'Climate Change' },
  'Sağlık & Pandemi': { arama: 'public health pandemic', konu: 'Public Health' },
};

function tarihAraligi() {
  const bugun = new Date();
  const once = new Date(bugun.getTime() - 30 * 24 * 60 * 60 * 1000);
  return {
    from: once.toISOString().slice(0, 10),
    to: bugun.toISOString().slice(0, 10),
  };
}

async function openAlexKonuBul(aramaTermi) {
  try {
    const url = `${OPENALEX_BASE}/topics?search=${encodeURIComponent(aramaTermi)}&per_page=3`;
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) return null;
    const data = await res.json();
    const ilk = Array.isArray(data?.results) ? data.results[0] : null;
    return ilk?.id || null;
  } catch {
    return null;
  }
}

async function openAlexCalistir({ filter, search, sort, perPage = 10 }) {
  const params = new URLSearchParams();
  if (filter) params.set('filter', filter);
  if (search) params.set('search', search);
  if (sort) params.set('sort', sort);
  params.set('per_page', String(perPage));
  params.set(
    'select',
    'id,display_name,publication_date,cited_by_count,doi,primary_location,authorships,abstract_inverted_index,open_access'
  );
  try {
    const res = await fetch(`${OPENALEX_BASE}/works?${params.toString()}`, {
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.results) ? data.results : [];
  } catch {
    return [];
  }
}

function ozetCikar(work) {
  const idx = work?.abstract_inverted_index;
  if (!idx || typeof idx !== 'object') return '';
  const words = [];
  for (const [word, positions] of Object.entries(idx)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) {
      if (typeof pos === 'number') words[pos] = word;
    }
  }
  return words.filter(Boolean).join(' ').slice(0, 1200);
}

function makaleNormalize(work) {
  const authors = Array.isArray(work?.authorships)
    ? work.authorships
        .map((a) => a?.author?.display_name)
        .filter(Boolean)
        .slice(0, 6)
    : [];
  const pdfUrl =
    work?.open_access?.oa_url ||
    work?.primary_location?.pdf_url ||
    null;
  return {
    paperId: work?.id || '',
    title: work?.display_name || '',
    abstract: ozetCikar(work),
    url: work?.doi ? `https://doi.org/${work.doi}` : work?.id || '',
    doi: work?.doi || null,
    authors,
    year: work?.publication_date ? work.publication_date.slice(0, 4) : null,
    publicationDate: work?.publication_date || null,
    citationCount: work?.cited_by_count || 0,
    journal: work?.primary_location?.source?.display_name || null,
    pdfUrl,
  };
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const kategori = (body?.kategori || '').trim() || 'Dış Politika';

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return NextResponse.json({ error: 'GEMINI_API_KEY eksik' }, { status: 500 });
    }

    const eslesme = KATEGORI_HARITASI[kategori] || {
      arama: kategori,
      konu: kategori,
    };

    const { from, to } = tarihAraligi();

    // 1. OpenAlex konu (topic) bul ve o konudaki son 30 gün makalelerini çek
    const topicId = await openAlexKonuBul(eslesme.konu);
    let works = [];
    if (topicId) {
      works = await openAlexCalistir({
        filter: `topics.id:${topicId},from_publication_date:${from},to_publication_date:${to},type:article,has_abstract:true,primary_location.source.type:journal,has_doi:true`,
        sort: 'cited_by_count:desc',
        perPage: 12,
      });
    }

    // 2. Yedek: konu bulunamazsa veya sonuç yoksa arama terimiyle çek
    if (works.length === 0) {
      works = await openAlexCalistir({
        search: eslesme.arama,
        filter: `from_publication_date:${from},to_publication_date:${to},type:article,has_abstract:true,has_doi:true`,
        sort: 'cited_by_count:desc',
        perPage: 12,
      });
    }

    if (works.length === 0) {
      return NextResponse.json({
        makale: null,
        analiz: 'Bu kategori ve tarih aralığında uygun hakem onaylı makale bulunamadı.',
      });
    }

    const secilen = makaleNormalize(works[0]);

    // 3. Gemini ile orta detaylı analiz
    const prompt = `Sen uluslararası ilişkiler ve strateji alanında akademik literatürü yorumlayan bir analistsin.
Aşağıdaki makaleyi ve ait olduğu kategoriyi değerlendir. Makalenin konusu, yöntemi/bulguları, literatürdeki yeri ve okuyucuya sağladığı katkıyı orta detayda, anlaşılır bir Türkçe ile 3-4 paragraf hâlinde anlat. Markdown kullanma, düz paragraflar yaz.

KATEGORİ: ${kategori}
MAKALE:
Başlık: ${secilen.title}
Yazarlar: ${secilen.authors.join(', ')}
Dergi: ${secilen.journal || '-'}
Tarih: ${secilen.publicationDate || '-'}
Atıf sayısı: ${secilen.citationCount}
Özet: ${secilen.abstract || '(özet yok)'}

Çıktıyı SADECE geçerli bir JSON olarak ver:
{"analiz":"..."}`;

    const sonuc = await geminiCagir({
      apiKey,
      prompt,
      json: true,
      temperature: 0.4,
      maxOutputTokens: 1400,
      butceMs: 35000,
    });

    let analiz = '';
    if (sonuc.ok) {
      try {
        const p = JSON.parse(sonuc.metin);
        analiz = p?.analiz || sonuc.metin;
      } catch {
        analiz = sonuc.metin;
      }
    } else {
      analiz = 'Analiz üretilemedi: ' + (sonuc.hata || 'bilinmeyen hata');
    }

    return NextResponse.json({ makale: secilen, analiz, model: sonuc.model });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Sunucu hatası' }, { status: 500 });
  }
}
