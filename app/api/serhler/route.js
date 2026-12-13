import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';

export const dynamic = 'force-dynamic';

const UUID_DESENI = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Yayınlanmış şerhler için tek okuma noktası.
// Kişisel not (kisisel_not) bu yanıtta hiç yer almaz.
// - ?haberId=...  → bir haberin şerhleri
// - ?userId=...   → bir kullanıcının yayınlanmış şerhleri
// - ?limit=60     → son yayınlanan şerhler
export async function GET(req) {
  try {
    const url = new URL(req.url);
    const haberId = (url.searchParams.get('haberId') || '').trim();
    const userId = (url.searchParams.get('userId') || '').trim();
    const limitHam = Number(url.searchParams.get('limit'));
    const limit = Number.isFinite(limitHam) ? Math.min(Math.max(limitHam, 1), 100) : 40;

    const secim =
      'id, user_id, haber_id, alinti_metni, yazar_adi, yazar_unvan, yazar_uzmanlik, klasor, anonim, updated_at, haberler(id, baslik, kategori, net_bilgi, created_at)';

    const supabase = getServiceSupabase();
    let sorgu = supabase
      .from('kullanici_kayitlari')
      .select(secim)
      .eq('herkese_acik', true)
      .order('updated_at', { ascending: false })
      .limit(limit);

    if (haberId) {
      if (!UUID_DESENI.test(haberId)) {
        return NextResponse.json({ error: 'Geçersiz haber.' }, { status: 400 });
      }
      sorgu = sorgu.eq('haber_id', haberId);
    } else if (userId) {
      if (!UUID_DESENI.test(userId)) {
        return NextResponse.json({ error: 'Geçersiz kullanıcı.' }, { status: 400 });
      }
      sorgu = sorgu.eq('user_id', userId);
    }

    const { data, error } = await sorgu;
    if (error) throw new Error(error.message);

    const kayitlar = data || [];
    if (kayitlar.length === 0) {
      return NextResponse.json({ ok: true, serhler: [] });
    }

    // Bu rota service_role kullandığı için RLS politikalarını atlar.
    // Bu nedenle profil ve şerh gizliliği burada ayrıca uygulanmalıdır.
    const kullaniciIdleri = [...new Set(kayitlar.map((kayit) => kayit.user_id).filter(Boolean))];
    const { data: profilAyarları, error: profilHatasi } = await supabase
      .from('profiller')
      .select('id, gizli_profil, gizlilik')
      .in('id', kullaniciIdleri);

    if (profilHatasi) throw new Error(profilHatasi.message);

    const profilMap = new Map((profilAyarları || []).map((profil) => [profil.id, profil]));
    const gorunurSerhler = kayitlar
      .filter((kayit) => {
        // Profil ayarı bulunamazsa varsayılan olarak içeriği göstermeyiz.
        const profil = profilMap.get(kayit.user_id);
        if (!profil || profil.gizli_profil === true) return false;
        if (profil.gizlilik?.serhler === true) return false;
        // Anonim şerhler, bir kullanıcının profil sayfasında kullanıcıya
        // bağlanmış biçimde listelenmez.
        if (userId && kayit.anonim === true) return false;
        return true;
      })
      .map((kayit) => {
        if (!kayit.anonim) return kayit;
        // Anonim içerikte yazarın hesabını veya profil bilgilerini açığa çıkarma.
        return {
          ...kayit,
          user_id: null,
          yazar_adi: 'Anonim Uzman',
          yazar_unvan: null,
          yazar_uzmanlik: null,
          klasor: null,
        };
      });

    return NextResponse.json({ ok: true, serhler: gorunurSerhler });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Şerhler okunamadı.' },
      { status: 500 }
    );
  }
}
