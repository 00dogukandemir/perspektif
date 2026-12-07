// PostgREST filtrelerinde kullanılan değerleri güvenli hale getirir.
// `.or()` virgülle ayrıldığı, `.ilike()` ise % ve _ karakterlerini joker olarak
// kullandığı için kullanıcı girdisinden bu karakterleri temizliyoruz.
const POSTGREST_OZEL_KARAKTERLER = /[,()"\\%_*]/g;
const KONTROL_KARAKTERLERI = /[\u0000-\u001f\u007f]/g;

export function aramaTerimiTemizle(deger, azamiUzunluk = 80) {
  return String(deger ?? '')
    .replace(KONTROL_KARAKTERLERI, ' ')
    .replace(POSTGREST_OZEL_KARAKTERLER, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, azamiUzunluk);
}

export function ilikeDeseni(deger) {
  const temiz = aramaTerimiTemizle(deger);
  return temiz ? `%${temiz}%` : '';
}

/**
 * Verilen kolonlar için PostgREST `.or()` filtresi üretir.
 * Geçerli bir terim yoksa null döner.
 */
export function aramaFiltresiOlustur(deger, kolonlar = ['baslik', 'net_bilgi', 'arka_plan']) {
  const desen = ilikeDeseni(deger);
  if (!desen) return null;
  return kolonlar.map((kolon) => `${kolon}.ilike.${desen}`).join(',');
}
