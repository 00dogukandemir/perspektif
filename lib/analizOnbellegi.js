// Yapay zekâ analizlerinin Supabase önbelleği.
// Aynı girdi için Gemini kotası tekrar harcanmaz; sonuç veritabanından döner.
// Tablo yoksa veya okuma/yazma başarısızsa akış sessizce devam eder.
import crypto from 'crypto';
import { getServiceSupabase } from './supabase';

const VARSAYILAN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function onbellekAnahtari(tur, icerik) {
  const metin = `${tur}:${typeof icerik === 'string' ? icerik : JSON.stringify(icerik)}`;
  return crypto.createHash('sha256').update(metin).digest('hex');
}

/**
 * Önbellekteki analizi okur. Kayıt yoksa veya süresi dolmuşsa null döner.
 * @param {string} tur analiz türü, örn. "politika-analizi"
 * @param {string|object} icerik analizi belirleyen girdi
 * @param {{ttlMs?: number}} [secenekler]
 */
export async function onbellektenOku(tur, icerik, { ttlMs = VARSAYILAN_TTL_MS, kullaniciId = null } = {}) {
  try {
    const supabase = getServiceSupabase();
    const anahtar = onbellekAnahtari(tur, icerik);
    let sorgu = supabase
      .from('analiz_onbellek')
      .select('deger, created_at')
      .eq('anahtar', anahtar);
    // Kullanıcıya özel önbellek kayıtları yalnızca aynı kullanıcı tarafından okunur.
    if (kullaniciId) {
      sorgu = sorgu.eq('kullanici_id', kullaniciId);
    } else {
      sorgu = sorgu.is('kullanici_id', null);
    }
    const { data, error } = await sorgu.maybeSingle();

    if (error || !data) return null;
    const yas = Date.now() - new Date(data.created_at).getTime();
    if (!Number.isFinite(yas) || yas > ttlMs) return null;
    return data.deger || null;
  } catch {
    return null;
  }
}

/**
 * Analiz sonucunu önbelleğe yazar. Hata olsa bile istek bozulmaz.
 */
export async function onbellegeYaz(tur, icerik, deger, { kullaniciId = null } = {}) {
  try {
    const supabase = getServiceSupabase();
    const anahtar = onbellekAnahtari(tur, icerik);
    await supabase.from('analiz_onbellek').upsert(
      {
        anahtar,
        tur,
        deger,
        kullanici_id: kullaniciId || null,
        created_at: new Date().toISOString(),
      },
      { onConflict: 'anahtar' }
    );
    return true;
  } catch {
    return false;
  }
}
