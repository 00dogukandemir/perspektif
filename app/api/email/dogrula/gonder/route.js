import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../../../lib/supabase';
import { oturumKullanicisi } from '../../../../../lib/yetki';
import { hizSiniriAsildiMi, sinirMesaji } from '../../../../../lib/hizSiniri';
import { dogrulamaEpostasiGonder } from '../../../../../lib/emailDogrulama';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  const kullanici = await oturumKullanicisi(request);
  if (!kullanici) return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });

  const sinir = await hizSiniriAsildiMi('eposta-dogrulama:' + kullanici.id, { sinir: 3, pencereMs: 3600000 });
  if (sinir.asildi) return NextResponse.json({ error: sinirMesaji(sinir.kalanSaniye) }, { status: 429 });

  try {
    const supabase = getServiceSupabase();
    const { data: profil, error } = await supabase.from('profiller')
      .select('email_dogrulandi').eq('id', kullanici.id).maybeSingle();
    if (error) throw error;
    if (profil?.email_dogrulandi === true) return NextResponse.json({ ok: true, alreadyVerified: true });

    const sonuc = await dogrulamaEpostasiGonder(supabase, kullanici);
    if (!sonuc.ok) return NextResponse.json({ error: sonuc.hata }, { status: 503 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Doğrulama e-postası hatası:', error?.message || error);
    return NextResponse.json({ error: 'Doğrulama e-postası gönderilemedi.' }, { status: 500 });
  }
}
