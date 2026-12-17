import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';
import { oturumKullanicisi } from '../../../lib/yetki';

export const dynamic = 'force-dynamic';

/**
 * Oturum sahibinin kendi kayıtları (kişisel not dahil).
 *
 * Neden ayrı rota: yayınlanmış şerhler artık kimseye kisisel_not alanını
 * vermiyor. Kişisel not yalnızca sahibine döner ve bu yüzden tablo okuması
 * yerine oturum kontrollü bu rota kullanılır.
 */
export async function GET(req) {
  try {
    const kullanici = await oturumKullanicisi(req);
    if (!kullanici) {
      return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
    }

    const supabase = getServiceSupabase();
    const { data, error } = await supabase
      .from('kullanici_kayitlari')
      .select('*, haberler(*)')
      .eq('user_id', kullanici.id)
      .order('updated_at', { ascending: false });

    if (error) throw new Error(error.message);

    return NextResponse.json({ ok: true, kayitlar: data || [] });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Kayıtlar okunamadı.' },
      { status: 500 }
    );
  }
}


const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const KAYIT_ALANLARI = [
  'kayitli', 'okundu', 'kisisel_not', 'klasor', 'herkese_acik',
  'alinti_metni', 'yazar_adi', 'yazar_unvan', 'yazar_uzmanlik',
  'anonim', 'updated_at',
];

function guvenliKayitAlanlari(kayit = {}) {
  const sonuc = {};
  for (const alan of KAYIT_ALANLARI) {
    if (Object.prototype.hasOwnProperty.call(kayit, alan)) sonuc[alan] = kayit[alan];
  }
  return sonuc;
}

/**
 * Kişisel kayıt yazma işlemleri service-role üzerinden yapılır.
 * Kullanıcı kimliği token'dan alınır; istemcinin gönderdiği user_id kullanılmaz.
 * Böylece kisisel_not için tarayıcıya doğrudan SELECT izni vermek gerekmez.
 */
export async function POST(req) {
  try {
    const kullanici = await oturumKullanicisi(req);
    if (!kullanici) {
      return NextResponse.json({ error: 'Kayıt işlemi için oturum doğrulanamadı.' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const haberId = String(body?.haberId || body?.record?.haber_id || '').trim();
    if (!UUID.test(haberId)) {
      return NextResponse.json({ error: 'Geçersiz haber kimliği.' }, { status: 400 });
    }

    const supabase = getServiceSupabase();
    const islem = body?.action || 'upsert';

    if (islem === 'update') {
      const updates = guvenliKayitAlanlari(body?.updates);
      if (Object.keys(updates).length === 0) {
        return NextResponse.json({ error: 'Güncellenecek alan bulunamadı.' }, { status: 400 });
      }
      updates.updated_at = new Date().toISOString();
      const { error } = await supabase
        .from('kullanici_kayitlari')
        .update(updates)
        .eq('user_id', kullanici.id)
        .eq('haber_id', haberId);
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true });
    }

    if (islem !== 'upsert') {
      return NextResponse.json({ error: 'Desteklenmeyen kayıt işlemi.' }, { status: 400 });
    }

    const alanlar = guvenliKayitAlanlari(body?.record);
    const { error } = await supabase
      .from('kullanici_kayitlari')
      .upsert({
        ...alanlar,
        user_id: kullanici.id,
        haber_id: haberId,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id,haber_id' });
    if (error) throw new Error(error.message);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Kayıt işlemi tamamlanamadı.' },
      { status: 500 }
    );
  }
}
