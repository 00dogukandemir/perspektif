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
 * Abonelere bildirim gönderir. Süresi geçmiş abonelikleri (404/410) temizler
 * ve gönderilemeyenlerin gerçek hata kodunu/mesajını `hatalar` içinde döndürür.
 */
export async function abonelereBildirimGonder({ supabase, abonelikler, payload }) {
  const yapilandirma = vapidHazirla();
  if (!yapilandirma.ok) {
    return { ok: false, hata: yapilandirma.hata, gonderilen: 0, hatalar: [] };
  }

  let gonderilen = 0;
  const hatalar = [];

  await Promise.allSettled(
    (abonelikler || []).map(async (abone) => {
      try {
        if (!abone.p256dh || !abone.auth) {
          throw Object.assign(
            new Error('Abonelik anahtarları eksik (p256dh/auth boş).'),
            { statusCode: 400 }
          );
        }

        await webpush.sendNotification(
          {
            endpoint: abone.endpoint,
            keys: { p256dh: abone.p256dh, auth: abone.auth },
          },
          payload
        );
        gonderilen += 1;
      } catch (err) {
        const kod = err.statusCode || 0;

        if (kod === 410 || kod === 404) {
          await supabase.from('bildirim_abonelikleri').delete().eq('id', abone.id);
        }

        const govde =
          typeof err.body === 'string'
            ? err.body
            : err.body
              ? JSON.stringify(err.body)
              : err.message || 'bilinmeyen hata';

        hatalar.push({
          id: abone.id,
          kod,
          mesaj: String(govde || err.message || 'bilinmeyen hata').slice(0, 240),
          silindi: kod === 410 || kod === 404,
        });
      }
    })
  );

  return { ok: true, gonderilen, hatalar };
}
