export function gecerliAbonelikMi(subscription) {
  return Boolean(
    subscription &&
      typeof subscription.endpoint === 'string' &&
      subscription.endpoint.startsWith('https://') &&
      subscription.endpoint.length <= 2048
  );
}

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

export async function abonelikSil(supabase, endpoint) {
  const { error } = await supabase
    .from('bildirim_abonelikleri')
    .delete()
    .eq('endpoint', endpoint);

  return error;
}
