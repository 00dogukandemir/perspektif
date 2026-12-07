import webpush from 'web-push';

let hazirMi = false;
let yapilandirmaHatasi = null;

/**
 * VAPID anahtarlarını bir kez yapılandırır.
 * Eksik/geçersizse sessizce yutmaz, açık hata döndürür.
 */
export function vapidHazirla() {
  if (hazirMi) return { ok: true, hata: null };
  if (yapilandirmaHatasi) return { ok: false, hata: yapilandirmaHatasi };

  const publicKey = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '').replace(/['"\s]/g, '');
  const privateKey = (process.env.VAPID_PRIVATE_KEY || '').replace(/['"\s]/g, '');
  const subject = (process.env.VAPID_SUBJECT || 'mailto:00dogukandemir@gmail.com').trim();

  if (!publicKey || !privateKey) {
    yapilandirmaHatasi =
      'VAPID anahtarları eksik: NEXT_PUBLIC_VAPID_PUBLIC_KEY ve VAPID_PRIVATE_KEY tanımlanmalı.';
    return { ok: false, hata: yapilandirmaHatasi };
  }

  try {
    webpush.setVapidDetails(subject, publicKey, privateKey);
    hazirMi = true;
    return { ok: true, hata: null };
  } catch (err) {
    yapilandirmaHatasi = `VAPID yapılandırması geçersiz: ${err.message}`;
    return { ok: false, hata: yapilandirmaHatasi };
  }
}

/**
 * Abonelere bildirim gönderir, süresi geçmiş abonelikleri (404/410) temizler.
 */
export async function abonelereBildirimGonder({ supabase, abonelikler, payload }) {
  const yapilandirma = vapidHazirla();
  if (!yapilandirma.ok) {
    return { ok: false, hata: yapilandirma.hata, gonderilen: 0 };
  }

  let gonderilen = 0;

  await Promise.allSettled(
    (abonelikler || []).map(async (abone) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: abone.endpoint,
            keys: { p256dh: abone.p256dh, auth: abone.auth },
          },
          payload
        );
        gonderilen += 1;
      } catch (err) {
        if (err.statusCode === 410 || err.statusCode === 404) {
          await supabase.from('bildirim_abonelikleri').delete().eq('id', abone.id);
        }
      }
    })
  );

  return { ok: true, gonderilen };
}
