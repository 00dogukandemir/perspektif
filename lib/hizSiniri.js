// Basit bellek içi hız sınırı.
// Sunucu örneği başına çalışır: örnek yeniden başlarsa sayaç sıfırlanır.
// Amaç, tek kullanıcının veya tek IP'nin yapay zekâ çağrılarını arka arkaya
// tetikleyip maliyeti şişirmesini engellemektir.
const KAYITLAR = new Map();
const EN_FAZLA_KAYIT = 2000;

function eskileriTemizle(simdi) {
  if (KAYITLAR.size < EN_FAZLA_KAYIT) return;
  for (const [anahtar, kayit] of KAYITLAR) {
    if (simdi - kayit.baslangic > 60 * 60 * 1000) KAYITLAR.delete(anahtar);
  }
}

// İstemci IP'si: ters vekil sunucu başlığından ilk adres alınır.
export function istemciAnahtari(request) {
  const iletilen = String(request?.headers?.get('x-forwarded-for') || '');
  const ip = iletilen.split(',').at(0).trim() || String(request?.headers?.get('x-real-ip') || '').trim();
  return ip || 'bilinmeyen';
}

/**
 * Sınırı aşan istekte { asildi: true, kalanSaniye } döner.
 * sinir: pencere içinde izin verilen istek sayısı.
 */
export function hizSiniriAsildiMi(anahtar, { sinir, pencereMs }) {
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
