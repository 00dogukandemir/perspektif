import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';
import { oturumKullanicisi } from '../../../lib/yetki';
import { hizSiniriAsildiMi, sinirMesaji } from '../../../lib/hizSiniri';
import { kisiselHaftalikAnalizUret } from '../../../lib/haftalikKisisel';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request) {
  const kullanici = await oturumKullanicisi(request);
  if (!kullanici) return NextResponse.json({ error: 'Kişisel haftalık analiz için giriş yapın.' }, { status: 401 });
  const sinir = await hizSiniriAsildiMi('haftalik-kisisel:' + kullanici.id, { sinir: 3, pencereMs: 24 * 60 * 60 * 1000 });
  if (sinir.asildi) return NextResponse.json({ error: sinirMesaji(sinir.kalanSaniye) }, { status: 429 });
  try {
    const sonuc = await kisiselHaftalikAnalizUret(getServiceSupabase(), kullanici.id);
    if (!sonuc.ok) return NextResponse.json({ error: sonuc.error }, { status: sonuc.status || 502 });
    return NextResponse.json({ ok: true, haftalik: sonuc.haftalik, kayitli: sonuc.kayitli });
  } catch (error) {
    console.error('Kişisel haftalık analiz hatası:', error?.message || error);
    return NextResponse.json({ error: 'Kişisel haftalık analiz şu anda oluşturulamıyor.' }, { status: 500 });
  }
}
