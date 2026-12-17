import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';
import { onbellektenOku } from '../../../lib/analizOnbellegi';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const haberId = String(new URL(request.url).searchParams.get('haberId') || '').trim();
    if (!haberId) return NextResponse.json({ error: 'Haber kimliği gerekli.' }, { status: 400 });

    const supabase = getServiceSupabase();
    const { data: haber, error } = await supabase.from('haberler')
      .select('id, surec_analizi')
      .eq('id', haberId)
      .maybeSingle();
    if (error) throw error;
    if (!haber) return NextResponse.json({ error: 'Haber bulunamadı.' }, { status: 404 });

    if (typeof haber.surec_analizi === 'string' && haber.surec_analizi.trim()) {
      return NextResponse.json({ ok: true, analiz: haber.surec_analizi, kayitli: true });
    }
    const eskiOnbellek = await onbellektenOku('haber-surec-analizi', haberId, { ttlMs: 24 * 60 * 60 * 1000 });
    return NextResponse.json({ ok: true, analiz: eskiOnbellek?.metin || '', kayitli: false });
  } catch (error) {
    console.error('Kayıtlı haber süreç analizi okunamadı:', error?.message || error);
    return NextResponse.json({ error: 'Süreç analizi şu anda okunamadı.' }, { status: 500 });
  }
}
