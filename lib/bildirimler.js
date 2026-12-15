export function gecerliAbonelikMi(subscription) {
  return Boolean(
    subscription &&
      typeof subscription.endpoint === 'string' &&
      subscription.endpoint.startsWith('https://') &&
      subscription.endpoint.length <= 2048
  );
}

import { ustKonuId } from './konular.js';

/**
 * Push aboneliğini tek tabloda (`bildirim_abonelikleri`) tutar.
 * Aynı endpoint tekrar geldiğinde önce silip yeniden yazar.
 */
export async function abonelikKaydet(supabase, subscription, userId = null) {
  await supabase.from('bildirim_abonelikleri').delete().eq('endpoint', subscription.endpoint);

  const { error } = await supabase.from('bildirim_abonelikleri').insert({
    user_id: userId || null,
    endpoint: subscription.endpoint,
    p256dh: subscription.keys?.p256dh || '',
    auth: subscription.keys?.auth || '',
  });

  return error;
}

/**
 * Abonelikleri kullanıcı tercihlerine göre süzer.
 * tur: 'kritik' | 'sabah' | 'takip'. Tercih kaydı olmayan kullanıcı
 * varsayılan olarak bütün bildirimleri alır.
 */
function aktorAdiEslesir(a, b) {
  const x = String(a || '').trim().toLocaleLowerCase('tr-TR');
  const y = String(b || '').trim().toLocaleLowerCase('tr-TR');
  if (!x || !y) return false;
  return x === y || x.includes(y) || y.includes(x);
}

export async function abonelikleriTerciheGoreFiltrele(
  supabase,
  abonelikler,
  { tur = 'kritik', konu = null, aktorler = null, sadeceAktorTakibi = false } = {}
) {
  const liste = abonelikler || [];
  const idler = [...new Set(liste.map((a) => a.user_id).filter(Boolean))];
  if (idler.length === 0) return liste;

  const { data } = await supabase
    .from('bildirim_tercihleri')
    .select('user_id, konular, aktorler, kritik, sabah')
    .in('user_id', idler);

  const harita = new Map((data || []).map((t) => [t.user_id, t]));
  const haberAktorleri = Array.isArray(aktorler) ? aktorler : [];

  return liste.filter((abone) => {
    if (!abone.user_id) return !sadeceAktorTakibi;
    const tercih = harita.get(abone.user_id);
    if (!tercih) return !sadeceAktorTakibi;
    if (tur === 'kritik' && tercih.kritik === false) return false;
    // Öngörü sonuçları genel hesap bildirimi olarak gönderilir; aktör/konu
    // filtreleri kritik haber ve aktör takibi içindir.
    if (tur === 'ongoru') return true;
    if (tur === 'sabah') {
      // Sabah brifingi ortak içeriktir; konu ve aktör abonelik filtrelerinden
      // bağımsızdır. Yalnızca sabah bildirimi tercihi bu gönderimi belirler.
      return tercih.sabah !== false;
    }

    const konuFilterAktif = Array.isArray(tercih.konular) && tercih.konular.length > 0;
    const aktorFilterAktif = Array.isArray(tercih.aktorler) && tercih.aktorler.length > 0;

    let konuEslesir = true;
    if (konuFilterAktif) {
      if (!konu) {
        konuEslesir = false;
      } else {
        const ust = ustKonuId(konu);
        konuEslesir = tercih.konular.includes(konu) || (ust !== null && tercih.konular.includes(ust));
      }
    }

    const aktorEslesir = !aktorFilterAktif || haberAktorleri.some((ha) =>
      tercih.aktorler.some((ua) => aktorAdiEslesir(ua, ha))
    );

    // Aktör takibi yalnızca seçilen aktörlerden biri haberde yer alıyorsa gider.
    if (sadeceAktorTakibi) return aktorFilterAktif && aktorEslesir;

    if (tur === 'kritik') {
      // Kritik haberlerde seçilen her filtre kısıtlayıcıdır:
      // konu ve aktör birlikte seçilmişse ikisinin de eşleşmesi gerekir.
      return konuEslesir && aktorEslesir;
    }

    // Diğer takip türlerinde mevcut konu/aktör eşleştirme davranışını koru.
    if (!konuFilterAktif && !aktorFilterAktif) return true;
    if (konuFilterAktif && !aktorFilterAktif) return konuEslesir;
    if (!konuFilterAktif && aktorFilterAktif) return aktorEslesir;
    return konuEslesir || aktorEslesir;
  });
}

export async function abonelikSil(supabase, endpoint) {
  const { error } = await supabase
    .from('bildirim_abonelikleri')
    .delete()
    .eq('endpoint', endpoint);

  return error;
}
