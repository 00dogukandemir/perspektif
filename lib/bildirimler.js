export function gecerliAbonelikMi(subscription) {
  return Boolean(
    subscription &&
      typeof subscription.endpoint === 'string' &&
      subscription.endpoint.startsWith('https://') &&
      subscription.endpoint.length <= 2048
  );
}

import { ustKonuId } from './konular';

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
export async function abonelikleriTerciheGoreFiltrele(
  supabase,
  abonelikler,
  { tur = 'kritik', konu = null } = {}
) {
  const liste = abonelikler || [];
  const idler = [...new Set(liste.map((a) => a.user_id).filter(Boolean))];
  if (idler.length === 0) return liste;

  const { data } = await supabase
    .from('bildirim_tercihleri')
    .select('user_id, konular, kritik, sabah')
    .in('user_id', idler);

  const harita = new Map((data || []).map((t) => [t.user_id, t]));

  return liste.filter((abone) => {
    if (!abone.user_id) return true;
    const tercih = harita.get(abone.user_id);
    if (!tercih) return true;
    if (tur === 'kritik' && tercih.kritik === false) return false;
    if (tur === 'sabah' && tercih.sabah === false) return false;
    if (Array.isArray(tercih.konular) && tercih.konular.length > 0 && konu) {
      // Alt başlık seçilmişse yalnız o alt başlık; ana kategori seçilmişse tüm alt başlıklar eşleşir.
      const ust = ustKonuId(konu);
      return tercih.konular.includes(konu) || (ust !== null && tercih.konular.includes(ust));
    }
    return true;
  });
}

export async function abonelikSil(supabase, endpoint) {
  const { error } = await supabase
    .from('bildirim_abonelikleri')
    .delete()
    .eq('endpoint', endpoint);

  return error;
}
