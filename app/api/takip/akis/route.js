import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../../lib/supabase';
import { oturumKullanicisi } from '../../../../lib/yetki';

export const dynamic = 'force-dynamic';

/**
 * Oturum sahibinin takip ettiği kişiler ve onların yayınlanmış uzman
 * şerhlerinden oluşan akış. Okuma service role ile yapılır; böylece
 * tarayıcıdaki RLS / tablo izni sorunları akışı boşaltmaz.
 */
export async function GET(req) {
  try {
    const kullanici = await oturumKullanicisi(req);
    if (!kullanici) {
      return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
    }

    const supabase = getServiceSupabase();

    const { data: takipler, error: takipHatasi } = await supabase
      .from('takip_iliskileri')
      .select('takip_edilen_id')
      .eq('takip_eden_id', kullanici.id);

    if (takipHatasi) throw new Error(takipHatasi.message);

    const idler = [
      ...new Set((takipler || []).map((t) => t.takip_edilen_id).filter(Boolean)),
    ];

    if (idler.length === 0) {
      return NextResponse.json({ ok: true, kisiler: [], akis: [], sayilar: {} });
    }

    const [{ data: profiller }, { data: serhler }, { data: sayimlar }] = await Promise.all([
      supabase
        .from('profiller')
        .select('id, ad_soyad, meslek, unvan, kurum, uzmanlik_alanlari')
        .in('id', idler),
      supabase
        .from('kullanici_kayitlari')
        .select(
          'id, user_id, haber_id, kisisel_not, alinti_metni, yazar_adi, yazar_unvan, yazar_uzmanlik, updated_at, haberler(id, baslik, kategori, net_bilgi, created_at)'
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

    const sayilar = {};
    (sayimlar || []).forEach((satir) => {
      if (!satir.takip_edilen_id) return;
      sayilar[satir.takip_edilen_id] = (sayilar[satir.takip_edilen_id] || 0) + 1;
    });

    const profilMap = new Map((profiller || []).map((p) => [p.id, p]));
    const kisiler = idler.map(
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

    return NextResponse.json({ ok: true, kisiler, akis: serhler || [], sayilar });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Takip akışı okunamadı.' },
      { status: 500 }
    );
  }
}
