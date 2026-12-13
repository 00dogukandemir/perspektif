import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../../lib/supabase';
import { oturumKullanicisi } from '../../../../lib/yetki';
import { abonelereBildirimGonder, vapidHazirla } from '../../../../lib/webpush';
import { hizSiniriAsildiMi, sinirMesaji } from '../../../../lib/hizSiniri';

export const dynamic = 'force-dynamic';

// Çift tıklama veya ağ tekrarı aynı şerh için takipçilere ikinci kez bildirim
// göndermesin. Örnek (instance) ömürlü olduğu için garanti değildir; ama
// gerçek çift gönderimin oluştuğu kısa aralığı kapatır.
const SON_BILDIRIMLER = new Map();
const BILDIRIM_ARALIGI_MS = 90 * 1000;

function bildirimGonderilebilirMi(anahtar) {
  const simdi = Date.now();

  for (const [k, zaman] of SON_BILDIRIMLER) {
    if (simdi - zaman > BILDIRIM_ARALIGI_MS) SON_BILDIRIMLER.delete(k);
  }

  const onceki = SON_BILDIRIMLER.get(anahtar);
  if (onceki && simdi - onceki < BILDIRIM_ARALIGI_MS) return false;

  SON_BILDIRIMLER.set(anahtar, simdi);
  return true;
}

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

    // Yalnızca gerçekten gönderilebilir abonelikleri say: p256dh/auth boş olan
    // kayıtlar push servisinde 400 dönüyor, sayıya dahil edilirse ekrandaki
    // "bildirimi açık cihaz" rakamı şişer.
    let abonelikSayisi = 0;
    if (idler.length > 0) {
      const { data: abonelikler } = await supabase
        .from('bildirim_abonelikleri')
        .select('id, p256dh, auth')
        .in('user_id', idler);

      abonelikSayisi = (abonelikler || []).filter((a) => a.p256dh && a.auth).length;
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

    // Bildirim gönderme: kullanıcı başına 10 dakikada 3 istek.
    const sinir = await hizSiniriAsildiMi(`takip-bildirim:${kullanici.id}`, {
      sinir: 3,
      pencereMs: 10 * 60 * 1000,
    });
    if (sinir.asildi) {
      return NextResponse.json({ error: sinirMesaji(sinir.kalanSaniye) }, { status: 429 });
    }

    const govde = await req.json().catch(() => ({}));
    const haberBaslik = String(govde?.baslik || '').slice(0, 160);
    const haberId = String(govde?.haberId || '');
    const tur = govde?.tur === 'begeni' ? 'begeni' : 'serh';

    const supabase = getServiceSupabase();

    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(haberId)) {
      return NextResponse.json({ error: 'Geçersiz haber.' }, { status: 400 });
    }

    let yayindakiSerh = null;

    if (tur === 'begeni') {
      // Bildirim yalnızca gerçekten beğenilmiş bir haber için gider.
      const { data: begeni } = await supabase
        .from('haber_begenileri')
        .select('haber_id')
        .eq('user_id', kullanici.id)
        .eq('haber_id', haberId)
        .maybeSingle();
      if (!begeni) {
        return NextResponse.json({ error: 'Beğeni bulunamadı.' }, { status: 400 });
      }
    } else {
      // Yalnızca gerçekten yayınlanmış bir şerh için bildirim gönderilir.
      const { data: bulunanSerh, error: serhHatasi } = await supabase
        .from('kullanici_kayitlari')
        .select('id, anonim')
        .eq('user_id', kullanici.id)
        .eq('haber_id', haberId)
        .eq('herkese_acik', true)
        .maybeSingle();

      if (serhHatasi) throw new Error(serhHatasi.message);
      if (!bulunanSerh) {
        return NextResponse.json(
          { error: 'Yayınlanmış uzman şerhi bulunamadı.' },
          { status: 400 }
        );
      }
      yayindakiSerh = bulunanSerh;
    }

    const [{ data: takipciler, error: takipHatasi }, { data: profil, error: profilHatasi }] = await Promise.all([
      supabase
        .from('takip_iliskileri')
        .select('takip_eden_id')
        .eq('takip_edilen_id', kullanici.id),
      supabase
        .from('profiller')
        .select('ad_soyad, unvan, gizli_profil')
        .eq('id', kullanici.id)
        .maybeSingle(),
    ]);

    if (takipHatasi) throw new Error(takipHatasi.message);
    if (profilHatasi) throw new Error(profilHatasi.message);

    // Gizli profilin etkinlikleri takipçilere push bildirimi olarak da sızmamalı.
    if (profil?.gizli_profil === true) {
      return NextResponse.json({ ok: true, gonderilen: 0, takipci: 0, abonelik: 0 });
    }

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

    const bildirimAnahtari = `${kullanici.id}:${haberId}:${tur}`;
    if (!bildirimGonderilebilirMi(bildirimAnahtari)) {
      return NextResponse.json({
        ok: true,
        atlandi: true,
        gonderilen: 0,
        takipci: takipciIdleri.length,
        abonelik: abonelikler.length,
        hata: null,
      });
    }

    const anonimSerh = tur === 'serh' && yayindakiSerh?.anonim === true;
    const yazar = anonimSerh ? 'Anonim Uzman' : profil?.ad_soyad || 'Takip ettiğiniz uzman';
    const unvan = anonimSerh || !profil?.unvan ? '' : ` (${profil.unvan})`;

    const payload = JSON.stringify({
      title:
        tur === 'begeni'
          ? `${yazar}${unvan} bir haberi beğendi`
          : `${yazar}${unvan} yeni uzman şerhi paylaştı`,
      body: haberBaslik || 'Takip ettiğiniz uzman yeni bir görüş yayınladı.',
      url: haberId ? `/haber/${haberId}` : '/',
    });

    const sonuc = await abonelereBildirimGonder({ supabase, abonelikler, payload });

    const hatalar = sonuc.hatalar || [];

    // Gönderim tamamen başarısız olduysa kilidi bırak; kullanıcı yeniden
    // deneyebilsin.
    if (sonuc.gonderilen === 0 && hatalar.length > 0) {
      SON_BILDIRIMLER.delete(bildirimAnahtari);
    }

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
