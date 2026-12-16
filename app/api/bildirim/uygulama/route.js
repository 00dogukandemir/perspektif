import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../../lib/supabase';
import { oturumKullanicisi } from '../../../../lib/yetki';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const kullanici = await oturumKullanicisi(request);
  if (!kullanici) return NextResponse.json({ error: 'Bildirim geçmişi için giriş yapmalısınız.' }, { status: 401 });
  try {
    const supabase = getServiceSupabase();
    const { data, error } = await supabase.from('uygulama_bildirimleri')
      .select('id, title, body, url, created_at, read_at')
      .eq('user_id', kullanici.id).order('created_at', { ascending: false }).limit(50);
    if (error) throw error;
    return NextResponse.json({ bildirimler: data || [] }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Uygulama bildirimleri okunamadı:', error?.message || error);
    return NextResponse.json({ error: 'Bildirimler şu anda yüklenemiyor.' }, { status: 500 });
  }
}

export async function PATCH(request) {
  const kullanici = await oturumKullanicisi(request);
  if (!kullanici) return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
  try {
    const body = await request.json().catch(() => ({}));
    const supabase = getServiceSupabase();
    let query = supabase.from('uygulama_bildirimleri').update({ read_at: new Date().toISOString() }).eq('user_id', kullanici.id);
    if (body.tumunuOku === true) query = query.is('read_at', null);
    else if (typeof body.id === 'string' && body.id) query = query.eq('id', body.id);
    else return NextResponse.json({ error: 'Bildirim kimliği gerekli.' }, { status: 400 });
    const { error } = await query;
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Uygulama bildirimi güncellenemedi:', error?.message || error);
    return NextResponse.json({ error: 'Bildirim güncellenemedi.' }, { status: 500 });
  }
}
