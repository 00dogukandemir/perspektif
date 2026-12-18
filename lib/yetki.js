import { getServiceSupabase } from './supabase';

// Hassas API işlemlerinde yalnızca Authorization başlığındaki oturum token'ı kabul edilir.
function authorizationDegeri(request) {
  const header = (request.headers.get('authorization') || '').trim();
  if (!header) return '';
  const eslesme = header.match(/^Bearer\s+(.+)$/i);
  return (eslesme ? eslesme.at(1) : header).trim();
}

// Cron sırrı URL/query string üzerinden taşınmaz; yalnızca güvenli başlıklardan okunur.
function cronAnahtari(request) {
  const authorization = authorizationDegeri(request);
  const cronHeader = (request.headers.get('x-cron-secret') || '').trim();
  return cronHeader || authorization;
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
 * İsteğin geçerli bir Supabase oturumuyla mı geldiğini doğrular.
 * Token yoksa veya doğrulanamazsa null döner.
 */
export async function oturumKullanicisi(request) {
  const token = authorizationDegeri(request);
  if (!token) return null;

  try {
    const supabase = getServiceSupabase();
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) return null;

    const { data: profil, error: profilHatasi } = await supabase
      .from('profiller')
      .select('banli, ban_bitis')
      .eq('id', data.user.id)
      .maybeSingle();
    if (profilHatasi) return null;

    const hesapEngelli = profil?.banli === true
      && (!profil.ban_bitis || new Date(profil.ban_bitis).getTime() > Date.now());
    if (hesapEngelli) return null;

    return data.user;
  } catch {
    return null;
  }
}

/**
 * Zamanlanmış görevleri yalnızca CRON_SECRET veya admin hesabı çalıştırabilir.
 * Normal kullanıcı oturumu tek başına cron yetkisi vermez.
 */
export async function istekYetkiliMi(request) {
  const cronGizliAnahtari = (process.env.CRON_SECRET || '').trim();
  const cronToken = cronAnahtari(request);

  if (cronGizliAnahtari && sabitZamanliEsitMi(cronToken, cronGizliAnahtari)) {
    return { ok: true, tur: 'cron', kullanici: null };
  }

  const kullanici = await oturumKullanicisi(request);
  if (!kullanici) {
    return {
      ok: false,
      status: 401,
      hata: 'Yetkisiz istek: geçerli cron anahtarı veya kullanıcı oturumu gerekli.',
    };
  }

  try {
    const supabase = getServiceSupabase();
    const { data: profil, error } = await supabase
      .from('profiller')
      .select('rol')
      .eq('id', kullanici.id)
      .maybeSingle();

    if (error || profil?.rol !== 'admin') {
      return {
        ok: false,
        status: 403,
        hata: 'Bu işlem yalnızca yönetici yetkisiyle çalıştırılabilir.',
      };
    }
  } catch {
    return {
      ok: false,
      status: 403,
      hata: 'Yönetici yetkisi doğrulanamadı.',
    };
  }

  return { ok: true, tur: 'kullanici', kullanici };
}
