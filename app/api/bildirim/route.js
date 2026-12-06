import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';

export async function POST(req) {
  try {
    const { subscription, userId } = await req.json();
    if (!subscription?.endpoint) {
      return NextResponse.json({ error: 'Geçersiz cihaz aboneliği' }, { status: 400 });
    }

    const supabase = getServiceSupabase();

    await supabase
      .from('bildirim_abonelikleri')
      .delete()
      .eq('endpoint', subscription.endpoint);

    const { error } = await supabase.from('bildirim_abonelikleri').insert({
      user_id: userId || null,
      endpoint: subscription.endpoint,
      p256dh: subscription.keys?.p256dh || '',
      auth: subscription.keys?.auth || '',
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Sunucu hatası' }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const { endpoint } = await req.json();
    if (!endpoint) {
      return NextResponse.json({ error: 'Endpoint eksik' }, { status: 400 });
    }

    const supabase = getServiceSupabase();
    await supabase
      .from('bildirim_abonelikleri')
      .delete()
      .eq('endpoint', endpoint);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Sunucu hatası' }, { status: 500 });
  }
}
