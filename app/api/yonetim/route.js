import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';
import { oturumKullanicisi } from '../../../lib/yetki';

export const dynamic = 'force-dynamic';

const UUID_DESENI = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ROLLER = ['okuyucu', 'uzman', 'admin'];
const BAN_SURELERI = new Set(['24h', '168h', '720h', '876000h']);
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

async function hedefProfiliKontrolEt(supabase, hedefId, yoneticiId) {
  if (!UUID_DESENI.test(String(hedefId || ''))) {
    return { hata: NextResponse.json({ error: 'Geçersiz kullanıcı.' }, { status: 400 }) };
  }
  if (hedefId === yoneticiId) {
    return { hata: NextResponse.json({ error: 'Bu işlemi kendi hesabınıza uygulayamazsınız.' }, { status: 400 }) };
  }
  const { data, error } = await supabase
    .from('profiller')
    .select('id, rol, yorum_engelli, banli, ban_bitis')
    .eq('id', hedefId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return { hata: NextResponse.json({ error: 'Kullanıcı profili bulunamadı.' }, { status: 404 }) };
  if (data.rol === 'admin') {
    return { hata: NextResponse.json({ error: 'Yönetici hesapları bu ekrandan kısıtlanamaz veya silinemez. Önce yönetici rolünü kaldırın.' }, { status: 400 }) };
  }
  return { profil: data };
}

export async function GET(req) {
  try {
    const sonuc = await yoneticiMiMi(req);
    if (sonuc.hata) return sonuc.hata;
    const { supabase, kullanici } = sonuc;

    if (new URL(req.url).searchParams.get('icerik') === 'oneriler') {
      const [oneriler, duzeltmeler] = await Promise.all([
        supabase.from('kaynak_onerileri').select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from('haber_duzeltme_onerileri').select('*').order('created_at', { ascending: false }).limit(50),
      ]);
      if (oneriler.error) throw new Error('Kaynak önerileri okunamadı: ' + oneriler.error.message);
      if (duzeltmeler.error) throw new Error('Düzeltme önerileri okunamadı: ' + duzeltmeler.error.message);
      return NextResponse.json({ ok: true, oneriler: oneriler.data || [], duzeltmeler: duzeltmeler.data || [] });
    }

    const [profiller, serhler, yorumlar, haberler, ayarlar, enCokOkunanRes, authUsers] = await Promise.all([
      supabase
        .from('profiller')
        .select('id, ad_soyad, unvan, kurum, meslek, onayli, rol, created_at, yorum_engelli, banli, ban_bitis, ban_sebebi')
        .order('created_at', { ascending: false })
        .limit(1000),
      supabase.from('kullanici_kayitlari').select('id', { count: 'exact', head: true }).eq('herkese_acik', true),
      supabase.from('haber_yorumlari').select('id', { count: 'exact', head: true }),
      supabase.from('haberler').select('id', { count: 'exact', head: true }),
      supabase.from('site_ayarlari').select('anahtar, deger'),
      supabase.from('haberler').select('id, baslik, kategori, okunma_sayisi, created_at').order('okunma_sayisi', { ascending: false }).limit(10),
      supabase.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    ]);

    if (profiller.error) throw new Error(KURULUM_UYARISI);
    if (authUsers.error) throw new Error('Auth kullanıcıları okunamadı: ' + authUsers.error.message);

    const profilHaritasi = new Map((profiller.data || []).map((p) => [p.id, p]));
    const authKullanicilari = authUsers.data?.users || [];

    // Eski e-posta hesaplarında Supabase panelinin kullandığı ad metadata alanlarını tamamla.
    await Promise.all(authKullanicilari.map(async (u) => {
      const profil = profilHaritasi.get(u.id) || {};
      const meta = u.user_metadata || {};
      const ad = profil.ad_soyad || meta.ad_soyad || meta.full_name || meta.name || meta.display_name || (u.email ? u.email.split('@')[0] : '');
      if (!ad || (meta.ad_soyad && meta.full_name && meta.name && meta.display_name)) return;
      const { data, error } = await supabase.auth.admin.updateUserById(u.id, {
        user_metadata: {
          ...meta,
          ad_soyad: meta.ad_soyad || ad,
          full_name: meta.full_name || ad,
          name: meta.name || ad,
          display_name: meta.display_name || ad,
        },
      });
      if (!error && data?.user) Object.assign(u, data.user);
    }));

    const liste = authKullanicilari.map((u) => {
      const profil = profilHaritasi.get(u.id) || {};
      const meta = u.user_metadata || {};
      return {
        id: u.id,
        ad_soyad: profil.ad_soyad || meta.ad_soyad || meta.full_name || meta.name || meta.display_name || (u.email ? u.email.split('@')[0] : 'Okuyucu'),
        email: u.email || '',
        provider: u.app_metadata?.provider || u.identities?.[0]?.provider || 'email',
        display_name: meta.display_name || meta.full_name || meta.name || '',
        unvan: profil.unvan || meta.unvan || '',
        kurum: profil.kurum || meta.kurum || '',
        meslek: profil.meslek || meta.meslek || '',
        onayli: profil.onayli === true,
        rol: profil.rol || 'okuyucu',
        created_at: profil.created_at || u.created_at,
        yorum_engelli: profil.yorum_engelli === true,
        banli: profil.banli === true && (!profil.ban_bitis || new Date(profil.ban_bitis).getTime() > Date.now()),
        ban_bitis: profil.ban_bitis || null,
        ban_sebebi: profil.ban_sebebi || '',
        auth_banned_until: u.banned_until || null,
        profil_eksik: !profil.id,
      };
    }).sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));

    const ayarListesi = ayarlar.error ? [] : ayarlar.data || [];

    return NextResponse.json({
      ok: true,
      currentUserId: kullanici.id,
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

    if (govde.action === 'yorum_engeli' || govde.action === 'ban' || govde.action === 'unban') {
      const kontrol = await hedefProfiliKontrolEt(supabase, govde.id, kullanici.id);
      if (kontrol.hata) return kontrol.hata;

      if (govde.action === 'yorum_engeli') {
        if (typeof govde.enabled !== 'boolean') {
          return NextResponse.json({ error: 'Yorum kısıtlaması için geçerli bir değer gerekli.' }, { status: 400 });
        }
        const { data, error } = await supabase
          .from('profiller')
          .update({ yorum_engelli: govde.enabled })
          .eq('id', govde.id)
          .select('id, yorum_engelli, banli, ban_bitis, ban_sebebi')
          .single();
        if (error) throw new Error(error.message);
        return NextResponse.json({ ok: true, profil: data });
      }

      if (govde.action === 'ban') {
        const sure = BAN_SURELERI.has(govde.duration) ? govde.duration : '168h';
        const sebep = String(govde.reason || '').trim().slice(0, 500);
        const bitis = sure === '876000h' ? null : new Date(Date.now() + Number.parseInt(sure, 10) * 60 * 60 * 1000).toISOString();

        const { error: profilHatasi } = await supabase
          .from('profiller')
          .update({ banli: true, ban_bitis: bitis, ban_sebebi: sebep || null })
          .eq('id', govde.id);
        if (profilHatasi) throw new Error(profilHatasi.message);

        const { error: oturumHatasi } = await supabase.rpc('perspektif_kullanici_oturumlarini_sonlandir', { p_user_id: govde.id });
        if (oturumHatasi) {
          await supabase.from('profiller').update({ banli: false, ban_bitis: null, ban_sebebi: null }).eq('id', govde.id);
          throw new Error('Kullanıcı oturumları sonlandırılamadı: ' + oturumHatasi.message);
        }

        const { error: authHatasi } = await supabase.auth.admin.updateUserById(govde.id, { ban_duration: sure });
        if (authHatasi) {
          await supabase.from('profiller').update({ banli: false, ban_bitis: null, ban_sebebi: null }).eq('id', govde.id);
          throw new Error('Hesap engeli Auth tarafında uygulanamadı: ' + authHatasi.message);
        }

        const { data } = await supabase.from('profiller')
          .select('id, yorum_engelli, banli, ban_bitis, ban_sebebi')
          .eq('id', govde.id).single();
        return NextResponse.json({ ok: true, profil: data });
      }

      const { error: authHatasi } = await supabase.auth.admin.updateUserById(govde.id, { ban_duration: '0s' });
      if (authHatasi) throw new Error('Hesap engeli kaldırılamadı: ' + authHatasi.message);
      const { data, error } = await supabase
        .from('profiller')
        .update({ banli: false, ban_bitis: null, ban_sebebi: null })
        .eq('id', govde.id)
        .select('id, yorum_engelli, banli, ban_bitis, ban_sebebi')
        .single();
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true, profil: data });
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
      .select('id, ad_soyad, unvan, kurum, meslek, onayli, rol, created_at, yorum_engelli, banli, ban_bitis, ban_sebebi')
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
    const { supabase, kullanici } = sonuc;
    const govde = await req.json().catch(() => ({}));

    if (govde.userId) {
      const kontrol = await hedefProfiliKontrolEt(supabase, govde.userId, kullanici.id);
      if (kontrol.hata) return kontrol.hata;
      const { error: oturumHatasi } = await supabase.rpc('perspektif_kullanici_oturumlarini_sonlandir', { p_user_id: govde.userId });
      if (oturumHatasi) throw new Error('Kullanıcı oturumları sonlandırılamadı: ' + oturumHatasi.message);
      const { error } = await supabase.auth.admin.deleteUser(govde.userId);
      if (error) throw new Error('Auth hesabı silinemedi: ' + error.message);
      return NextResponse.json({ ok: true, userId: govde.userId });
    }

    const haberId = String(govde?.haberId || '');
    if (!UUID_DESENI.test(haberId)) {
      return NextResponse.json({ error: 'Geçersiz haber.' }, { status: 400 });
    }
    const { error } = await supabase.from('haberler').delete().eq('id', haberId);
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'İşlem tamamlanamadı.' }, { status: 500 });
  }
}
