import { NextResponse } from 'next/server';
import { geminiCagir } from '../../../lib/gemini';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const S2_BASE = 'https://api.semanticscholar.org/graph/v1/paper/search';

function s2Basliklari() {
  const anahtar = (process.env.SEMANTIC_SCHOLAR_API_KEY || '').trim();
  const h = { Accept: 'application/json' };
  if (anahtar) h['x-api-key'] = anahtar;
  return h;
}

async function s2Ara(sorgu, limit = 8, deneme = 0) {
  const url = `${S2_BASE}?query=${encodeURIComponent(sorgu)}&limit=${limit}&fields=paperId,title,abstract,url,authors,year,citationCount,openAccessPdf,externalIds`;
  try {
    const res = await fetch(url, { headers: s2Basliklari(), signal: AbortSignal.timeout(15000) });
    if (res.status === 429 && deneme < 5) {
      await new Promise((r) => setTimeout(r, 1500 * (deneme + 1)));
      return s2Ara(sorgu, limit, deneme + 1);
    }
    if (res.status >= 500 && deneme < 3) {
      await new Promise((r) => setTimeout(r, 1000 * (deneme + 1)));
      return s2Ara(sorgu, limit, deneme + 1);
    }
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.data) ? data.data : [];
  } catch {
    if (deneme < 3) {
      await new Promise((r) => setTimeout(r, 1000 * (deneme + 1)));
      return s2Ara(sorgu, limit, deneme + 1);
    }
    return [];
  }
}

function makaleNormalize(m) {
  return {
    paperId: m.paperId,
    title: m.title || '',
    abstract: (m.abstract || '').slice(0, 600),
    url: m.url || (m.paperId ? `https://www.semanticscholar.org/paper/${m.paperId}` : ''),
    authors: Array.isArray(m.authors) ? m.authors.map((a) => a.name).filter(Boolean).slice(0, 4) : [],
    year: m.year || null,
    citationCount: m.citationCount || 0,
    openAccessPdf: m.openAccessPdf?.url || null,
  };
}

