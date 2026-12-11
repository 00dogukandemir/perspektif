import { NextResponse } from 'next/server';
import { geminiCagir } from '../../../lib/gemini';
import { KATEGORILER } from '../../../lib/konular';
import { hizSiniriAsildiMi, sinirMesaji } from '../../../lib/hizSiniri';
import { oturumKullanicisi } from '../../../lib/yetki';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const OPENALEX_BASE = 'https://api.openalex.org';

const OPENALEX_API_KEY = (process.env.OPENALEX_API_KEY || '').trim();
const OPENALEX_MAILTO = (process.env.OPENALEX_MAILTO || '').trim();

const KATEGORI_HARITASI = {
  'Dış Politika': { arama: 'international relations foreign policy', konu: 'International Relations and Foreign Policy' },
  'Güvenlik & Savunma': { arama: 'security defense military strategy', konu: 'Security Studies' },
  'Ekonomi & Finans': { arama: 'economics international trade finance', konu: 'Economics' },
  'Enerji & Koridorlar': { arama: 'energy policy corridors', konu: 'Energy Policy' },
  'Avrupa Birliği': { arama: 'European Union politics governance', konu: 'European Union' },
  'Ortadoğu & Avrasya': { arama: 'Middle East Eurasia politics', konu: 'Middle East' },
  'Uluslararası Hukuk': { arama: 'international law human rights', konu: 'International Law' },
  'Teknoloji & Yapay Zeka': { arama: 'artificial intelligence technology policy', konu: 'Artificial Intelligence' },
  'Çevre & İklim': { arama: 'climate change environment policy', konu: 'Climate Change' },
  'Sağlık & Pandemi': { arama: 'public health pandemic', konu: 'Public Health' },
};

const SECILECEK_ALANLAR =
  'id,display_name,publication_date,cited_by_count,doi,primary_location,authorships,abstract_inverted_index,open_access';

const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

function tarihAraligi(gun) {
  const bugun = new Date();
  const once = new Date(bugun.getTime() - gun * 24 * 60 * 60 * 1000);
  return {
    from: once.toISOString().slice(0, 10),
    to: bugun.toISOString().slice(0, 10),
  };
}

// OpenAlex isteği: anahtar + mailto ile nazik havuz, 429/5xx için yeniden deneme.
async function openAlexGet(yol, params, baslangic) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') p.set(k, String(v));
  }
  if (OPENALEX_API_KEY) p.set('api_key', OPENALEX_API_KEY);
  if (OPENALEX_MAILTO) p.set('mailto', OPENALEX_MAILTO);

  const url = `${OPENALEX_BASE}${yol}?${p.toString()}`;

  for (let deneme = 0; deneme < 3; deneme += 1) {
    if (Date.now() - baslangic > 32000) {
      return { veri: null, hata: 'zaman' };
    }
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(12000),
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        return { veri: await res.json(), hata: null };
      }
      if (res.status === 429 || res.status >= 500) {
        await bekle(600 * (deneme + 1));
        continue;
      }
      return { veri: null, hata: `http-${res.status}` };
    } catch {
      await bekle(500 * (deneme + 1));
    }
  }
  return { veri: null, hata: 'zaman' };
}

async function openAlexKonuBul(aramaTermi, baslangic) {
  const { veri } = await openAlexGet('/topics', { search: aramaTermi, per_page: 3 }, baslangic);
  const ilk = Array.isArray(veri?.results) ? veri.results[0] : null;
  return ilk?.id || null;
}

async function worksGet(params, baslangic) {
  const { veri, hata } = await openAlexGet('/works', { ...params, select: SECILECEK_ALANLAR }, baslangic);
  const sonuc = Array.isArray(veri?.results) ? veri.results : [];
  return { works: sonuc, hata };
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
  return words.filter(Boolean).join(' ').slice(0, 1600);
}

