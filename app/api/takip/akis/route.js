import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../../lib/supabase';
import { oturumKullanicisi } from '../../../../lib/yetki';
import { vapidHazirla } from '../../../../lib/webpush';
import { haberOneriProfiliOlustur, haberOneriSkoru, haberOneriKonuAnahtari } from '../../../../lib/haberOnerileri';

export const dynamic = 'force-dynamic';

const HABER_SECIMI = 'id, baslik, kategori, konu_ekseni, net_bilgi, created_at, onem_puani, kilit_aktorler';

const AKADEMIK_UNVANLAR = new Set(['Prof. Dr.', 'Doç. Dr.', 'Dr. Öğr. Üyesi', 'Öğr. Gör.', 'Arş. Gör.']);

function uzmanMi(profil) {
  const akademikKimlik = profil?.meslek === 'Akademisyen' || AKADEMIK_UNVANLAR.has(profil?.unvan);
  return profil?.rol === 'uzman' || profil?.rol === 'admin' || (profil?.onayli === true && akademikKimlik);
}

function onerileriHazirla(haberler, ilgiProfili, uzmanliklar, dislananIdler) {
  const adaylar = (haberler || []).filter((h) => h?.id && !dislananIdler.has(String(h.id)));
  const puanli = adaylar
    .map((haber) => ({ haber, ...haberOneriSkoru(haber, ilgiProfili, uzmanliklar) }))
    .filter((x) => x.oneriliyor)
    .sort((a, b) => b.puan - a.puan || (b.haber.onem_puani || 0) - (a.haber.onem_puani || 0) || new Date(b.haber.created_at) - new Date(a.haber.created_at));

  const secilen = [];
  const konuSayilari = new Map();
  const ekle = (haber, nedenler, kisisel) => {
    const konu = haberOneriKonuAnahtari(haber) || 'genel';
    if ((konuSayilari.get(konu) || 0) >= 2) return false;
    secilen.push({ ...haber, nedenler, kisiselOneri: kisisel });
    konuSayilari.set(konu, (konuSayilari.get(konu) || 0) + 1);
    return true;
  };

  puanli.forEach((x) => {
    if (secilen.length < 8) ekle(x.haber, x.nedenler, true);
  });

  // Henüz yeterli etkileşim geçmişi olmayan kullanıcıyı boş bırakma:
  // kişiselleştirme sinyali yoksa önem ve konu çeşitliliğiyle editoryal keşif sun.
  if (secilen.length < 6) {
    adaylar
      .filter((h) => (Number(h.onem_puani) || 0) >= 7)
      .sort((a, b) => (b.onem_puani || 0) - (a.onem_puani || 0) || new Date(b.created_at) - new Date(a.created_at))
      .forEach((haber) => {
        if (secilen.length < 6) ekle(haber, ['Gündemin öne çıkan başlığı'], false);
      });
  }

  return secilen;
}

