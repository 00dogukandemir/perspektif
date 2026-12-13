import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../../lib/supabase';
import { oturumKullanicisi } from '../../../../lib/yetki';
import { hizSiniriAsildiMi, sinirMesaji, istemciAnahtari } from '../../../../lib/hizSiniri';

export const dynamic = 'force-dynamic';

const ONAY_IFADESI = 'HESABIMI SİL';

/**
 * Kullanıcının tüm kişisel verilerini ve hesabını siler.
 *
 * Sıra: hız sınırı → oturum doğrulama → gövde doğrulama → veri temizliği
 * (SQL fonksiyonu) → avatar dosyaları → Auth hesabı. Herhangi bir adım
 * başarısız olursa Auth hesabı silinmez ve kullanıcıya hata döner.
 */
export async function POST(req) {
  try {
    // Hız sınırı: IP + (oturum doğrulanınca) kullanıcı kimliği.
    const ipSiniri = await hizSiniriAsildiMi(`hesap-sil-ip:${istemciAnahtari(req)}`, {
      sinir: 5,
      pencereMs: 10 * 60 * 1000,
    });
    if (ipSiniri.asildi) {
      return NextResponse.json({ error: sinirMesaji(ipSiniri.kalanSaniye) }, { status: 429 });
    }

    const kullanici = await oturumKullanicisi(req);
    if (!kullanici) {
      return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
    }

    const kullaniciSiniri = await hizSiniriAsildiMi(`hesap-sil:${kullanici.id}`, {
      sinir: 3,
      pencereMs: 10 * 60 * 1000,
    });
    if (kullaniciSiniri.asildi) {
      return NextResponse.json({ error: sinirMesaji(kullaniciSiniri.kalanSaniye) }, { status: 429 });
    }

    const govde = await req.json().catch(() => ({}));
    const onayIfadesi = String(govde?.onayIfadesi || '').trim();
    const email = String(govde?.email || '').trim().toLowerCase();

    if (onayIfadesi !== ONAY_IFADESI) {
      return NextResponse.json(
        { error: `Onay ifadesi tam olarak "${ONAY_IFADESI}" olmalıdır.` },
        { status: 400 }
      );
    }

    if (!email || email !== String(kullanici.email || '').trim().toLowerCase()) {
      return NextResponse.json(
        { error: 'E-posta adresi hesabın e-postasıyla eşleşmiyor.' },
        { status: 400 }
      );
    }

    const supabase = getServiceSupabase();

    // 1) Kişisel veriler (tek transaction, SQL fonksiyonu).
    const { error: rpcHata } = await supabase.rpc('hesap_sil', {
      p_user_id: kullanici.id,
    });
    if (rpcHata) {
      console.error('[hesap/sil] hesap_sil RPC hatası:', rpcHata.message);
      return NextResponse.json(
        {
          error:
            'Kişisel veriler silinemedi: ' +
            (rpcHata.message || 'Bilinmeyen hata') +
            '. Gerekli SQL migration çalıştırılmış olmalı.',
        },
        { status: 500 }
      );
    }

    // 2) Avatar dosyaları (yalnızca kullanıcının klasörü).
    try {
      const { data: dosyalar, error: listeHatasi } = await supabase.storage
        .from('avatarlar')
        .list(kullanici.id, { limit: 1000 });

      if (listeHatasi) throw listeHatasi;

      const yollar = (dosyalar || [])
        .filter((d) => d?.name)
        .map((d) => `${kullanici.id}/${d.name}`);

      if (yollar.length > 0) {
        const { error: silmeHatasi } = await supabase.storage
          .from('avatarlar')
          .remove(yollar);
        if (silmeHatasi) throw silmeHatasi;
      }
    } catch (storageHata) {
      console.error('[hesap/sil] Avatar silme hatası:', storageHata?.message || storageHata);
      return NextResponse.json(
        {
          error:
            'Avatar dosyaları silinemedi; hesap silme tamamlanmadı: ' +
            (storageHata?.message || 'Bilinmeyen hata'),
        },
        { status: 500 }
      );
    }

    // 3) Auth hesabı (en son).
    const { error: authHata } = await supabase.auth.admin.deleteUser(kullanici.id);
    if (authHata) {
      console.error('[hesap/sil] Auth silme hatası:', authHata.message);
      return NextResponse.json(
        {
          error:
            'Kişisel veriler silindi fakat hesap kapatılamadı: ' +
            (authHata.message || 'Bilinmeyen hata'),
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[hesap/sil] Beklenmeyen hata:', err?.message || err);
    return NextResponse.json(
      { error: err?.message || 'Hesap silinemedi.' },
      { status: 500 }
    );
  }
}
