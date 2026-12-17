import { NextResponse } from 'next/server';
import { geminiCagir } from '../../../lib/gemini';
import { getServiceSupabase } from '../../../lib/supabase';
import { hizSiniriAsildiMi, sinirMesaji } from '../../../lib/hizSiniri';
import { oturumKullanicisi } from '../../../lib/yetki';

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
    const res = await fetch(url, { headers: s2Basliklari(), signal: AbortSignal.timeout(20000) });
    if (res.status === 429 && deneme < 2) {
      await new Promise((r) => setTimeout(r, 1500 * (deneme + 1)));
      return s2Ara(sorgu, limit, deneme + 1);
    }
    if (res.status >= 500 && deneme < 2) {
      await new Promise((r) => setTimeout(r, 1000 * (deneme + 1)));
      return s2Ara(sorgu, limit, deneme + 1);
    }
    if (!res.ok) return { data: [], hata: `Semantic Scholar HTTP ${res.status}` };
    const data = await res.json();
    return { data: (Array.isArray(data?.data) ? data.data : []).map((item) => ({ ...item, sourceProvider: 'Semantic Scholar' })), hata: null };
  } catch (error) {
    if (deneme < 2) {
      await new Promise((r) => setTimeout(r, 1000 * (deneme + 1)));
      return s2Ara(sorgu, limit, deneme + 1);
    }
    return { data: [], hata: error?.name === 'TimeoutError' ? 'Semantic Scholar zaman aşımına uğradı.' : 'Semantic Scholar bağlantısı kurulamadı.' };
  }
}

async function crossrefAra(sorgu, limit = 8) {
  const url = `https://api.crossref.org/works?query.bibliographic=${encodeURIComponent(sorgu)}&rows=${limit}&select=DOI,title,abstract,author,published,created,URL,is-referenced-by-count,link`;
  try {
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Perspektif365/1.0 (mailto:iletisim@perspektif365.com)',
      },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return { data: [], hata: `Crossref HTTP ${res.status}` };
    const json = await res.json();
    const items = Array.isArray(json?.message?.items) ? json.message.items : [];
    const data = items.filter((item) => item?.DOI && item?.title?.[0]).map((item) => {
      const tarih = item.published?.['date-parts']?.[0]?.[0] || item.created?.['date-parts']?.[0]?.[0] || null;
      const abstract = String(item.abstract || '').replace(/<[^>]*>/g, ' ').replace(/\\s+/g, ' ').trim();
      return {
        paperId: 'crossref:' + item.DOI,
        title: item.title[0],
        abstract,
        url: item.URL || 'https://doi.org/' + item.DOI,
        authors: (item.author || []).map((author) => ({
          name: [author.given, author.family].filter(Boolean).join(' '),
        })).filter((author) => author.name),
        year: tarih,
        citationCount: item['is-referenced-by-count'] || 0,
        openAccessPdf: null,
        sourceProvider: 'Crossref',
      };
    });
    return { data, hata: null };
  } catch {
    return { data: [], hata: 'Crossref akademik arama servisine erişilemedi.' };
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
    sourceProvider: m.sourceProvider || 'Semantic Scholar',
  };
}

// Prompt'a giren istemci metni kısaltılır: çok uzun gövde maliyeti şişirir.
function metin(deger, uzunluk) {
  return String(deger ?? '').slice(0, uzunluk);
}

function haberMetni(haber) {
  return [
    metin(haber?.baslik, 300),
    metin(haber?.net_bilgi, 1500),
    metin(haber?.arka_plan, 3000),
    metin(haber?.karsit_tezler?.kor_nokta, 600),
    (Array.isArray(haber?.kilit_aktorler) ? haber.kilit_aktorler : [])
      .slice(0, 12)
      .map((a) => metin(a, 80))
      .join(', '),
  ].filter(Boolean).join('\n');
}