export async function GET(req) {
  try {
    const kullanici = await oturumKullanicisi(req);
    if (!kullanici) {
      return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
    }

    const supabase = getServiceSupabase();
    const [{ data: takipler, error: takipHatasi }, { data: beniTakipEdenler }] = await Promise.all([
      supabase.from('takip_iliskileri').select('takip_edilen_id').eq('takip_eden_id', kullanici.id),
      supabase.from('takip_iliskileri').select('takip_eden_id').eq('takip_edilen_id', kullanici.id),
    ]);
    if (takipHatasi) throw new Error(takipHatasi.message);

    const idler = [...new Set((takipler || []).map((t) => t.takip_edilen_id).filter(Boolean))];
    const takipciIdleri = [...new Set((beniTakipEdenler || []).map((t) => t.takip_eden_id).filter(Boolean))];

    let takipciAbonelik = 0;
    if (takipciIdleri.length > 0) {
      const { data: abonelikSatirlari } = await supabase
        .from('bildirim_abonelikleri')
        .select('id, p256dh, auth')
        .in('user_id', takipciIdleri);
      takipciAbonelik = (abonelikSatirlari || []).filter((a) => a.p256dh && a.auth).length;
    }

    const vapid = vapidHazirla();
    const bildirimDurumu = {
      kisi: takipciIdleri.length,
      abonelik: takipciAbonelik,
      vapidHazir: vapid.ok,
      vapidHata: vapid.ok ? null : vapid.hata,
    };

    // Kişisel öneriler takip edilen kişi olmasa da üretilir.
    const [{ data: kendiBegenileri }, { data: kendiKayitlari }, { data: kendiProfili }, { data: sonHaberler }, { data: bildirimTercihleri }] = await Promise.all([
      supabase.from('haber_begenileri').select('haber_id').eq('user_id', kullanici.id).limit(300),
      supabase.from('kullanici_kayitlari').select('haber_id, kayitli, okundu, kisisel_not').eq('user_id', kullanici.id).limit(500),
      supabase.from('profiller').select('uzmanlik_alanlari').eq('id', kullanici.id).maybeSingle(),
      supabase.from('haberler').select(HABER_SECIMI).gte('onem_puani', 7).order('created_at', { ascending: false }).limit(120),
      supabase.from('bildirim_tercihleri').select('konular, aktorler').eq('user_id', kullanici.id).maybeSingle(),
    ]);

    const begenilenIdler = (kendiBegenileri || []).map((x) => x.haber_id).filter(Boolean);
    const kayitliIdler = (kendiKayitlari || [])
      .filter((x) => x.kayitli || String(x.kisisel_not || '').trim())
      .map((x) => x.haber_id).filter(Boolean);
    const okunanIdler = (kendiKayitlari || []).filter((x) => x.okundu).map((x) => x.haber_id).filter(Boolean);
    const ilgiIdleri = [...new Set([...begenilenIdler, ...kayitliIdler])];
    const dislananIdler = new Set([...ilgiIdleri, ...okunanIdler].map(String));

    let ilgiHaberleri = [];
    if (ilgiIdleri.length > 0) {
      const { data } = await supabase.from('haberler').select(HABER_SECIMI).in('id', ilgiIdleri.slice(0, 300));
      ilgiHaberleri = data || [];
    }
    const ilgiProfili = haberOneriProfiliOlustur(ilgiHaberleri, ilgiIdleri, bildirimTercihleri?.konular || []);
    const oneriler = onerileriHazirla(
      sonHaberler || [],
      ilgiProfili,
      kendiProfili?.uzmanlik_alanlari || [],
      dislananIdler
    );

    if (idler.length === 0) {
      return NextResponse.json({
        ok: true,
        kisiler: [],
        akis: [],
        oneriler,
        sayilar: {},
        beniTakipEdenler: bildirimDurumu,
      });
    }

    const [{ data: profiller, error: profilHatasi }, { data: serhler }, { data: begeniler }, { data: yorumlar }, { data: sayimlar }] = await Promise.all([
      supabase.from('profiller')
        .select('id, ad_soyad, avatar_url, meslek, unvan, kurum, uzmanlik_alanlari, rol, onayli, gizli_profil, gizlilik')
        .in('id', idler),
      supabase.from('kullanici_kayitlari')
        .select(`id, user_id, haber_id, kisisel_not, alinti_metni, yazar_adi, yazar_unvan, yazar_uzmanlik, anonim, updated_at, haberler(${HABER_SECIMI})`)
        .in('user_id', idler)
        .eq('herkese_acik', true)
        .order('updated_at', { ascending: false })
        .limit(60),
      supabase.from('haber_begenileri')
        .select(`id, user_id, haber_id, created_at, haberler(${HABER_SECIMI})`)
        .in('user_id', idler)
        .order('created_at', { ascending: false })
        .limit(80),
      supabase.from('haber_yorumlari')
        .select(`id, user_id, haber_id, yazar_adi, yorum, created_at, haberler(${HABER_SECIMI})`)
        .in('user_id', idler)
        .order('created_at', { ascending: false })
        .limit(80),
      supabase.from('takip_iliskileri').select('takip_edilen_id').in('takip_edilen_id', idler),
    ]);
    if (profilHatasi) throw new Error(profilHatasi.message);

    const profilMap = new Map((profiller || []).map((p) => [p.id, p]));
    const gorunurIdler = new Set(idler.filter((id) => {
      const profil = profilMap.get(id);
      return Boolean(profil) && profil.gizli_profil !== true;
    }));

    const kisiler = idler.filter((id) => gorunurIdler.has(id)).map((id) => {
      const profil = profilMap.get(id);
      return {
        id,
        ad_soyad: profil.ad_soyad || 'PERSPEKTİF Okuyucusu',
        avatar_url: profil.gizlilik?.avatar === true ? null : profil.avatar_url || null,
        meslek: profil.gizlilik?.meslek === true ? '' : profil.meslek || '',
        unvan: profil.gizlilik?.meslek === true ? '' : profil.unvan || '',
        kurum: profil.gizlilik?.kurum === true ? '' : profil.kurum || '',
        uzmanlik_alanlari: profil.gizlilik?.uzmanliklar === true ? [] : profil.uzmanlik_alanlari || [],
        uzman: uzmanMi(profil),
      };
    });

    const akis = [];
    (serhler || []).forEach((serh) => {
      const profil = profilMap.get(serh.user_id);
      if (!gorunurIdler.has(serh.user_id) || !serh.haberler || serh.anonim === true) return;
      if (profil?.gizlilik?.serhler === true || profil?.gizlilik?.gonderiler === true) return;
      akis.push({
        id: `serh-${serh.id}`,
        tip: 'serh',
        user_id: serh.user_id,
        created_at: serh.updated_at,
        haberler: serh.haberler,
        alinti_metni: serh.alinti_metni || '',
        kisisel_not: serh.kisisel_not || '',
        profil: {
          ad_soyad: serh.yazar_adi || profil.ad_soyad,
          avatar_url: profil.gizlilik?.avatar === true ? null : profil.avatar_url,
          unvan: profil.gizlilik?.meslek === true ? '' : serh.yazar_unvan || profil.unvan,
        },
        uzman: uzmanMi(profil),
      });
    });

    (begeniler || []).forEach((b) => {
      const profil = profilMap.get(b.user_id);
      if (!gorunurIdler.has(b.user_id) || !b.haberler) return;
      if (profil?.gizlilik?.begeniler === true || profil?.gizlilik?.gonderiler === true) return;
      akis.push({
        id: `begeni-${b.id}`,
        tip: 'begeni',
        user_id: b.user_id,
        created_at: b.created_at,
        haberler: b.haberler,
        profil: {
          ad_soyad: profil.ad_soyad,
          avatar_url: profil.gizlilik?.avatar === true ? null : profil.avatar_url,
          unvan: profil.gizlilik?.meslek === true ? '' : profil.unvan,
        },
        uzman: uzmanMi(profil),
      });
    });

    (yorumlar || []).forEach((y) => {
      const profil = profilMap.get(y.user_id);
      if (!gorunurIdler.has(y.user_id) || !y.haberler) return;
      if (profil?.gizlilik?.yorumlar === true || profil?.gizlilik?.gonderiler === true) return;
      akis.push({
        id: `yorum-${y.id}`,
        tip: 'yorum',
        user_id: y.user_id,
        created_at: y.created_at,
        haberler: y.haberler,
        yorum: y.yorum,
        profil: {
          ad_soyad: profil.ad_soyad,
          avatar_url: profil.gizlilik?.avatar === true ? null : profil.avatar_url,
          unvan: profil.gizlilik?.meslek === true ? '' : profil.unvan,
        },
        uzman: uzmanMi(profil),
      });
    });

    // Uzmanların yayınlanmış şerhleri ve etkileşimleri hafif bir görünürlük
    // önceliği alır; akışın geri kalanı yine zamana göre akar.
    akis.sort((a, b) => {
      const oncelikA = new Date(a.created_at || 0).getTime() + (a.uzman ? 12 * 60 * 1000 : 0) + (a.tip === 'serh' ? 6 * 60 * 1000 : 0);
      const oncelikB = new Date(b.created_at || 0).getTime() + (b.uzman ? 12 * 60 * 1000 : 0) + (b.tip === 'serh' ? 6 * 60 * 1000 : 0);
      return oncelikB - oncelikA;
    });

    const sayilar = {};
    (sayimlar || []).forEach((satir) => {
      if (!satir.takip_edilen_id || !gorunurIdler.has(satir.takip_edilen_id)) return;
      sayilar[satir.takip_edilen_id] = (sayilar[satir.takip_edilen_id] || 0) + 1;
    });

    return NextResponse.json({
      ok: true,
      kisiler,
      akis: akis.slice(0, 60),
      oneriler,
      sayilar,
      beniTakipEdenler: bildirimDurumu,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Kişisel akış okunamadı.' },
      { status: 500 }
    );
  }
}
