import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';
import { oturumKullanicisi } from '../../../lib/yetki';

export const dynamic = 'force-dynamic';

const UUID_DESENI = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Takip listesi, takipçi sayıları ve takip edilen uzmanların şerh düştüğü
 * haberler. Tarayıcı tarafındaki RLS / tablo izni sorunları takibi
 * bozmasın diye bu okuma service role ile sunucuda yapılır.
 */
async function durumPayload(supabase, userId) {
  const { data, error } = await supabase
    .from('takip_iliskileri')
    .select('takip_eden_id, takip_edilen_id');

  if (error) throw new Error(error.message);

  const sayilar = {};
  const takipEdilenIdler = [];

  (data || []).forEach((satir) => {
    const hedef = satir.takip_edilen_id;
    if (!hedef) return;
    sayilar[hedef] = (sayilar[hedef] || 0) + 1;
    if (satir.takip_eden_id === userId) takipEdilenIdler.push(hedef);
  });

  let serhliHaberIdler = [];
  if (takipEdilenIdler.length > 0) {
    const { data: serhler } = await supabase
      .from('kullanici_kayitlari')
      .select('haber_id')
      .in('user_id', takipEdilenIdler)
      .eq('herkese_acik', true);
    serhliHaberIdler = [
      ...new Set((serhler || []).map((s) => s.haber_id).filter(Boolean)),
    ];
  }

  return { takipEdilenIdler, sayilar, serhliHaberIdler };
}

export async function GET(req) {
  try {
    const kullanici = await oturumKullanicisi(req);
    if (!kullanici) {
      return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
    }

    const supabase = getServiceSupabase();
    const payload = await durumPayload(supabase, kullanici.id);
    return NextResponse.json({ ok: true, ...payload });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Takip listesi okunamadı.' },
      { status: 500 }
    );
  }
}

export async function POST(req) {
  try {
    const kullanici = await oturumKullanicisi(req);
    if (!kullanici) {
      return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
    }

    const { hedefUserId, takip } = await req.json();

    if (!UUID_DESENI.test(String(hedefUserId || ''))) {
      return NextResponse.json({ error: 'Geçersiz kullanıcı.' }, { status: 400 });
    }
    if (hedefUserId === kullanici.id) {
      return NextResponse.json(
        { error: 'Kendinizi takip edemezsiniz.' },
        { status: 400 }
      );
    }

    const supabase = getServiceSupabase();

    if (takip === false) {
      const { error } = await supabase
        .from('takip_iliskileri')
        .delete()
        .eq('takip_eden_id', kullanici.id)
        .eq('takip_edilen_id', hedefUserId);
      if (error) throw new Error(error.message);
    } else {
      // Zaten takip ediliyorsa ikinci kez eklemeyelim (unique kısıtına da
      // bağlı kalmadan güvenli davranış).
      const { data: mevcut, error: okumaHatasi } = await supabase
        .from('takip_iliskileri')
        .select('takip_eden_id')
        .eq('takip_eden_id', kullanici.id)
        .eq('takip_edilen_id', hedefUserId)
        .maybeSingle();

      if (okumaHatasi) throw new Error(okumaHatasi.message);

      if (!mevcut) {
        const { error } = await supabase
          .from('takip_iliskileri')
          .insert({ takip_eden_id: kullanici.id, takip_edilen_id: hedefUserId });
        if (error) throw new Error(error.message);
      }
    }

    const payload = await durumPayload(supabase, kullanici.id);
    return NextResponse.json({ ok: true, ...payload });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Takip güncellenemedi.' },
      { status: 500 }
    );
  }
}
