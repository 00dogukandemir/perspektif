import { NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { getServiceSupabase } from '../../../../lib/supabase';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  const form = await request.formData().catch(() => null);
  const token = String(form?.get('token') || '').trim();
  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return NextResponse.redirect(new URL('/email-dogrulandi?durum=gecersiz', request.url), 303);
  }

  try {
    const supabase = getServiceSupabase();
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const { data, error } = await supabase.rpc('email_dogrulamayi_tamamla', { p_token_hash: tokenHash });
    if (error) throw error;
    const userId = Array.isArray(data) ? data[0] : data;
    return NextResponse.redirect(new URL(
      userId ? '/email-dogrulandi?durum=basarili' : '/email-dogrulandi?durum=gecersiz',
      request.url
    ), 303);
  } catch (error) {
    console.error('E-posta doğrulama hatası:', error?.message || error);
    return NextResponse.redirect(new URL('/email-dogrulandi?durum=gecersiz', request.url), 303);
  }
}
