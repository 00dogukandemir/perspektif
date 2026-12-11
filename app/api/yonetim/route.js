import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';
import { oturumKullanicisi } from '../../../lib/yetki';

export const dynamic = 'force-dynamic';

const UUID_DESENI = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ROLLER = ['okuyucu', 'uzman', 'admin'];
const KURULUM_UYARISI =
  'Yönetim tabloları hazır değil. supabase/yonetim.sql dosyasını Supabase SQL Editor içinde çalıştırın.';

async function yoneticiProfili(supabase, userId) {
  const { data, error } = await supabase
    .from('profiller')
    .select('id, rol')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw new Error(KURULUM_UYARISI);
  return data || null;
}

async function yoneticiMiMi(req) {
  const kullanici = await oturumKullanicisi(req);
  if (!kullanici) return { hata: NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 }) };

  const supabase = getServiceSupabase();
  const profil = await yoneticiProfili(supabase, kullanici.id);
  if (!profil || profil.rol !== 'admin') {
    return {
      hata: NextResponse.json(
        { error: 'Bu alan yalnızca yöneticilere açıktır.' },
        { status: 403 }
      ),
    };
  }

  return { kullanici, supabase };
}

export async function GET(req) {
  try {
    const sonuc = await yoneticiMiMi(req);
    if (sonuc.hata) return sonuc.hata;
    const { supabase } = sonuc;

    const [profiller, serhler, yorumlar, haberler, ayarlar, enCokOkunanRes] = await Promise.all([
      supabase
        .from('profiller')
        .select('id, ad_soyad, unvan, kurum, meslek, onayli, rol, created_at')
        .order('created_at', { ascending: false })
        .limit(300),
      supabase.from('kullanici_kayitlari').select('id', { count: 'exact', head: true }).eq('herkese_acik', true),
      supabase.from('haber_yorumlari').select('id', { count: 'exact', head: true }),
      supabase.from('haberler').select('id', { count: 'exact', head: true }),
      supabase.from('site_ayarlari').select('anahtar, deger'),
      supabase.from('haberler').select('id, baslik, kategori, okunma_sayisi, created_at').order('okunma_sayisi', { ascending: false }).limit(10),
    ]);

    if (profiller.error) throw new Error(KURULUM_UYARISI);

    const liste = profiller.data || [];
    const ayarListesi = ayarlar.error ? [] : ayarlar.data || [];

    return NextResponse.json({
      ok: true,
      profiller: liste,
      duyuru: ayarListesi.find((a) => a.anahtar === 'duyuru')?.deger || '',
      enCokOkunan: (enCokOkunanRes?.data || []).map((h) => h),
      istatistik: {
        profil: liste.length,
        onayli: liste.filter((p) => p.onayli).length,
        bekleyen: liste.filter((p) => !p.onayli && p.meslek === 'Akademisyen').length,
        serh: serhler.count || 0,
        yorum: yorumlar.count || 0,
        haber: haberler.count || 0,
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Yönetim verisi okunamadı.' }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    const sonuc = await yoneticiMiMi(req);
    if (sonuc.hata) return sonuc.hata;
    const { supabase, kullanici } = sonuc;
    const govde = await req.json().catch(() => ({}));

    // Duyuru şeridi (boş metin şeridi kapatır).
    if (typeof govde.duyuru === 'string') {
      const deger = govde.duyuru.trim().slice(0, 280);
      const { error } = await supabase
        .from('site_ayarlari')
        .upsert(
          { anahtar: 'duyuru', deger, guncellendi: new Date().toISOString() },
          { onConflict: 'anahtar' }
        );
      if (error) throw new Error(KURULUM_UYARISI);
      return NextResponse.json({ ok: true, duyuru: deger });
    }

    if (!UUID_DESENI.test(String(govde.id || ''))) {
      return NextResponse.json({ error: 'Geçersiz profil.' }, { status: 400 });
    }

    const guncelleme = {};

    if (typeof govde.onayli === 'boolean') {
      guncelleme.onayli = govde.onayli;
      if (govde.onayli) guncelleme.rol = 'uzman';
    }

    if (govde.rol) {
      if (!ROLLER.includes(govde.rol)) {
        return NextResponse.json({ error: 'Geçersiz rol.' }, { status: 400 });
      }
      if (govde.id === kullanici.id && govde.rol !== 'admin') {
        return NextResponse.json(
          { error: 'Kendi yönetici yetkinizi kaldıramazsınız.' },
          { status: 400 }
        );
      }
      guncelleme.rol = govde.rol;
      if (govde.rol === 'admin') guncelleme.onayli = true;
    }

    if (Object.keys(guncelleme).length === 0) {
      return NextResponse.json({ error: 'Güncellenecek alan yok.' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('profiller')
      .update(guncelleme)
      .eq('id', govde.id)
      .select('id, ad_soyad, unvan, kurum, meslek, onayli, rol, created_at')
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return NextResponse.json({ error: 'Profil bulunamadı.' }, { status: 404 });

    return NextResponse.json({ ok: true, profil: data });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Güncelleme yapılamadı.' }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const sonuc = await yoneticiMiMi(req);
    if (sonuc.hata) return sonuc.hata;
    const { supabase } = sonuc;
    const govde = await req.json().catch(() => ({}));
    const haberId = String(govde?.haberId || '');
    if (!UUID_DESENI.test(haberId)) {
      return NextResponse.json({ error: 'Geçersiz haber.' }, { status: 400 });
    }
    const { error } = await supabase.from('haberler').delete().eq('id', haberId);
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Haber silinemedi.' }, { status: 500 });
  }
}
