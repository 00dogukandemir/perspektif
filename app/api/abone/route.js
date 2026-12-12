import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';
import { oturumKullanicisi } from '../../../lib/yetki';
import { abonelikKaydet, gecerliAbonelikMi } from '../../../lib/bildirimler';
import { hizSiniriAsildiMi, sinirMesaji, istemciAnahtari } from '../../../lib/hizSiniri';

export const dynamic = 'force-dynamic';

// Geriye dönük uyumluluk uç noktası.
// Eskiden ayrı `aboneler` tablosuna yazıyordu; artık tüm abonelikler
// `/api/bildirim` ile aynı `bildirim_abonelikleri` tablosunda tutulur.
export async function POST(request) {
  try {
    const sinir = await hizSiniriAsildiMi(`abone-eski:${istemciAnahtari(request)}`, {
      sinir: 10,
      pencereMs: 60 * 1000,
    });
    if (sinir.asildi) {
      return NextResponse.json({ error: sinirMesaji(sinir.kalanSaniye) }, { status: 429 });
    }

    const govde = await request.json().catch(() => ({}));
    const subscription = govde.subscription || govde;

    if (!gecerliAbonelikMi(subscription)) {
      return NextResponse.json({ error: 'Geçersiz cihaz aboneliği' }, { status: 400 });
    }

    const kullanici = await oturumKullanicisi(request);
    const supabase = getServiceSupabase();
    const error = await abonelikKaydet(supabase, subscription, kullanici?.id ?? null);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Sunucu hatası' }, { status: 500 });
  }
}
