import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';
import { oturumKullanicisi } from '../../../lib/yetki';
import { abonelikKaydet, abonelikSil, gecerliAbonelikMi } from '../../../lib/bildirimler';
import { hizSiniriAsildiMi, sinirMesaji, istemciAnahtari } from '../../../lib/hizSiniri';

export const dynamic = 'force-dynamic';

// Misafir abonelikleri açıktır; kötüye kullanımı sınırlamak için IP başına
// dakikada en fazla 10 kayıt/silme isteği kabul edilir.
async function sinirAsildiMi(req, islem) {
  return hizSiniriAsildiMi(`bildirim-${islem}:${istemciAnahtari(req)}`, {
    sinir: 10,
    pencereMs: 60 * 1000,
  });
}

export async function POST(req) {
  try {
    const sinir = await sinirAsildiMi(req, 'kayit');
    if (sinir.asildi) {
      return NextResponse.json({ error: sinirMesaji(sinir.kalanSaniye) }, { status: 429 });
    }

    const { subscription } = await req.json();

    if (!gecerliAbonelikMi(subscription)) {
      return NextResponse.json({ error: 'Geçersiz cihaz aboneliği' }, { status: 400 });
    }

    // Kullanıcı kimliği artık istemciden değil, doğrulanmış oturumdan gelir.
    const kullanici = await oturumKullanicisi(req);
    const supabase = getServiceSupabase();
    const error = await abonelikKaydet(supabase, subscription, kullanici?.id ?? null);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, kisisel: Boolean(kullanici) });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Sunucu hatası' }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const sinir = await sinirAsildiMi(req, 'silme');
    if (sinir.asildi) {
      return NextResponse.json({ error: sinirMesaji(sinir.kalanSaniye) }, { status: 429 });
    }

    const { endpoint } = await req.json();

    if (!endpoint) {
      return NextResponse.json({ error: 'Endpoint eksik' }, { status: 400 });
    }

    const supabase = getServiceSupabase();
    const error = await abonelikSil(supabase, endpoint);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Sunucu hatası' }, { status: 500 });
  }
}
