import webpush from 'web-push';

// Son yapılandırma denemesinin sonucu. Parmak izi anahtarlarla birlikte
// tutulduğu için, hata önbelleğe alınsa bile ortam düzeltildiğinde yeniden
// denenir (eski sürüm hatayı süreç ömrü boyunca kilitliyordu).
let vapidDurumu = null;

/**
 * VAPID anahtarlarını yapılandırır.
 * Eksik/geçersizse sessizce yutmaz, açık hata döndürür.
 */
export function vapidHazirla() {
  const publicKey = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '').replace(/['"\s]/g, '');
  const privateKey = (process.env.VAPID_PRIVATE_KEY || '').replace(/['"\s]/g, '');
  const subject = (process.env.VAPID_SUBJECT || 'mailto:00dogukandemir@gmail.com').trim();

  // Özel anahtarın kendisi kopyalanmadan yalnızca uzunluğu parmak izine girer.
  const parmakIzi = `${publicKey}|${privateKey.length}|${subject}`;
  if (vapidDurumu?.parmakIzi === parmakIzi) return vapidDurumu.sonuc;

  let sonuc;

  if (!publicKey || !privateKey) {
    sonuc = {
      ok: false,
      hata: 'VAPID anahtarları eksik: NEXT_PUBLIC_VAPID_PUBLIC_KEY ve VAPID_PRIVATE_KEY tanımlanmalı.',
    };
  } else {
    try {
      webpush.setVapidDetails(subject, publicKey, privateKey);
      sonuc = { ok: true, hata: null };
    } catch (err) {
      sonuc = { ok: false, hata: `VAPID yapılandırması geçersiz: ${err.message}` };
    }
  }

  vapidDurumu = { parmakIzi, sonuc };
  return sonuc;
}

/**
 * Abonelere bildirim gönderir. Süresi geçmiş abonelikleri (404/410) temizler
 * ve gönderilemeyenlerin gerçek hata kodunu/mesajını `hatalar` içinde döndürür.
 */
export async function abonelereBildirimGonder({ supabase, abonelikler, payload, uygulamaKaydiYaz = true }) {
  const yapilandirma = vapidHazirla();
  if (!yapilandirma.ok) {
    return { ok: false, hata: yapilandirma.hata, gonderilen: 0, hatalar: [] };
  }

  let gonderilen = 0;
  const hatalar = [];

  if (uygulamaKaydiYaz) {
    // Cihaz bildirimiyle aynı olay, oturum açmış kullanıcı için uygulama geçmişine de yazılır.
    try {
      const veri = typeof payload === 'string' ? JSON.parse(payload) : payload;
      const kullanicilar = [...new Set((abonelikler || []).map((a) => a.user_id).filter(Boolean))];
      if (kullanicilar.length > 0 && veri?.title) {
        const satirlar = kullanicilar.map((user_id) => ({
          user_id,
          title: String(veri.title).slice(0, 180),
          body: String(veri.body || '').slice(0, 500),
          url: typeof veri.url === 'string' && veri.url.startsWith('/') && !veri.url.startsWith('//') ? veri.url : '/',
        }));
        const { error } = await supabase.from('uygulama_bildirimleri').insert(satirlar);
        if (error) console.error('Uygulama içi bildirim kaydı yazılamadı:', error.message);
      }
    } catch (error) {
      console.error('Uygulama içi bildirim kaydı hazırlanamadı:', error?.message || error);
    }
  
  }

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
