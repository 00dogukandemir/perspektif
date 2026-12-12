import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';
import { oturumKullanicisi } from '../../../lib/yetki';
import { abonelikleriTerciheGoreFiltrele } from '../../../lib/bildirimler';
import { abonelereBildirimGonder } from '../../../lib/webpush';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const kullanici = await oturumKullanicisi(req);
    if (!kullanici) {
      return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
    }
    const { sahipId, klasorAd, haberId, haberBaslik } = await req.json();
    if (!sahipId || !klasorAd) {
      return NextResponse.json({ error: 'Eksik bilgi.' }, { status: 400 });
    }
    if (sahipId !== kullanici.id) {
      return NextResponse.json({ error: 'Yetkisiz.' }, { status: 403 });
    }
    const supabase = getServiceSupabase();

    // Takipçiler.
    const { data: takipler } = await supabase
      .from('klasor_takipleri')
      .select('takip_eden_id')
      .eq('sahip_id', sahipId)
      .eq('klasor_ad', klasorAd);
    const takipciIdler = [...new Set((takipler || []).map((t) => t.takip_eden_id).filter(Boolean))];
    if (takipciIdler.length === 0) {
      return NextResponse.json({ ok: true, gonderilen: 0 });
    }

    // Abonelikler.
    const { data: abonelikler } = await supabase
      .from('bildirim_abonelikleri')
      .select('id, endpoint, p256dh, auth, user_id')
      .in('user_id', takipciIdler);
    const filtreli = await abonelikleriTerciheGoreFiltrele(supabase, abonelikler || [], {
      tur: 'takip',
      konu: null,
      aktorler: [],
    });

    const payload = JSON.stringify({
      title: 'PERSPEKTİF',
      body: `@${kullanici.email?.split('@')[0] || 'bir okuyucu'} "${klasorAd}" klasörüne yeni haber ekledi: ${haberBaslik || ''}`,
      url: haberId ? `/haber/${haberId}` : '/',
      tag: `klasor-${sahipId}-${klasorAd}`,
    });

    const sonuc = await abonelereBildirimGonder({ supabase, abonelikler: filtreli, payload });
    return NextResponse.json({ ok: true, gonderilen: sonuc.gonderilen });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Bildirim gönderilemedi.' }, { status: 500 });
  }
}
