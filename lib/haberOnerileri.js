import { konuBul, altKonuBul } from './konular.js';

const DURAK = new Set([
  've','ile','için','bir','bu','şu','da','de','ki','mi','mı','mu','mü','olan','olarak',
  'göre','daha','çok','az','son','yeni','ilk','kez','üzerine','karşı','arasında','ancak',
  'ise','gibi','kadar','sonra','önce','bugün','dün','açıklama','açıklaması','haber',
  'türkiye','the','and','for','from','with','that','this','will','has',
]);

function norm(metin) {
  return String(metin || '').toLocaleLowerCase('tr-TR').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

function kelimeler(metin) {
  return new Set(norm(metin).split(/\s+/).filter((x) => x.length >= 4 && !DURAK.has(x)));
}

function aktorAdi(aktor) {
  if (typeof aktor === 'string') return aktor.split('(')[0].trim();
  return String(aktor?.isim || aktor?.ad || '').split('(')[0].trim();
}

export function haberOneriKonuAnahtari(haber) {
  return konuBul(haber).id;
}

function konuAnahtari(haber) {
  return haberOneriKonuAnahtari(haber);
}

export function haberOneriProfiliOlustur(haberler = [], ilgilenilenIdler = [], tercihKonulari = []) {
  const idler = new Set(Array.from(ilgilenilenIdler || []).map(String));
  const tercihSeti = new Set(Array.from(tercihKonulari || []).map(String));
  const kategoriler = {};
  const kelimeSayac = {};
  const aktorSayac = {};

  (haberler || []).forEach((haber) => {
    if (!haber?.id || !idler.has(String(haber.id))) return;
    const konu = konuAnahtari(haber);
    if (konu) kategoriler[konu] = (kategoriler[konu] || 0) + 1;
    kelimeler(haber.baslik).forEach((kelime) => {
      kelimeSayac[kelime] = (kelimeSayac[kelime] || 0) + 1;
    });
    (haber.kilit_aktorler || []).forEach((aktor) => {
      const ad = norm(aktorAdi(aktor));
      if (ad.length > 2) aktorSayac[ad] = (aktorSayac[ad] || 0) + 1;
    });
  });

  return {
    aktif: idler.size > 0,
    ilgilenilenIdler: idler,
    kategoriler,
    tercihKonulari: tercihSeti,
    kelimeler: new Set(Object.keys(kelimeSayac).filter((k) => kelimeSayac[k] >= 1)),
    aktorler: new Set(Object.keys(aktorSayac)),
  };
}

/**
 * Öneri tek bir ortak kelimeye dayanmaz. En az iki bağımsız ilgi sinyali
 * gerekir: konu, aktör, başlık yakınlığı, uzmanlık veya editoryal önem.
 */
export function haberOneriSkoru(haber, profil, uzmanliklar = []) {
  const nedenler = [];
  let puan = 0;
  const konu = konuAnahtari(haber);
  const altKonu = altKonuBul(haber)?.id;
  const konuAdedi = profil?.kategoriler?.[konu] || 0;
  const tercihEslesmesi = profil?.tercihKonulari?.has(konu) || (altKonu && profil?.tercihKonulari?.has(altKonu));
  if (tercihEslesmesi) {
    puan += 2.75;
    nedenler.push('Seçtiğin ilgi alanı');
  }
  if (konuAdedi >= 2) {
    puan += konuAdedi >= 4 ? 2.25 : 1.75;
    nedenler.push('İlgilendiğin konu');
  }

  const haberAktorleri = new Set((haber?.kilit_aktorler || []).map((a) => norm(aktorAdi(a))).filter(Boolean));
  const ortakAktorler = [...haberAktorleri].filter((a) => profil?.aktorler?.has(a));
  if (ortakAktorler.length > 0) {
    puan += Math.min(2.75, 2.25 + (ortakAktorler.length - 1) * 0.25);
    nedenler.push('Takip ettiğin aktör');
  }

  const haberKelimeleri = kelimeler(`${haber?.baslik || ''} ${haber?.net_bilgi || ''}`);
  const ortakKelimeler = [...haberKelimeleri].filter((k) => profil?.kelimeler?.has(k));
  if (ortakKelimeler.length >= 2) {
    puan += Math.min(2.5, 1.75 + (ortakKelimeler.length - 2) * 0.25);
    nedenler.push('Benzer içerikler');
  }

  const uzmanlikMetni = norm(`${haber?.baslik || ''} ${haber?.net_bilgi || ''} ${haber?.kategori || ''}`);
  const uzmanlikEslesmesi = (uzmanliklar || []).some((uzmanlik) => {
    const ifade = norm(uzmanlik);
    if (!ifade) return false;
    if (ifade.length >= 5 && uzmanlikMetni.includes(ifade)) return true;
    const parcalar = [...kelimeler(ifade)];
    return parcalar.length >= 2 && parcalar.filter((k) => haberKelimeleri.has(k)).length >= 2;
  });
  if (uzmanlikEslesmesi) {
    puan += 2.75;
    nedenler.push('Uzmanlık alanın');
  }

  if ((Number(haber?.onem_puani) || 0) >= 8) {
    puan += 0.75;
    nedenler.push('Yüksek gündem değeri');
  }

  const tarih = haber?.created_at ? new Date(haber.created_at).getTime() : 0;
  if (tarih && Number.isFinite(tarih)) {
    const yasGun = (Date.now() - tarih) / 86400000;
    if (yasGun > 14) puan -= 0.75;
    else if (yasGun > 7) puan -= 0.35;
  }

  return {
    puan: Math.round(puan * 100) / 100,
    nedenler,
    oneriliyor: puan >= 3.5 && nedenler.length >= 2,
  };
}