function haberMetni(haber) {
  return [
    haber?.baslik || '',
    haber?.net_bilgi || '',
    haber?.arka_plan || '',
    haber?.karsit_tezler?.kor_nokta || '',
    (haber?.kilit_aktorler || []).join(', '),
  ].filter(Boolean).join('\n');
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const haber = body?.haber || {};
    const islem = body?.islem || 'tara';

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return NextResponse.json({ error: 'GEMINI_API_KEY eksik' }, { status: 500 });
    }

    // Tek bir makalenin derinlemesine incelemesi
    if (islem === 'analiz' && body?.makale) {
      const m = body.makale;
      const prompt = `Sen strateji ve uluslararası ilişkiler alanında akademik literatürü yorumlayan bir analistsin.
Aşağıdaki haber ve akademik makaleyi birlikte değerlendir. Makalenin haberle ilgisi, literatürdeki yeri, bulgularının habere nasıl ışık tuttuğu ve eksik kalan noktaları Türkçe olarak 3-4 paragraf hâlinde anlat. Markdown kullanma, düz paragraflar yaz.

HABER:
Başlık: ${haber.baslik || ''}
Özet: ${haber.net_bilgi || ''}
Arka plan: ${haber.arka_plan || ''}

MAKALE:
Başlık: ${m.title || ''}
Yazarlar: ${(m.authors || []).join(', ')}
Yıl: ${m.year || '-'}
Atıf sayısı: ${m.citationCount || 0}
Özet: ${m.abstract || '(özet yok)'}

Çıktıyı SADECE geçerli bir JSON olarak ver:
{"analiz":"..."}`;

      const sonuc = await geminiCagir({ apiKey, prompt, json: true, temperature: 0.4, maxOutputTokens: 1200, butceMs: 30000 });
      if (!sonuc.ok) {
        return NextResponse.json({ error: sonuc.hata }, { status: sonuc.status });
      }
      let parsed;
      try {
        parsed = JSON.parse(sonuc.metin);
      } catch {
        parsed = { analiz: sonuc.metin };
      }
      return NextResponse.json({ analiz: parsed?.analiz || sonuc.metin, model: sonuc.model });
    }

    // 1. Gemini ile İngilizce akademik arama sorguları üret
    const sorguPrompt = `Sen akademik literatür arama uzmanısın. Aşağıdaki Türkçe strateji haberini oku ve Semantic Scholar'da aranacak 3 İngilizce akademik arama sorgusu üret. Sorgular 3-6 kelimelik, öz ve alana uygun olsun. Çıktıyı SADECE JSON olarak ver.

HABER:
${haberMetni(haber)}

Çıktı: {"sorgular":["...","...","..."]}`;

    const sorguSonuc = await geminiCagir({ apiKey, prompt: sorguPrompt, json: true, temperature: 0.3, maxOutputTokens: 200, butceMs: 20000 });
    let sorgular = [];
    if (sorguSonuc.ok) {
      try {
        const p = JSON.parse(sorguSonuc.metin);
        if (Array.isArray(p?.sorgular)) sorgular = p.sorgular.filter(Boolean).slice(0, 3);
      } catch {}
    }
    if (sorgular.length === 0) {
      // Yedek: başlıktan anahtar kelimeler + genel terim
      sorgular = [haber?.baslik || 'geopolitics international relations'].slice(0, 1);
    }

    // 2. Semantic Scholar'da ara
    const tumSonuclar = [];
    for (const s of sorgular) {
      const sonuclar = await s2Ara(s, 6);
      tumSonuclar.push(...sonuclar);
      // Rate limit için bekleme
      await new Promise((r) => setTimeout(r, 600));
    }

    // Tekilleştir
    // Önce özetli makaleleri tercih et; bulunamazsa özetsizleri de kullan.
    const gorulen = new Set();
    const benzersiz = [];
    const havuz = tumSonuclar.filter((m) => m?.paperId && m?.title);
    const ozetli = havuz.filter((m) => m?.abstract);
    const secilecekHavuz = ozetli.length > 0 ? ozetli : havuz;
    for (const m of secilecekHavuz) {
      if (!m?.paperId || gorulen.has(m.paperId)) continue;
      gorulen.add(m.paperId);
      benzersiz.push(makaleNormalize(m));
    }

    if (benzersiz.length === 0) {
      return NextResponse.json({ makaleler: [], yorum: 'Bu konuyla ilgili akademik makale bulunamadı.' });
    }

    // 3. Gemini ile en ilgili 4-6 makaleyi seç ve yorumla
    const listeMetni = benzersiz
      .slice(0, 18)
      .map((m, i) => `[${i + 1}] paperId=${m.paperId}
Başlık: ${m.title}
Yıl: ${m.year || '-'} | Atıf: ${m.citationCount}
Özet: ${m.abstract}`)
      .join('\n\n');

    const secimPrompt = `Sen strateji ve uluslararası ilişkiler alanında akademik literatürü tarayan bir uzmanısın.
Aşağıdaki haber için en ilgili 4-6 akademik makaleyi seç ve her biri için habere katkısını 1-2 cümleyle açıkla. Ayrıca literatürün habere genel bakışını 2-3 cümleyle özetle. Çıktıyı SADECE JSON olarak ver.

HABER:
${haberMetni(haber)}

MAKALE LİSTESİ:
${listeMetni}

Çıktı:
{"yorum":"...","secilen":[{"paperId":"...","ilgi":"..."}]}`;

    const secimSonuc = await geminiCagir({ apiKey, prompt: secimPrompt, json: true, temperature: 0.35, maxOutputTokens: 1200, butceMs: 30000 });

    let yorum = '';
    let secilenMap = new Map();
    if (secimSonuc.ok) {
      try {
        const p = JSON.parse(secimSonuc.metin);
        yorum = p?.yorum || '';
        if (Array.isArray(p?.secilen)) {
          p.secilen.forEach((s) => {
            if (s?.paperId) secilenMap.set(s.paperId, s.ilgi || '');
          });
        }
      } catch {}
    }

    // Seçilenleri öne al; seçilmemişse ilk 5'i kullan
    let secilenler = [];
    if (secilenMap.size > 0) {
      secilenler = benzersiz.filter((m) => secilenMap.has(m.paperId));
    }
    if (secilenler.length === 0) {
      secilenler = benzersiz.slice(0, 5);
    }

    const makaleler = secilenler.map((m) => ({
      ...m,
      ilgi: secilenMap.get(m.paperId) || '',
    }));

    return NextResponse.json({ makaleler, yorum, model: secimSonuc.model || sorguSonuc.model });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Sunucu hatası' }, { status: 500 });
  }
}
