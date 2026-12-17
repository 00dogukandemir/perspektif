const BOS_ETKI = /^(yok|belirtilmemiş|belirtilmedi|somut etki bulunmuyor|doğrudan etki yok)$/i;
export function somutEtkiTemizle(etki = {}) {
  const bosMu = (v) => !v || BOS_ETKI.test(String(v).trim());
  return {
    ...(bosMu(etki.turkiye_etkisi) ? {} : { turkiye_etkisi: String(etki.turkiye_etkisi).trim() }),
    ...(bosMu(etki.cuzdan_etkisi) ? {} : { cuzdan_etkisi: String(etki.cuzdan_etkisi).trim() }),
    kazananlar: Array.isArray(etki.kazananlar) ? etki.kazananlar.filter((x) => x && !bosMu(x)) : [],
    kaybedenler: Array.isArray(etki.kaybedenler) ? etki.kaybedenler.filter((x) => x && !bosMu(x)) : [],
  };
}
export function olasiEtkilerTemizle(etkiler) {
  if (!Array.isArray(etkiler)) return [];
  return etkiler.filter((x) => x && String(x).trim().length >= 25 && !/^(belirtilmemiş|yok|etkisi olabilir|yakından izlenmeli)$/i.test(String(x).trim()));
}
