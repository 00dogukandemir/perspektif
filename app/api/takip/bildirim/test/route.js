import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../../../lib/supabase';
import { oturumKullanicisi } from '../../../../../lib/yetki';
import { abonelereBildirimGonder, vapidHazirla } from '../../../../../lib/webpush';

export const dynamic = 'force-dynamic';

/**
 * Oturum sahibinin kendi push aboneliklerine test bildirimi gönderir.
 * Amaç: gönderim zincirinin nerede koptuğunu (VAPID, abonelik, 403/410)
 * tahmin etmeden görmek.
 */
export async function POST(req) {
  try {
    const kullanici = await oturumKullanicisi(req);
    if (!kullanici) {
      return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
    }

    const vapid = vapidHazirla();
    if (!vapid.ok) {
      return NextResponse.json({ ok: false, hata: vapid.hata, abonelik: 0, gonderilen: 0, hatalar: [] });
    }

    const supabase = getServiceSupabase();
    const { data: abonelikler, error } = await supabase
      .from('bildirim_abonelikleri')
      .select('id, endpoint, p256dh, auth')
      .eq('user_id', kullanici.id);

    if (error) throw new Error(error.message);

    if (!abonelikler || abonelikler.length === 0) {
      return NextResponse.json({
        ok: false,
        hata:
          'Bu hesaba bağlı bildirim aboneliği yok. Önce zil simgesinden bildirimleri açın (gerekirse kapatıp yeniden açın).',
        abonelik: 0,
        gonderilen: 0,
        hatalar: [],
      });
    }

    const payload = JSON.stringify({
      title: 'PERSPEKTİF • Test bildirimi',
      body: 'Bildirimler çalışıyor. Bu bir deneme bildirimidir.',
      url: '/',
    });

    const sonuc = await abonelereBildirimGonder({ supabase, abonelikler, payload });

    return NextResponse.json({
      ok: sonuc.gonderilen > 0,
      gonderilen: sonuc.gonderilen,
      abonelik: abonelikler.length,
      hata:
        sonuc.gonderilen > 0
          ? null
          : 'Sunucu bildirimi gönderemedi; aşağıdaki hata koduna bakın.',
      hatalar: sonuc.hatalar || [],
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Test bildirimi gönderilemedi.' },
      { status: 500 }
    );
  }
}