export async function POST(request) {
  const kullanici = await oturumKullanicisi(request);
  if (!kullanici) {
    return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
  }

  // Her istekte yapay zekâ ve dış servis çağrısı var: kullanıcı başına 10 dakikada 25 istek.
  const sinir = await hizSiniriAsildiMi(`makaleler:${kullanici.id}`, {
    sinir: 25,
    pencereMs: 10 * 60 * 1000,
  });
  if (sinir.asildi) {
    return NextResponse.json({ error: sinirMesaji(sinir.kalanSaniye) }, { status: 429 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const haber = body?.haber || {};
    const islem = body?.islem || 'tara';
    const supabase = getServiceSupabase();

    // Daha önce üretilmiş tarama ve analizleri topluca döndür:
    // aynı haber için tekrar arama ve analiz gerekmez.
    if (islem === 'kayitli') {
      const haberId = String(haber?.id || '');
      if (!haberId) return NextResponse.json({ analizler: {}, makaleler: [], yorum: '' });
      const { data } = await supabase
        .from('makale_analizleri')
        .select('paper_id, analiz')
        .eq('haber_id', haberId);
      const analizler = {};
      (data || []).forEach((satir) => {
        if (satir.paper_id) analizler[satir.paper_id] = satir.analiz;
      });
      const { data: tarama } = await supabase
        .from('haber_makaleleri')
        .select('makaleler, yorum')
        .eq('haber_id', haberId)
        .maybeSingle();
      return NextResponse.json({
        analizler,
        makaleler: Array.isArray(tarama?.makaleler) ? tarama.makaleler : [],
        yorum: tarama?.yorum || '',
      });
    }

    // Aynı haber daha önce tarandıysa kayıtlı sonucu döndür.
    // Böylece haber kapatılıp açılınca tarama kaybolmaz.
    if (islem === 'tara') {
      const haberId = String(haber?.id || '');
      if (haberId) {
        const [{ data: tarama }, { data: analizSatirlari }] = await Promise.all([
          supabase.from('haber_makaleleri').select('makaleler, yorum').eq('haber_id', haberId).maybeSingle(),
          supabase.from('makale_analizleri').select('paper_id, analiz').eq('haber_id', haberId),
        ]);
        if (tarama && Array.isArray(tarama.makaleler) && tarama.makaleler.length > 0) {
          const analizler = {};
          (analizSatirlari || []).forEach((satir) => {
            if (satir.paper_id) analizler[satir.paper_id] = satir.analiz;
          });
          return NextResponse.json({
            makaleler: tarama.makaleler,
            yorum: tarama.yorum || '',
            analizler,
            kayitli: true,
          });
        }
      }
    }

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();

    // Tek bir makalenin derinlemesine incelemesi
    if (islem === 'analiz' && body?.makale) {
      if (!apiKey) return NextResponse.json({ error: 'Akademik analiz servisi şu anda yapılandırılamıyor.' }, { status: 503 });
      const m = body.makale;
      const haberId = String(haber?.id || '');
      const paperId = String(m.paperId || '');

      if (haberId && paperId) {
        const { data: kayitli } = await supabase
          .from('makale_analizleri')
          .select('analiz')
          .eq('haber_id', haberId)
          .eq('paper_id', paperId)
          .maybeSingle();
        if (kayitli?.analiz) {
          return NextResponse.json({ analiz: kayitli.analiz, kayitli: true });
        }
      }

      const prompt = `Sen strateji ve uluslararası ilişkiler alanında akademik literatürü yorumlayan bir analistsin.
Aşağıdaki haber ve akademik makaleyi birlikte değerlendir. Makalenin haberle ilgisi, literatürdeki yeri, bulgularının habere nasıl ışık tuttuğu ve eksik kalan noktaları Türkçe olarak 3-4 paragraf hâlinde anlat. Markdown kullanma, düz paragraflar yaz.

HABER:
Başlık: ${metin(haber.baslik, 300)}
Özet: ${metin(haber.net_bilgi, 1500)}
Arka plan: ${metin(haber.arka_plan, 3000)}

MAKALE:
Başlık: ${metin(m.title, 300)}
Yazarlar: ${(Array.isArray(m.authors) ? m.authors : []).slice(0, 6).map((a) => metin(a, 80)).join(', ')}
Yıl: ${metin(m.year, 10) || '-'}
Atıf sayısı: ${Number(m.citationCount) || 0}
Özet: ${metin(m.abstract, 4000) || '(özet yok)'}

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
      const analiz = parsed?.analiz || sonuc.metin;

      if (haberId && paperId && analiz) {
        await supabase.from('makale_analizleri').upsert(
          {
            haber_id: haberId,
            paper_id: paperId,
            analiz,
            model: sonuc.model || null,
          },
          { onConflict: 'haber_id,paper_id' }
        );
      }

      return NextResponse.json({ analiz, model: sonuc.model });
    }

    // 1. Gemini ile İngilizce akademik arama sorguları üret
    const sorguPrompt = `Sen akademik literatür arama uzmanısın. Aşağıdaki Türkçe strateji haberini oku ve Semantic Scholar'da aranacak 3 İngilizce akademik arama sorgusu üret. Sorgular 3-6 kelimelik, öz ve alana uygun olsun. Çıktıyı SADECE JSON olarak ver.

HABER:
${haberMetni(haber)}

Çıktı: {"sorgular":["...","...","..."]}`;

    const sorguSonuc = apiKey
      ? await geminiCagir({ apiKey, prompt: sorguPrompt, json: true, temperature: 0.3, maxOutputTokens: 200, butceMs: 20000 })
      : { ok: false };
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
    const s2Hatalari = [];
    for (const s of sorgular) {
      const sonuc = await s2Ara(s, 6);
      tumSonuclar.push(...(sonuc.data || []));
      if (sonuc.hata) {
        s2Hatalari.push(sonuc.hata);
        if (sonuc.hata.includes('429')) break;
      }
      // Semantic Scholar'ın ücretsiz anahtarsız kotasını zorlamamak için kısa bekleme.
      await new Promise((r) => setTimeout(r, 350));
    }

    // Semantic Scholar anahtarı yoksa veya servis 429 döndürürse Crossref
    // üzerinden DOI ve bibliyografik metadata ile yedek arama yap.
    let yedekKullanildi = false;
    if (tumSonuclar.length < 4) {
      const yedekSonuclar = await Promise.all(sorgular.slice(0, 2).map((s) => crossrefAra(s, 8)));
      yedekSonuclar.forEach((sonuc) => tumSonuclar.push(...(sonuc.data || [])));
      yedekKullanildi = yedekSonuclar.some((sonuc) => (sonuc.data || []).length > 0);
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
      if (s2Hatalari.length > 0) {
        return NextResponse.json({
          error: s2Hatalari[0] || 'Semantic Scholar servisine erişilemedi.',
          servis: 'semantic-scholar',
        }, { status: 502 });
      }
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

    const secimSonuc = apiKey
      ? await geminiCagir({ apiKey, prompt: secimPrompt, json: true, temperature: 0.35, maxOutputTokens: 1200, butceMs: 30000 })
      : { ok: false };

    let yorum = yedekKullanildi
      ? 'Semantic Scholar sonuçları sınırlı kaldığı için ek bibliyografik kayıtlar Crossref üzerinden tamamlandı. Kaynak sağlayıcı her makalenin yanında belirtilir.'
      : '';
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

    // Tarama sonucunu kaydet: aynı haber tekrar açılınca API'ye gidilmez.
    const haberId = String(haber?.id || '');
    if (haberId && makaleler.length > 0) {
      try {
        await supabase.from('haber_makaleleri').upsert(
          {
            haber_id: haberId,
            makaleler,
            yorum: yorum || null,
            model: secimSonuc.model || sorguSonuc.model || null,
          },
          { onConflict: 'haber_id' }
        );
      } catch {
        // Kayıt başarısız olsa da sonuç istemciye döner.
      }
    }

    const saglayicilar = [...new Set(makaleler.map((m) => m.sourceProvider).filter(Boolean))];
    return NextResponse.json({
      makaleler,
      yorum,
      model: secimSonuc.model || sorguSonuc.model,
      kaynakSaglayici: saglayicilar.join(' + ') || 'Semantic Scholar',
      yedekKullanildi,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Sunucu hatası' }, { status: 500 });
  }
}
