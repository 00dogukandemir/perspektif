import { getServiceSupabase } from './supabase';

// `Authorization: Bearer <token>` biçimini bekler; "Bearer " öneki
// unutulursa düz token olarak da kabul eder.
function authorizationDegeri(request) {
  const header = (request.headers.get('authorization') || '').trim();
  if (!header) return '';
  const eslesme = header.match(/^Bearer\s+(.+)$/i);
  return (eslesme ? eslesme.at(1) : header).trim();
}

// Cron istekleri için esneklik: `Authorization` veya `X-Cron-Secret`.
// Bazı harici zamanlayıcılar Authorization başlığını düşürebiliyor.
function cronAnahtari(request) {
  let sorguDegeri = '';
  try {
    const url = new URL(request.url);
    sorguDegeri = (url.searchParams.get('secret') || url.searchParams.get('cron_secret') || '').trim();
  } catch {}
  return (
    authorizationDegeri(request) ||
    (request.headers.get('x-cron-secret') || '').trim() ||
    sorguDegeri
  );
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
  const token = authorizationDegeri(request);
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
  const token = authorizationDegeri(request);
  const cronToken = cronAnahtari(request);
  const cronGizliAnahtari = (process.env.CRON_SECRET || '').trim();

  if (cronGizliAnahtari && sabitZamanliEsitMi(cronToken, cronGizliAnahtari)) {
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
