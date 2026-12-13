import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';
import { oturumKullanicisi } from '../../../lib/yetki';
import { abonelereBildirimGonder, vapidHazirla } from '../../../lib/webpush';

export const dynamic = 'force-dynamic';
const UUID_DESENI = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function takipBildirimiGonder(supabase, userId, title, body, url = '/') {
  try {
    if (!vapidHazirla().ok) return;
    const { data: abonelikler, error } = await supabase
      .from('bildirim_abonelikleri')
      .select('id, endpoint, p256dh, auth')
      .eq('user_id', userId);
    if (error || !abonelikler?.length) return;
    await abonelereBildirimGonder({
      supabase,
      abonelikler,
      payload: JSON.stringify({ title, body, url }),
    });
  } catch (err) {
    console.error('Takip bildirimi gönderilemedi:', err.message);
  }
}

async function durumPayload(supabase, userId) {
  const [{ data, error }, { data: giden, error: gidenHata }, { data: gelen, error: gelenHata }] =
    await Promise.all([
      supabase.from('takip_iliskileri').select('takip_eden_id, takip_edilen_id'),
      supabase.from('takip_istekleri').select('hedef_id').eq('isteyen_id', userId),
      supabase.from('takip_istekleri').select('id, isteyen_id, created_at')
        .eq('hedef_id', userId).order('created_at', { ascending: false }),
    ]);
  if (error) throw new Error(error.message);
  const istekTablosuHazir = !gidenHata && !gelenHata;
  const istekTablosuEksik = [gidenHata, gelenHata].some((e) => e?.code === '42P01');
  if ((!istekTablosuHazir && !istekTablosuEksik) || (gidenHata && gidenHata.code !== '42P01') || (gelenHata && gelenHata.code !== '42P01')) {
    throw new Error(gidenHata?.message || gelenHata?.message);
  }

  const sayilar = {};
  const takipEdilenIdler = [];
  (data || []).forEach((satir) => {
    const hedef = satir.takip_edilen_id;
    if (!hedef) return;
    sayilar[hedef] = (sayilar[hedef] || 0) + 1;
    if (satir.takip_eden_id === userId) takipEdilenIdler.push(hedef);
  });

  let serhliHaberIdler = [];
  if (takipEdilenIdler.length) {
    const { data: serhler } = await supabase.from('kullanici_kayitlari')
      .select('haber_id').in('user_id', takipEdilenIdler).eq('herkese_acik', true);
    serhliHaberIdler = [...new Set((serhler || []).map((s) => s.haber_id).filter(Boolean))];
  }

  const isteyenIdler = [...new Set((gelen || []).map((x) => x.isteyen_id))];
  let profilMap = new Map();
  if (isteyenIdler.length) {
    const { data: profiller, error: profilHatasi } = await supabase.from('profiller')
      .select('id, ad_soyad, avatar_url, handle, unvan, kurum').in('id', isteyenIdler);
    if (profilHatasi) throw new Error(profilHatasi.message);
    profilMap = new Map((profiller || []).map((p) => [p.id, p]));
  }

  return {
    takipEdilenIdler, sayilar, serhliHaberIdler,
    takipIstekIdler: (giden || []).map((x) => x.hedef_id),
    gelenTakipIstekleri: (gelen || []).map((x) => ({
      ...x, profil: profilMap.get(x.isteyen_id) || { ad_soyad: 'PERSPEKTİF Okuyucusu' },
    })),
  };
}

