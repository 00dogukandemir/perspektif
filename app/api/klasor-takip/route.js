import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';
import { oturumKullanicisi } from '../../../lib/yetki';

export const dynamic = 'force-dynamic';

const UUID_DESENI = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(req) {
  try {
    const url = new URL(req.url);
    const sahipId = url.searchParams.get('sahipId');
    const klasorAd = url.searchParams.get('klasorAd');
    if (!UUID_DESENI.test(String(sahipId || ''))) {
      return NextResponse.json({ error: 'Geçersiz kullanıcı.' }, { status: 400 });
    }
    const supabase = getServiceSupabase();
    const { data, error } = await supabase
      .from('klasor_takipleri')
      .select('takip_eden_id')
      .eq('sahip_id', sahipId)
      .eq('klasor_ad', klasorAd || '');
    if (error) throw new Error(error.message);
    const takipciSayisi = (data || []).length;

    const kullanici = await oturumKullanicisi(req);
    let takipEdiyor = false;
    if (kullanici) {
      takipEdiyor = (data || []).some((r) => r.takip_eden_id === kullanici.id);
    }
    return NextResponse.json({ ok: true, takipciSayisi, takipEdiyor });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Klasör takibi okunamadı.' }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const kullanici = await oturumKullanicisi(req);
    if (!kullanici) {
      return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
    }
    const { sahipId, klasorAd, takip } = await req.json();
    if (!UUID_DESENI.test(String(sahipId || ''))) {
      return NextResponse.json({ error: 'Geçersiz kullanıcı.' }, { status: 400 });
    }
    if (!klasorAd || typeof klasorAd !== 'string') {
      return NextResponse.json({ error: 'Klasör adı eksik.' }, { status: 400 });
    }
    if (sahipId === kullanici.id) {
      return NextResponse.json({ error: 'Kendi klasörünüzü takip edemezsiniz.' }, { status: 400 });
    }
    const supabase = getServiceSupabase();
    if (takip === false) {
      await supabase
        .from('klasor_takipleri')
        .delete()
        .eq('takip_eden_id', kullanici.id)
        .eq('sahip_id', sahipId)
        .eq('klasor_ad', klasorAd);
    } else {
      const { data: mevcut } = await supabase
        .from('klasor_takipleri')
        .select('id')
        .eq('takip_eden_id', kullanici.id)
        .eq('sahip_id', sahipId)
        .eq('klasor_ad', klasorAd)
        .maybeSingle();
      if (!mevcut) {
        const { error } = await supabase
          .from('klasor_takipleri')
          .insert({ takip_eden_id: kullanici.id, sahip_id: sahipId, klasor_ad: klasorAd });
        if (error) throw new Error(error.message);
      }
    }
    // Güncel sayıyı dön.
    const { data } = await supabase
      .from('klasor_takipleri')
      .select('takip_eden_id')
      .eq('sahip_id', sahipId)
      .eq('klasor_ad', klasorAd);
    return NextResponse.json({
      ok: true,
      takipciSayisi: (data || []).length,
      takipEdiyor: takip !== false,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Klasör takibi güncellenemedi.' }, { status: 500 });
  }
}
