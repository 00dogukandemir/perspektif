// Hız sınırı. Üretimde Supabase tablosu üzerinden merkezi ve kalıcı çalışır;
// Supabase yapılandırması yoksa veya istek başarısız olursa bellek içi
// yedek devreye girer (tek örnek için).
import { getServiceSupabase } from './supabase';

const KAYITLAR = new Map();
const EN_FAZLA_KAYIT = 2000;

function eskileriTemizle(simdi) {
  if (KAYITLAR.size < EN_FAZLA_KAYIT) return;
  for (const [anahtar, kayit] of KAYITLAR) {
    if (simdi - kayit.baslangic > 60 * 60 * 1000) KAYITLAR.delete(anahtar);
  }
}

export function istemciAnahtari(request) {
  const iletilen = String(request?.headers?.get('x-forwarded-for') || '');
  const ip = iletilen.split(',').at(0).trim() || String(request?.headers?.get('x-real-ip') || '').trim();
  return ip || 'bilinmeyen';
}

function bellekSiniri(anahtar, { sinir, pencereMs }) {
  const simdi = Date.now();
  eskileriTemizle(simdi);

  const kayit = KAYITLAR.get(anahtar);
  if (!kayit || simdi - kayit.baslangic > pencereMs) {
    KAYITLAR.set(anahtar, { baslangic: simdi, sayi: 1 });
    return { asildi: false, kalanSaniye: 0 };
  }

  kayit.sayi += 1;
  if (kayit.sayi > sinir) {
    return {
      asildi: true,
      kalanSaniye: Math.max(1, Math.ceil((pencereMs - (simdi - kayit.baslangic)) / 1000)),
    };
  }
  return { asildi: false, kalanSaniye: 0 };
}

export function sinirMesaji(kalanSaniye) {
  const dk = Math.floor(kalanSaniye / 60);
  const sn = kalanSaniye % 60;
  const sure = dk > 0 ? `${dk} dk ${sn} sn` : `${sn} sn`;
  return `Çok sık istek gönderildi. ${sure} sonra tekrar deneyin.`;
}

export async function hizSiniriAsildiMi(anahtar, { sinir, pencereMs }) {
  let supabase;
  try {
    supabase = getServiceSupabase();
  } catch {
    return bellekSiniri(anahtar, { sinir, pencereMs });
  }

  // Önce atomik RPC: okuma ve artırma tek işlemde yapılır. Fonksiyon
  // yoksa (migrasyon çalıştırılmadıysa) eski yöntem yedek olarak kalır.
  try {
    const { data, error } = await supabase.rpc('api_hiz_siniri_arttir', {
      p_anahtar: anahtar,
      p_sinir: sinir,
      p_pencere_ms: pencereMs,
    });
    if (!error && Array.isArray(data) && data[0]) {
      return {
        asildi: Boolean(data[0].asildi),
        kalanSaniye: Number(data[0].kalan_saniye) || 0,
      };
    }
  } catch {
    // RPC yoksa aşağıdaki yedek akış kullanılır.
  }

  try {
    const simdi = Date.now();
    const ikiSaatOnce = new Date(simdi - 2 * 60 * 60 * 1000).toISOString();

    // Eski pencereleri temizle; tablo şişmesin.
    await supabase.from('api_istek_sayaclari').delete().lt('pencere_baslangic', ikiSaatOnce);

    const { data } = await supabase
      .from('api_istek_sayaclari')
      .select('pencere_baslangic, sayi')
      .eq('anahtar', anahtar)
      .order('pencere_baslangic', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!data || simdi - new Date(data.pencere_baslangic).getTime() > pencereMs) {
      await supabase.from('api_istek_sayaclari').insert({
        anahtar,
        pencere_baslangic: new Date(simdi).toISOString(),
        sayi: 1,
      });
      return { asildi: false, kalanSaniye: 0 };
    }

    if (data.sayi >= sinir) {
      const kalan = Math.max(
        1,
        Math.ceil((pencereMs - (simdi - new Date(data.pencere_baslangic).getTime())) / 1000)
      );
      return { asildi: true, kalanSaniye: kalan };
    }

    await supabase
      .from('api_istek_sayaclari')
      .update({ sayi: data.sayi + 1 })
      .eq('anahtar', anahtar)
      .eq('pencere_baslangic', data.pencere_baslangic);

    return { asildi: false, kalanSaniye: 0 };
  } catch {
    return bellekSiniri(anahtar, { sinir, pencereMs });
  }
}