import { NextResponse } from 'next/server';
import { istemciAnahtari, hizSiniriAsildiMi } from '../../../../lib/hizSiniri';
import { getServiceSupabase } from '../../../../lib/supabase';
import { dogrulamaEpostasiGonder } from '../../../../lib/emailDogrulama';

export const dynamic = 'force-dynamic';

function metin(deger, enFazla) {
  return typeof deger === 'string' ? deger.trim().slice(0, enFazla) : '';
}

export async function POST(request) {
  const sinir = await hizSiniriAsildiMi('kayit:' + istemciAnahtari(request), { sinir: 5, pencereMs: 3600000 });
  if (sinir.asildi) return NextResponse.json({ error: 'Çok sık kayıt denemesi yapıldı. Daha sonra tekrar deneyin.' }, { status: 429 });

  try {
    const govde = await request.json();
    const email = metin(govde?.email, 254).toLowerCase();
    const password = typeof govde?.password === 'string' ? govde.password : '';
    const adSoyad = metin(govde?.ad_soyad, 100);
    const meslek = metin(govde?.meslek, 100);
    const unvan = metin(govde?.unvan, 100);
    const kurum = metin(govde?.kurum, 150);
    const uzmanlikAlanlari = Array.isArray(govde?.uzmanlik_alanlari)
      ? [...new Set(govde.uzmanlik_alanlari.map((x) => metin(x, 80)).filter(Boolean))].slice(0, 20)
      : [];

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: 'Geçerli bir e-posta adresi girin.' }, { status: 400 });
    if (password.length < 6 || password.length > 128) return NextResponse.json({ error: 'Şifre 6-128 karakter arasında olmalıdır.' }, { status: 400 });
    if (adSoyad.split(/\s+/).filter(Boolean).length < 2) return NextResponse.json({ error: 'Adınızı ve soyadınızı girin.' }, { status: 400 });

    const supabase = getServiceSupabase();
    const { data, error } = await supabase.auth.admin.createUser({
      email, password, email_confirm: true,
      user_metadata: {
        ad_soyad: adSoyad, full_name: adSoyad, name: adSoyad, display_name: adSoyad,
        meslek: meslek || null, unvan: unvan || null, kurum: kurum || null,
        uzmanlik_alanlari: uzmanlikAlanlari,
      },
    });
    if (error || !data?.user) {
      console.error('Kayıt oluşturma hatası:', error?.message || 'Kullanıcı oluşturulamadı.');
      return NextResponse.json({ error: 'Bu e-posta adresiyle kayıt oluşturulamadı. Adres zaten kayıtlıysa giriş yapın.' }, { status: 409 });
    }

    const mail = await dogrulamaEpostasiGonder(supabase, data.user);
    return NextResponse.json({ ok: true, verificationSent: mail.ok }, { status: 201 });
  } catch (error) {
    console.error('Kayıt API hatası:', error?.message || error);
    return NextResponse.json({ error: 'Hesap oluşturulurken bir hata oluştu.' }, { status: 500 });
  }
}
