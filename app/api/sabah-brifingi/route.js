import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';
import { ortakBrifingOku, istanbulTarihAnahtari } from '../../../lib/sabahBrifingiOrtak';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = getServiceSupabase();
    const brifing = await ortakBrifingOku(supabase);
    if (!brifing?.metin || brifing.surum !== 2 || brifing.tarih !== istanbulTarihAnahtari()) {
      return NextResponse.json({
        error: 'Dünün brifingi yeni editoryal sürümle henüz oluşturulmadı. Günlük brifing görevi çalıştığında hazır olacak.',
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
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (error) {
    console.error('Ortak sabah brifingi okunamadı:', error?.message || error);
    return NextResponse.json({ error: 'Ortak sabah brifingi şu anda alınamıyor.' }, { status: 500 });
  }
}
