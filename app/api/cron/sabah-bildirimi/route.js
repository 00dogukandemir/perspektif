import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../../lib/supabase';
import webpush from 'web-push';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = getServiceSupabase();

    const yirmiDortSaatOnce = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data: haberler, error } = await supabase
      .from('haberler')
      .select('kategori, baslik, onem_puani')
      .gte('created_at', yirmiDortSaatOnce)
      .order('onem_puani', { ascending: false })
      .limit(5);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!haberler || haberler.length === 0) {
      return NextResponse.json({ ok: true, gonderilen: 0, mesaj: 'Son 24 saatte yeni gelişme yok.' });
    }

    if (!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) {
      return NextResponse.json({ error: 'VAPID anahtarları eksik' }, { status: 500 });
    }

    webpush.setVapidDetails(
      'mailto:00dogukandemir@gmail.com',
      process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY.replace(/['"\s]/g, ''),
      process.env.VAPID_PRIVATE_KEY.replace(/['"\s]/g, '')
    );

    const { data: abonelikler } = await supabase.from('bildirim_abonelikleri').select('*');
    if (!abonelikler || abonelikler.length === 0) {
      return NextResponse.json({ ok: true, gonderilen: 0, mesaj: 'Aktif abone yok.' });
    }

    const manset = haberler[0].baslik;
    const ekSayi = haberler.length > 1 ? ` (+${haberler.length - 1} kritik gelişme)` : '';

    const payload = JSON.stringify({
      title: 'PERSPEKTİF • Sabah 09:00 Brifingi Hazır',
      body: `${manset}${ekSayi} — 2 dakikalık sesli özeti dinlemek için dokunun.`,
      url: '/?brifing=1',
    });

    let basarili = 0;
    await Promise.allSettled(
      abonelikler.map(async (abone) => {
        try {
          await webpush.sendNotification(
            { endpoint: abone.endpoint, keys: { p256dh: abone.p256dh, auth: abone.auth } },
            payload
          );
          basarili++;
        } catch (err) {
          if (err.statusCode === 410 || err.statusCode === 404) {
            await supabase.from('bildirim_abonelikleri').delete().eq('id', abone.id);
          }
        }
      })
    );

    return NextResponse.json({ ok: true, gonderilen: basarili });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Sabah bildirimi hatası' }, { status: 500 });
  }
}