export async function GET(req) {
  try {
    const kullanici = await oturumKullanicisi(req);
    if (!kullanici) return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
    return NextResponse.json({ ok: true, ...(await durumPayload(getServiceSupabase(), kullanici.id)) });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Takip listeniz okunamadı.' }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const kullanici = await oturumKullanicisi(req);
    if (!kullanici) return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
    const { hedefUserId, takip, istekIslemi, istekId, takipciKaldir } = await req.json();
    const supabase = getServiceSupabase();

    if (takipciKaldir === true) {
      if (!UUID_DESENI.test(String(hedefUserId || '')) || hedefUserId === kullanici.id) {
        return NextResponse.json({ error: 'Geçersiz takipçi.' }, { status: 400 });
      }
      const { error: kaldirmaHatasi } = await supabase.from('takip_iliskileri')
        .delete()
        .eq('takip_eden_id', hedefUserId)
        .eq('takip_edilen_id', kullanici.id);
      if (kaldirmaHatasi) throw new Error(kaldirmaHatasi.message);
    } else if (istekIslemi === 'kabul' || istekIslemi === 'reddet') {
      if (!UUID_DESENI.test(String(istekId || ''))) {
        return NextResponse.json({ error: 'Geçersiz takip isteği.' }, { status: 400 });
      }
      const { data: istek, error } = await supabase.from('takip_istekleri')
        .select('id, isteyen_id').eq('id', istekId).eq('hedef_id', kullanici.id).maybeSingle();
      if (error) throw new Error(error.message);
      if (!istek) return NextResponse.json({ error: 'Takip isteği bulunamadı.' }, { status: 404 });
      if (istekIslemi === 'kabul') {
        const { data: mevcutTakip, error: mevcutTakipHatasi } = await supabase.from('takip_iliskileri')
          .select('takip_eden_id').eq('takip_eden_id', istek.isteyen_id)
          .eq('takip_edilen_id', kullanici.id).maybeSingle();
        if (mevcutTakipHatasi) throw new Error(mevcutTakipHatasi.message);
        if (!mevcutTakip) {
          const { error: takipHatasi } = await supabase.from('takip_iliskileri')
            .insert({ takip_eden_id: istek.isteyen_id, takip_edilen_id: kullanici.id });
          if (takipHatasi) throw new Error(takipHatasi.message);
          await takipBildirimiGonder(supabase, kullanici.id, 'Yeni takipçin var', 'Bir kullanıcı artık seni takip ediyor.', '/');
        }
        await takipBildirimiGonder(supabase, istek.isteyen_id, 'Takip isteğin kabul edildi', 'Gizli profili artık takip edebilirsin.', '/');
      }
      const { error: silmeHatasi } = await supabase.from('takip_istekleri').delete().eq('id', istekId);
      if (silmeHatasi) throw new Error(silmeHatasi.message);
    } else {
      if (!UUID_DESENI.test(String(hedefUserId || '')) || hedefUserId === kullanici.id) {
        return NextResponse.json({ error: 'Geçersiz kullanıcı.' }, { status: 400 });
      }
      if (takip === false) {
        const [{ error: takipSilHatasi }, { error: istekSilHatasi }] = await Promise.all([
          supabase.from('takip_iliskileri').delete().eq('takip_eden_id', kullanici.id).eq('takip_edilen_id', hedefUserId),
          supabase.from('takip_istekleri').delete().eq('isteyen_id', kullanici.id).eq('hedef_id', hedefUserId),
        ]);
        if (takipSilHatasi) throw new Error(takipSilHatasi.message);
        if (istekSilHatasi) throw new Error(istekSilHatasi.message);
      } else {
        const { data: hedef, error: hedefHatasi } = await supabase.from('profiller')
          .select('gizli_profil').eq('id', hedefUserId).maybeSingle();
        if (hedefHatasi) throw new Error(hedefHatasi.message);
        if (hedef?.gizli_profil) {
          const { error: tabloKontrolHatasi } = await supabase.from('takip_istekleri').select('id').limit(1);
          if (tabloKontrolHatasi?.code === '42P01') {
            return NextResponse.json({ error: 'Takip isteği özelliğini etkinleştirmek için Supabase SQL Editor içinde supabase/takip-istekleri.sql dosyasını bir kez çalıştırın.' }, { status: 503 });
          }
          if (tabloKontrolHatasi) throw new Error(tabloKontrolHatasi.message);
          const { data: mevcut, error: mevcutHatasi } = await supabase.from('takip_istekleri')
            .select('id').eq('isteyen_id', kullanici.id).eq('hedef_id', hedefUserId).maybeSingle();
          if (mevcutHatasi) throw new Error(mevcutHatasi.message);
          if (!mevcut) {
            const { error: ekleHatasi } = await supabase.from('takip_istekleri')
              .insert({ isteyen_id: kullanici.id, hedef_id: hedefUserId });
            if (ekleHatasi) throw new Error(ekleHatasi.message);
            await takipBildirimiGonder(supabase, hedefUserId, 'Yeni takip isteği', 'Bir kullanıcı gizli profilini takip etmek istiyor.', '/');
          }
        } else {
          const { data: mevcutTakip, error: mevcutTakipHatasi } = await supabase.from('takip_iliskileri')
            .select('takip_eden_id').eq('takip_eden_id', kullanici.id)
            .eq('takip_edilen_id', hedefUserId).maybeSingle();
          if (mevcutTakipHatasi) throw new Error(mevcutTakipHatasi.message);
          const { error: takipHatasi } = await supabase.from('takip_iliskileri')
            .upsert({ takip_eden_id: kullanici.id, takip_edilen_id: hedefUserId },
              { onConflict: 'takip_eden_id,takip_edilen_id', ignoreDuplicates: true });
          if (takipHatasi) throw new Error(takipHatasi.message);
          if (!mevcutTakip) {
            await takipBildirimiGonder(supabase, hedefUserId, 'Yeni takipçin var', 'Bir kullanıcı artık seni takip ediyor.', '/');
          }
        }
      }
    }
    return NextResponse.json({ ok: true, ...(await durumPayload(supabase, kullanici.id)) });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Takip işlemi tamamlanamadı.' }, { status: 500 });
  }
}
