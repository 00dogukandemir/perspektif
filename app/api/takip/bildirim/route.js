import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../../lib/supabase';
import { oturumKullanicisi } from '../../../../lib/yetki';
import { abonelereBildirimGonder, vapidHazirla } from '../../../../lib/webpush';

export const dynamic = 'force-dynamic';

/**
 * Bildirim teşhisi: kaç takipçi var, kaçında push aboneliği açık ve
 * VAPID anahtarları yapılandırılmış mı?
 */
export async function GET(req) {
  try {
    const kullanici = await oturumKullanicisi(req);
    if (!kullanici) {
      return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
    }

    const supabase = getServiceSupabase();
    const { data: takipciler, error } = await supabase
      .from('takip_iliskileri')
      .select('takip_eden_id')
      .eq('takip_edilen_id', kullanici.id);

    if (error) throw new Error(error.message);

    const idler = [
      ...new Set((takipciler || []).map((t) => t.takip_eden_id).filter(Boolean)),
    ];

    let abonelikSayisi = 0;
    if (idler.length > 0) {
      const { count } = await supabase
        .from('bildirim_abonelikleri')
        .select('id', { count: 'exact', head: true })
        .in('user_id', idler)
        .then((sonuc) => sonuc)
        .catch(() => ({ count: 0 }));
      abonelikSayisi = count || 0;
    }

    const vapid = vapidHazirla();

    return NextResponse.json({
      ok: true,
      takipciSayisi: idler.length,
      abonelikSayisi,
      vapidHazir: vapid.ok,
      vapidHata: vapid.ok ? null : vapid.hata,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Bildirim durumu okunamadı.' },
      { status: 500 }
    );
  }
}

/**
 * Kullanıcı yeni bir uzman şerhi yayınladığında, onu takip eden ve
 * bildirim izni vermiş okuyuculara push gönderir.
 */
export async function POST(req) {
  try {
    const kullanici = await oturumKullanicisi(req);
    if (!kullanici) {
      return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
    }

    const govde = await req.json().catch(() => ({}));
    const haberBaslik = String(govde?.baslik || '').slice(0, 160);
    const haberId = String(govde?.haberId || '');

    const supabase = getServiceSupabase();

    // Yalnızca gerçekten yayınlanmış bir şerh için bildirim gönderilir.
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(haberId)) {
      return NextResponse.json({ error: 'Geçersiz haber.' }, { status: 400 });
    }

    const { data: yayindakiSerh, error: serhHatasi } = await supabase
      .from('kullanici_kayitlari')
      .select('id')
      .eq('user_id', kullanici.id)
      .eq('haber_id', haberId)
      .eq('herkese_acik', true)
      .maybeSingle();

    if (serhHatasi) throw new Error(serhHatasi.message);
    if (!yayindakiSerh) {
      return NextResponse.json(
        { error: 'Yayınlanmış uzman şerhi bulunamadı.' },
        { status: 400 }
      );
    }

    const [{ data: takipciler, error: takipHatasi }, { data: profil }] = await Promise.all([
      supabase
        .from('takip_iliskileri')
        .select('takip_eden_id')
        .eq('takip_edilen_id', kullanici.id),
      supabase
        .from('profiller')
        .select('ad_soyad, unvan')
        .eq('id', kullanici.id)
        .maybeSingle(),
    ]);

    if (takipHatasi) throw new Error(takipHatasi.message);

    const takipciIdleri = [
      ...new Set((takipciler || []).map((t) => t.takip_eden_id).filter(Boolean)),
    ];

    if (takipciIdleri.length === 0) {
      return NextResponse.json({ ok: true, gonderilen: 0, takipci: 0, abonelik: 0 });
    }

    const { data: abonelikler } = await supabase
      .from('bildirim_abonelikleri')
      .select('id, endpoint, p256dh, auth')
      .in('user_id', takipciIdleri);

    if (!abonelikler || abonelikler.length === 0) {
      return NextResponse.json({
        ok: true,
        gonderilen: 0,
        takipci: takipciIdleri.length,
        abonelik: 0,
      });
    }

    const yazar = profil?.ad_soyad || 'Takip ettiğiniz uzman';
    const unvan = profil?.unvan ? ` (${profil.unvan})` : '';

    const payload = JSON.stringify({
      title: `${yazar}${unvan} yeni uzman şerhi paylaştı`,
      body: haberBaslik || 'Takip ettiğiniz uzman yeni bir görüş yayınladı.',
      url: '/',
    });

    const sonuc = await abonelereBildirimGonder({ supabase, abonelikler, payload });

    const hatalar = sonuc.hatalar || [];

    return NextResponse.json({
      ok: sonuc.ok,
      gonderilen: sonuc.gonderilen,
      takipci: takipciIdleri.length,
      abonelik: abonelikler.length,
      hata:
        sonuc.hata ||
        (sonuc.gonderilen === 0 && hatalar.length > 0
          ? `Gönderim başarısız (HTTP ${hatalar[0].kod || '?'}): ${hatalar[0].mesaj}`
          : null),
      hatalar,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Bildirim gönderilemedi.' },
      { status: 500 }
    );
  }
}
