import { createClient } from '@supabase/supabase-js';
import { ULKE_ADLARI } from '../lib/ulkeVerisi';

// Kanonik adres www'lu: www'suz adres 308 ile buraya yönleniyor.
// Site haritasındaki her URL doğrudan 200 dönmeli.
const SITE = 'https://www.perspektif365.com';

// PostgREST tek istekte sınırlı satır döndürür; sayfa sayfa okuyoruz.
const SAYFA_BOYUTU = 500;
const EN_FAZLA_SATIR = 20000;

// Sitemap saatte bir yenilenir; içerik eklenince Google kısa sürede görür.
export const revalidate = 3600;

function istemci() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const key = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  if (!/^https?:\/\//i.test(url) || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function tarih(deger) {
  if (!deger) return undefined;
  const d = new Date(deger);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

/**
 * Tablonun tamamını sayfa sayfa okur.
 * Sorgu hatası fırlatır; çağıran taraf hatayı yakalar ve site haritasını
 * yalnız statik sayfalarla üretir.
 */
async function tumSatirlar(sb, tablo, kolonlar) {
  const hepsi = [];
  for (let bas = 0; bas < EN_FAZLA_SATIR; bas += SAYFA_BOYUTU) {
    const { data, error } = await sb
      .from(tablo)
      .select(kolonlar)
      .order('created_at', { ascending: false })
      .range(bas, bas + SAYFA_BOYUTU - 1);

    if (error) throw new Error(`${tablo}: ${error.message}`);
    if (!Array.isArray(data) || data.length === 0) break;
    hepsi.push(...data);
    if (data.length < SAYFA_BOYUTU) break;
  }
  return hepsi;
}

export default async function sitemap() {
  const kayitlar = [
    {
      url: `${SITE}/`,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${SITE}/kavramlar`,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${SITE}/takvim`,
      changeFrequency: 'weekly',
      priority: 0.5,
    },
    {
      url: `${SITE}/ulke`,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${SITE}/gizlilik`,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${SITE}/kullanim-kosullari`,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ];
  for (const ad of ULKE_ADLARI) {
    kayitlar.push({
      url: `${SITE}/ulke/${encodeURIComponent(ad)}`,
      changeFrequency: 'monthly',
      priority: 0.4,
    });
  }

  const sb = istemci();
  if (!sb) {
    console.error('[sitemap] Supabase yapılandırması eksik; yalnız statik sayfalar yazıldı.');
    return kayitlar;
  }

  // Haberler: anon anahtarın gördüğü her satır herkese açık ve yayında.
  // Silinmiş kayıt zaten tabloda yok; erişimi kapalı içerik listeye girmez.
  try {
    const haberler = await tumSatirlar(sb, 'haberler', 'id, created_at');
    for (const haber of haberler) {
      if (!haber?.id) continue;
      kayitlar.push({
        url: `${SITE}/haber/${haber.id}`,
        lastModified: tarih(haber.created_at),
        changeFrequency: 'weekly',
        priority: 0.8,
      });
    }
  } catch (err) {
    console.error('[sitemap] Haberler okunamadı:', err?.message || err);
  }

  // Haftalık analizler (Pazar dosyaları).
  try {
    const dosyalar = await tumSatirlar(sb, 'haftalik_analiz', 'id, created_at');
    for (const dosya of dosyalar) {
      if (!dosya?.id) continue;
      kayitlar.push({
        url: `${SITE}/pazar/${dosya.id}`,
        lastModified: tarih(dosya.created_at),
        changeFrequency: 'monthly',
        priority: 0.7,
      });
    }
  } catch (err) {
    console.error('[sitemap] Haftalık analizler okunamadı:', err?.message || err);
  }

  // Aynı URL iki kez yazılmasın.
  const gorulen = new Set();
  return kayitlar.filter((kayit) => {
    if (gorulen.has(kayit.url)) return false;
    gorulen.add(kayit.url);
    return true;
  });
}
