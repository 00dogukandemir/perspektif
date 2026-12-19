export const ORTAK_BRIFING_ANAHTARI = 'sabah_brifingi_ortak';

export function istanbulTarihAnahtari(tarih = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(tarih);
}

export function oncekiGunAraligi(tarih = new Date()) {
  const bugun = istanbulTarihAnahtari(tarih);
  const [yil, ay, gun] = bugun.split('-').map(Number);
  const oncekiGun = new Date(Date.UTC(yil, ay - 1, gun) - 24 * 60 * 60 * 1000);
  const hedefTarih = oncekiGun.toISOString().slice(0, 10);
  const [hedefYil, hedefAy, hedefGun] = hedefTarih.split('-').map(Number);
  const baslangic = Date.UTC(hedefYil, hedefAy - 1, hedefGun) - 3 * 60 * 60 * 1000;
  const bitis = baslangic + 24 * 60 * 60 * 1000;
  return { bugun, hedefTarih, baslangic: new Date(baslangic).toISOString(), bitis: new Date(bitis).toISOString() };
}

export async function ortakBrifingOku(supabase) {
  const { data, error } = await supabase.from('site_ayarlari').select('deger, guncellendi').eq('anahtar', ORTAK_BRIFING_ANAHTARI).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data?.deger) return null;
  try { return JSON.parse(data.deger); } catch { return null; }
}

export async function ortakBrifingYaz(supabase, brifing) {
  const payload = { anahtar: ORTAK_BRIFING_ANAHTARI, deger: JSON.stringify(brifing), guncellendi: new Date().toISOString() };
  let sonHata;
  for (let deneme = 0; deneme < 3; deneme += 1) {
    const { error } = await supabase.from('site_ayarlari').upsert(payload, { onConflict: 'anahtar' });
    if (!error) return;
    sonHata = error;
    const mesaj = String(error.message || '').toLowerCase();
    const tekrarDenemeyeUygun = mesaj.includes('statement timeout') || mesaj.includes('deadlock') || mesaj.includes('connection') || mesaj.includes('timeout') || error.code === '57014' || error.code === '40P01';
    if (!tekrarDenemeyeUygun || deneme === 2) break;
    await new Promise((resolve) => setTimeout(resolve, 400 * (deneme + 1)));
  }
  throw new Error(sonHata?.message || 'Ortak brifing kaydedilemedi.');
}