function makaleNormalize(work) {
  const authors = Array.isArray(work?.authorships)
    ? work.authorships.map((a) => a?.author?.display_name).filter(Boolean).slice(0, 6)
    : [];
  const pdfUrl = work?.open_access?.oa_url || work?.primary_location?.pdf_url || null;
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

// Kademeli filtre: katıdan gevşeğe. İlk sonuç veren katman kullanılır.
async function makaleAra(kategori, eslesme, baslangic) {
  const topicId = await openAlexKonuBul(eslesme.konu, baslangic);
  // Her istekte farklı bir sayfadan başla: aynı kategori hep aynı listeyi vermesin.
  const rastgeleSayfa = 1 + Math.floor(Math.random() * 3);

  const denemeler = [];
  for (const gun of [30, 120]) {
    const { from, to } = tarihAraligi(gun);
    const pencere = gun === 30 ? 'Son 30 gün' : 'Son 120 gün';
    if (topicId) {
      denemeler.push(
        {
          params: {
            search: eslesme.arama,
            filter: `topics.id:${topicId},from_publication_date:${from},to_publication_date:${to},type:article,has_abstract:true,primary_location.source.type:journal,has_doi:true,language:en`,
            sort: 'cited_by_count:desc',
            per_page: 12,
            page: rastgeleSayfa,
          },
          pencere,
        },
        {
          params: {
            search: eslesme.arama,
            filter: `topics.id:${topicId},from_publication_date:${from},to_publication_date:${to},has_abstract:true,language:en`,
            sort: 'cited_by_count:desc',
            per_page: 12,
            page: rastgeleSayfa,
          },
          pencere,
        },
        {
          params: {
            filter: `topics.id:${topicId},from_publication_date:${from},to_publication_date:${to}`,
            sort: 'cited_by_count:desc',
            per_page: 12,
          },
          pencere,
        }
      );
    }
    denemeler.push(
      {
        params: {
          search: eslesme.arama,
          filter: `from_publication_date:${from},to_publication_date:${to},type:article,has_abstract:true,has_doi:true,language:en`,
          sort: 'cited_by_count:desc',
          per_page: 12,
          page: rastgeleSayfa,
        },
        pencere,
      },
      {
        params: {
          search: eslesme.arama,
          filter: `from_publication_date:${from},to_publication_date:${to},language:en`,
          sort: 'cited_by_count:desc',
          per_page: 12,
        },
        pencere,
      },
      {
        params: {
          search: eslesme.arama,
          filter: 'language:en',
          sort: 'publication_date:desc',
          per_page: 12,
        },
        pencere: gun === 30 ? 'En güncel sonuçlar' : 'Son 120 gün',
      }
    );
  }

  let servisHatasi = null;
  for (const deneme of denemeler) {
    const { works, hata } = await worksGet(deneme.params, baslangic);
    if (hata && hata !== 'http-400' && hata !== 'http-403' && hata !== 'http-404') {
      servisHatasi = servisHatasi || hata;
    }
    const uygun = works.filter((w) => w?.display_name);
    if (uygun.length > 0) {
      return { works: uygun, pencere: deneme.pencere, servisHatasi: null };
    }
    if (Date.now() - baslangic > 38000) break;
  }

  return { works: [], pencere: null, servisHatasi };
}

export async function POST(request) {
  const baslangic = Date.now();
  const kullanici = await oturumKullanicisi(request);
  if (!kullanici) {
    return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
  }

  // OpenAlex ve Gemini çağrısı yapar: kullanıcı başına 10 dakikada 12 istek.
  const sinir = await hizSiniriAsildiMi(`gunluk-okuma:${kullanici.id}`, {
    sinir: 12,
    pencereMs: 10 * 60 * 1000,
  });
  if (sinir.asildi) {
    return NextResponse.json({ error: sinirMesaji(sinir.kalanSaniye) }, { status: 429 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const kategori = String(body?.kategori || '').trim().slice(0, 80) || 'Dış Politika';
    function anaKategoriAdiBul(ad) {
      for (const k of KATEGORILER) {
        if (k.ad === ad) return k.ad;
        if ((k.altKonular || []).some((a) => a.ad === ad)) return k.ad;
      }
      return ad;
    }
    const anaKategoriAdi = anaKategoriAdiBul(kategori);
    const eslesme = KATEGORI_HARITASI[anaKategoriAdi] || { arama: kategori, konu: kategori };
    // İstemci daha önce gösterilen makaleleri yollar: aynı makale tekrar gelmesin.
    const haric = new Set(
      (Array.isArray(body?.haric) ? body.haric : [])
        .map((v) => String(v || ''))
        .filter(Boolean)
        .slice(-40)
    );

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();



    const { works, pencere, servisHatasi } = await makaleAra(kategori, eslesme, baslangic);

    if (works.length === 0) {
      if (servisHatasi) {
        return NextResponse.json(
          {
            error:
              'Akademik makale servisine (OpenAlex) ulaşılamadı. Lütfen biraz sonra tekrar deneyin.',
          },
          { status: 502 }
        );
      }
      return NextResponse.json({
        makale: null,
        analiz: 'Bu kategori için uygun makale bulunamadı. Lütfen başka bir kategori deneyin.',
      });
    }

    // Konuyla ilgili havuz: en çok atıf alan ilk 10 makale.
    const sirali = works
      .slice()
      .sort((a, b) => {
        const atif = (b?.cited_by_count || 0) - (a?.cited_by_count || 0);
        if (atif !== 0) return atif;
        return (b?.publication_date || '').localeCompare(a?.publication_date || '');
      });

    const havuz = sirali.slice(0, 10).filter((w) => w?.id && !haric.has(String(w.id)));
    // Havuz tükendiyse baştan başla: yine de sonuç dön.
    const secenekler = havuz.length > 0 ? havuz : sirali.slice(0, 10);
    const secilenWork = secenekler[Math.floor(Math.random() * secenekler.length)];

    const secilen = makaleNormalize(secilenWork);

    if (!apiKey) {
      return NextResponse.json({
        makale: secilen,
        kesif: '',
        analiz: 'Türkçe analiz için sunucuda GEMINI_API_KEY tanımlı olmalı.',
        pencere,
        model: null,
      });
    }

    const prompt = `Sen uluslararası ilişkiler ve strateji alanında akademik literatürü yorumlayan bir analistsin.
Aşağıdaki İngilizce makaleyi Türk okuyucu için hazırla.

1) "baslik_tr": Makalenin başlığını Türkçeye çevir. Akademik ama anlaşılır olsun; tırnak ve markdown kullanma.
2) "kesif": Okuyucunun ilgisini çekecek 2-3 cümlelik bir kesit yaz. Makalenin neyi sorduğunu ve neden önemli olduğunu söyle. Son cümle mutlaka bir soru olsun ve soru işaretiyle bitsin. Türkçe yaz, İngilizce cümle kullanma.
3) "analiz": Makalenin konusu, yöntemi/bulguları, literatürdeki yeri ve okuyucuya sağladığı katkıyı orta detayda, anlaşılır bir Türkçe ile 3-4 paragraf hâlinde anlat. Paragrafları \\n\\n ile ayır. Markdown kullanma.

KATEGORİ: ${kategori}
MAKALE:
Başlık: ${secilen.title}
Yazarlar: ${secilen.authors.join(', ')}
Dergi: ${secilen.journal || '-'}
Tarih: ${secilen.publicationDate || '-'}
Atıf sayısı: ${secilen.citationCount}
Özet: ${secilen.abstract || '(özet yok)'}

Çıktıyı SADECE geçerli bir JSON olarak ver:
{"baslik_tr":"...","kesif":"...","analiz":"..."}`;

    const sonuc = await geminiCagir({
      apiKey,
      prompt,
      json: true,
      temperature: 0.4,
      maxOutputTokens: 1400,
      butceMs: 30000,
    });

    let analiz = '';
    let kesif = '';
    let baslikTr = '';
    if (sonuc.ok) {
      try {
        const p = JSON.parse(sonuc.metin);
        analiz = p?.analiz || sonuc.metin;
        kesif = String(p?.kesif || '').trim();
        baslikTr = String(p?.baslik_tr || '').trim();
      } catch {
        analiz = sonuc.metin;
      }
    } else {
      // Yapay zekâ düşerse özgün dildeki özeti gösterme: Türkçe not ver.
      analiz = 'Türkçe analiz şu an üretilemedi. (' + (sonuc.hata || 'bilinmeyen hata') + ')';
    }

    return NextResponse.json({
      makale: { ...secilen, baslikTr: baslikTr || null },
      kesif,
      analiz,
      pencere,
      model: sonuc.model,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Sunucu hatası' }, { status: 500 });
  }
}
