import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';
import { oturumKullanicisi } from '../../../lib/yetki';

export const dynamic = 'force-dynamic';

/**
 * Oturum sahibinin kendi kayıtları (kişisel not dahil).
 *
 * Neden ayrı rota: yayınlanmış şerhler artık kimseye kisisel_not alanını
 * vermiyor. Kişisel not yalnızca sahibine döner ve bu yüzden tablo okuması
 * yerine oturum kontrollü bu rota kullanılır.
 */
export async function GET(req) {
  try {
    const kullanici = await oturumKullanicisi(req);
    if (!kullanici) {
      return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
    }

    const supabase = getServiceSupabase();
    const { data, error } = await supabase
      .from('kullanici_kayitlari')
      .select('*, haberler(*)')
      .eq('user_id', kullanici.id)
      .order('updated_at', { ascending: false });

    if (error) throw new Error(error.message);

    return NextResponse.json({ ok: true, kayitlar: data || [] });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Kayıtlar okunamadı.' },
      { status: 500 }
    );
  }
}
