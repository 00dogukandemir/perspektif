import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../../lib/supabase';
import { oturumKullanicisi } from '../../../../lib/yetki';
import { vapidHazirla } from '../../../../lib/webpush';

export const dynamic = 'force-dynamic';

/**
 * Oturum sahibinin takip ettiği kişiler ve onların yayınlanmış uzman
 * şerhlerinden oluşan akış. Ayrıca "beni kim takip ediyor ve kaçında
 * bildirim açık" bilgisini döndürür (bildirim teşhisi için).
 */
export async function GET(req) {
  try {
    const kullanici = await oturumKullanicisi(req);
    if (!kullanici) {
      return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
    }

    const supabase = getServiceSupabase();

    const [{ data: takipler, error: takipHatasi }, { data: beniTakipEdenler }] =
      await Promise.all([
        supabase
          .from('takip_iliskileri')
          .select('takip_edilen_id')
          .eq('takip_eden_id', kullanici.id),
        supabase
          .from('takip_iliskileri')
          .select('takip_eden_id')
          .eq('takip_edilen_id', kullanici.id),
      ]);

    if (takipHatasi) throw new Error(takipHatasi.message);

    const takipciIdleri = [
      ...new Set(
        (beniTakipEdenler || []).map((t) => t.takip_eden_id).filter(Boolean)
      ),
    ];

    // Yalnızca gerçekten gönderilebilir abonelikler sayılır: anahtarları boş
    // satırlar push gönderiminde 400 ile reddedilir, sayıya katılmamalı.
    let takipciAbonelik = 0;
    if (takipciIdleri.length > 0) {
      const { data: abonelikSatirlari } = await supabase
        .from('bildirim_abonelikleri')
        .select('id, p256dh, auth')
        .in('user_id', takipciIdleri)
        .then((sonuc) => sonuc)
        .catch(() => ({ data: [] }));

      takipciAbonelik = (abonelikSatirlari || []).filter(
        (a) => a.p256dh && a.auth
      ).length;
    }

    const vapid = vapidHazirla();
    const bildirimDurumu = {
      kisi: takipciIdleri.length,
      abonelik: takipciAbonelik,
      vapidHazir: vapid.ok,
      vapidHata: vapid.ok ? null : vapid.hata,
    };

    const idler = [
      ...new Set((takipler || []).map((t) => t.takip_edilen_id).filter(Boolean)),
    ];

    if (idler.length === 0) {
      return NextResponse.json({
        ok: true,
        kisiler: [],
        akis: [],
        sayilar: {},
        beniTakipEdenler: bildirimDurumu,
      });
    }

    const [{ data: profiller }, { data: serhler }, { data: sayimlar }] = await Promise.all([
      supabase
        .from('profiller_herkese_acik')
        .select('id, ad_soyad, meslek, unvan, kurum, uzmanlik_alanlari')
        .in('id', idler),
      // Kişisel not seçilmez: takipçi yalnızca yayınlanan şerhi görür.
      supabase
        .from('kullanici_kayitlari')
        .select(
          'id, user_id, haber_id, alinti_metni, yazar_adi, yazar_unvan, yazar_uzmanlik, anonim, updated_at, haberler(id, baslik, kategori, net_bilgi, created_at)'
        )
        .in('user_id', idler)
        .eq('herkese_acik', true)
        .order('updated_at', { ascending: false })
        .limit(40),
      supabase
        .from('takip_iliskileri')
        .select('takip_edilen_id')
        .in('takip_edilen_id', idler),
    ]);

    // Service role RLS'yi atladığından takip akışında da gizlilik
    // tercihlerini açıkça uygula. Anonim şerhler takip edilen hesaba bağlanmaz.
    const { data: gizlilikProfilleri, error: gizlilikHatasi } = await supabase
      .from('profiller')
      .select('id, gizli_profil, gizlilik')
      .in('id', idler);
    if (gizlilikHatasi) throw new Error(gizlilikHatasi.message);

    const gizlilikMap = new Map((gizlilikProfilleri || []).map((p) => [p.id, p]));
    const gorunurIdler = new Set(
      idler.filter((id) => {
        const profil = gizlilikMap.get(id);
        return Boolean(profil) && profil.gizli_profil !== true;
      })
    );

    const gorunurSerhler = (serhler || []).filter((serh) => {
      const profil = gizlilikMap.get(serh.user_id);
      return (
        gorunurIdler.has(serh.user_id) &&
        profil?.gizlilik?.serhler !== true &&
        serh.anonim !== true
      );
    });

    const sayilar = {};
    (sayimlar || []).forEach((satir) => {
      if (!satir.takip_edilen_id) return;
      sayilar[satir.takip_edilen_id] = (sayilar[satir.takip_edilen_id] || 0) + 1;
    });

    const profilMap = new Map((profiller || []).map((p) => [p.id, p]));
    const kisiler = idler.filter((id) => gorunurIdler.has(id)).map(
      (id) =>
        profilMap.get(id) || {
          id,
          ad_soyad: 'PERSPEKTİF Okuyucusu',
          meslek: '',
          unvan: '',
          kurum: '',
          uzmanlik_alanlari: [],
        }
    );

    return NextResponse.json({
      ok: true,
      kisiler,
      akis: gorunurSerhler,
      sayilar,
      beniTakipEdenler: bildirimDurumu,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Takip akışı okunamadı.' },
      { status: 500 }
    );
  }
}