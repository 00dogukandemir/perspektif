import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';
import { ortakBrifingOku } from '../../../lib/sabahBrifingiOrtak';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = getServiceSupabase();
    const brifing = await ortakBrifingOku(supabase);
    if (!brifing?.metin) {
      return NextResponse.json({
        error: 'Ortak sabah brifingi henüz hazırlanmadı. Her gün Türkiye saatiyle 09.00’da yayınlanır.',
      }, { status: 404 });
    }

    return NextResponse.json({
      metin: brifing.metin,
      tarih: brifing.kapsamTarihi || brifing.tarih,
      yayinTarihi: brifing.tarih,
      haberSayisi: brifing.haberSayisi || 0,
      kisisellestirildi: false,
      sesDurumu: brifing.sesDurumu || 'bekliyor',
      sesSaglayici: brifing.sesSaglayici || null,
    }, {
      headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' },
    });
  } catch (error) {
    console.error('Ortak sabah brifingi okunamadı:', error?.message || error);
    return NextResponse.json({ error: 'Ortak sabah brifingi şu anda alınamıyor.' }, { status: 500 });
  }
}
