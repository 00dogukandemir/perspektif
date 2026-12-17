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
    const { data: alintilar, error: alintiError } = await supabase
      .from('kullanici_alintilari').select('*').eq('user_id', kullanici.id)
      .order('created_at', { ascending: false });
    if (alintiError) throw new Error(alintiError.message);
    const alintiHaritasi = new Map();
    (alintilar || []).forEach((alinti) => {
      const liste = alintiHaritasi.get(alinti.haber_id) || [];
      liste.push(alinti);
      alintiHaritasi.set(alinti.haber_id, liste);
    });
    const kayitlar = (data || []).map((kayit) => ({ ...kayit, alintilar: alintiHaritasi.get(kayit.haber_id) || [] }));
    return NextResponse.json({ ok: true, kayitlar, alintilar: alintilar || [] });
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
    const islem = body?.action || 'upsert';
    const supabase = getServiceSupabase();
    const haberId = String(body?.haberId || body?.record?.haber_id || '').trim();
    if (!['update_quote', 'delete_quote'].includes(islem) && !UUID.test(haberId)) {
      return NextResponse.json({ error: 'Geçersiz haber kimliği.' }, { status: 400 });
    }

    // Alıntı güncelleme/silme işlemleri bir haber kimliğine ihtiyaç duymaz;
    // bunlar alıntının kendi UUID'si üzerinden yürütülür.
    if (islem === 'quote') {
      const metin = String(body?.quote?.metin || '').trim();
      const kaynakUrl = String(body?.quote?.kaynak_url || '').trim();
      const haberBasligi = String(body?.quote?.haber_basligi || '').trim();
      if (metin.length < 12 || metin.length > 1200 || !haberBasligi) {
        return NextResponse.json({ error: 'Alıntı metni veya haber bilgisi geçersiz.' }, { status: 400 });
      }
      let guvenliUrl;
      try {
        guvenliUrl = new URL(kaynakUrl);
        if (!['http:', 'https:'].includes(guvenliUrl.protocol)) throw new Error('protocol');
      } catch {
        return NextResponse.json({ error: 'Alıntı kaynağı geçerli bir bağlantı değil.' }, { status: 400 });
      }
      const { data: haber, error: haberError } = await supabase.from('haberler').select('id').eq('id', haberId).maybeSingle();
      if (haberError || !haber) return NextResponse.json({ error: 'Haber bulunamadı.' }, { status: 404 });
      const { data: alinti, error: ekleError } = await supabase.from('kullanici_alintilari')
        .insert({
          user_id: kullanici.id,
          haber_id: haberId,
          alinti_metni: metin,
          haber_basligi: haberBasligi.slice(0, 500),
          kaynak_url: guvenliUrl.toString(),
          yayin_tarihi: body?.quote?.yayin_tarihi || null,
          klasor: String(body?.quote?.klasor || '').trim().slice(0, 48) || null,
          profilde_goster: body?.quote?.profilde_goster === true,
        })
        .select().single();
      if (ekleError) throw new Error(ekleError.message);
      return NextResponse.json({ ok: true, alinti });
    }

    if (islem === 'update_quote') {
      const alintiId = String(body?.quoteId || '').trim();
      if (!UUID.test(alintiId)) return NextResponse.json({ error: 'Geçersiz alıntı kimliği.' }, { status: 400 });
      const updates = {};
      if (Object.prototype.hasOwnProperty.call(body, 'klasor')) updates.klasor = String(body.klasor || '').trim().slice(0, 48) || null;
      if (Object.prototype.hasOwnProperty.call(body, 'profilde_goster')) updates.profilde_goster = body.profilde_goster === true;
      if (!Object.keys(updates).length) return NextResponse.json({ error: 'Güncellenecek alıntı alanı bulunamadı.' }, { status: 400 });
      const { data: alinti, error } = await supabase.from('kullanici_alintilari')
        .update(updates).eq('id', alintiId).eq('user_id', kullanici.id).select().maybeSingle();
      if (error) throw new Error(error.message);
      if (!alinti) return NextResponse.json({ error: 'Alıntı bulunamadı.' }, { status: 404 });
      return NextResponse.json({ ok: true, alinti });
    }

    if (islem === 'delete_quote') {
      const alintiId = String(body?.quoteId || '').trim();
      if (!UUID.test(alintiId)) return NextResponse.json({ error: 'Geçersiz alıntı kimliği.' }, { status: 400 });
      const { error } = await supabase.from('kullanici_alintilari').delete().eq('id', alintiId).eq('user_id', kullanici.id);
      if (error) throw new Error(error.message);
      return NextResponse.json({ ok: true });
    }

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
