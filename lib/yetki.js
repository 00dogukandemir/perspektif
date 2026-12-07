import { getServiceSupabase } from './supabase';

function bearerToken(request) {
  const header = request.headers.get('authorization') || '';
  const eslesme = header.match(/^Bearer\s+(.+)$/i);
  return eslesme ? eslesme.at(1).trim() : '';
}

function sabitZamanliEsitMi(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let fark = 0;
  for (let i = 0; i < a.length; i += 1) {
    fark |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return fark === 0;
}

/**
 * İsteğin geçerli bir kullanıcı oturumuyla mı geldiğini döndürür.
 * Token yoksa veya doğrulanamazsa null.
 */
export async function oturumKullanicisi(request) {
  const token = bearerToken(request);
  if (!token) return null;

  try {
    const supabase = getServiceSupabase();
    const { data, error } = await supabase.auth.getUser(token);
    if (error) return null;
    return data?.user || null;
  } catch {
    return null;
  }
}

/**
 * Cron rotaları için yetki kontrolü.
 * - Vercel Cron: `Authorization: Bearer <CRON_SECRET>`
 * - Elle tetikleme: giriş yapmış kullanıcının erişim token'ı
 */
export async function istekYetkiliMi(request, { kullaniciIzinli = true } = {}) {
  const token = bearerToken(request);
  const cronGizliAnahtari = (process.env.CRON_SECRET || '').trim();

  if (cronGizliAnahtari && sabitZamanliEsitMi(token, cronGizliAnahtari)) {
    return { ok: true, tur: 'cron', kullanici: null };
  }

  if (!kullaniciIzinli || !token) {
    return {
      ok: false,
      status: 401,
      hata: cronGizliAnahtari
        ? 'Yetkisiz istek: geçerli cron anahtarı veya kullanıcı oturumu gerekli.'
        : 'Yetkisiz istek: CRON_SECRET tanımlı değil ve geçerli kullanıcı oturumu bulunamadı.',
    };
  }

  const kullanici = await oturumKullanicisi(request);
  if (!kullanici) {
    return { ok: false, status: 401, hata: 'Oturum doğrulanamadı.' };
  }

  return { ok: true, tur: 'kullanici', kullanici };
}
