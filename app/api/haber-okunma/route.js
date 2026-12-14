import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';
import { hizSiniriAsildiMi, sinirMesaji, istemciAnahtari } from '../../../lib/hizSiniri';

export const dynamic = 'force-dynamic';

const UUID_DESENI = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req) {
  try {
    const sinir = await hizSiniriAsildiMi(`haber-okunma:${istemciAnahtari(req)}`, {
      sinir: 30,
      pencereMs: 60 * 1000,
    });
    if (sinir.asildi) {
      return NextResponse.json({ error: sinirMesaji(sinir.kalanSaniye) }, { status: 429 });
    }

    const govde = await req.json().catch(() => ({}));
    const haberId = String(govde?.haberId || '').trim();
    if (!UUID_DESENI.test(haberId)) {
      return NextResponse.json({ error: 'Geçersiz haber.' }, { status: 400 });
    }

    const { data, error } = await getServiceSupabase().rpc('haber_okunma_arttir', {
      p_haber_id: haberId,
    });
    if (error) throw new Error(error.message);
    if (typeof data !== 'number') {
      return NextResponse.json({ error: 'Okunma sayısı güncellenemedi.' }, { status: 500 });
    }

    return NextResponse.json({ ok: true, okunmaSayisi: data });
  } catch (err) {
    console.error('Haber okunma sayacı güncellenemedi:', err);
    return NextResponse.json({ error: 'Okunma sayısı güncellenemedi.' }, { status: 500 });
  }
}
