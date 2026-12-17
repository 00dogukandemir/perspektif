import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(req) {
  const userId = String(new URL(req.url).searchParams.get('userId') || '').trim();
  if (!UUID.test(userId)) return NextResponse.json({ error: 'Geçersiz profil.' }, { status: 400 });
  try {
    const supabase = getServiceSupabase();
    const { data, error } = await supabase
      .from('kullanici_alintilari')
      .select('id, haber_id, alinti_metni, haber_basligi, kaynak_url, yayin_tarihi, created_at')
      .eq('user_id', userId)
      .eq('profilde_goster', true)
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) throw error;
    return NextResponse.json({ ok: true, alintilar: data || [] });
  } catch (error) {
    return NextResponse.json({ error: error?.message || 'Alıntılar yüklenemedi.' }, { status: 500 });
  }
}
