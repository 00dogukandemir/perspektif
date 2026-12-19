import { createHash } from 'node:crypto';
import { geminiCagir, guvenliJsonParse } from './gemini';
import { konuBul, altKonuBul } from './konular';

export function haftaninBaslangici() {
  const tarih = new Date();
  const gun = tarih.getUTCDay() || 7;
  tarih.setUTCDate(tarih.getUTCDate() - gun + 1);
  tarih.setUTCHours(0, 0, 0, 0);
  return tarih.toISOString().slice(0, 10);
}
function norm(deger) { return String(deger || '').toLocaleLowerCase('tr-TR').trim(); }
function raporYaniti(rapor, hafta, createdAt) {
  return { ...rapor, id: 'kisisel-' + hafta, created_at: createdAt || new Date().toISOString(), kisisel: true };
}

export async function kisiselHaftalikAnalizUret(supabase, userId) {
  const hafta = haftaninBaslangici();
  const baslangic = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const [{ data: tercihler }, { data: haberler, error: haberHatasi }] = await Promise.all([
    supabase.from('bildirim_tercihleri').select('konular, aktorler').eq('user_id', userId).maybeSingle(),
    supabase.from('haberler').select('id, kategori, konu_ekseni, baslik, net_bilgi, arka_plan, kilit_aktorler, onem_puani, created_at')
      .gte('onem_puani', 7).gte('created_at', baslangic)
      .order('onem_puani', { ascending: false }).order('created_at', { ascending: false }).limit(100),
  ]);
  if (haberHatasi) throw new Error(haberHatasi.message);

  const konular = Array.isArray(tercihler?.konular) ? tercihler.konular.map(String) : [];
  const aktorler = Array.isArray(tercihler?.aktorler) ? tercihler.aktorler.map(norm).filter(Boolean) : [];
  const tercihOzeti = createHash('sha256').update(JSON.stringify({
    konular: [...konular].sort(), aktorler: [...aktorler].sort(),
  })).digest('hex');

  const { data: onceki } = await supabase.from('kullanici_haftalik_analizleri')
    .select('rapor, created_at').eq('user_id', userId).eq('hafta_anahtari', hafta)
    .eq('tercih_ozeti', tercihOzeti).maybeSingle();
  if (onceki?.rapor) return {
    ok: true, haftalik: raporYaniti(onceki.rapor, hafta, onceki.created_at), tercihOzeti, kayitli: true,
  };

  const havuz = haberler || [];
  const eslesenler = havuz.filter((haber) => {
    const konuId = konuBul(haber)?.id;
    const altId = altKonuBul(haber)?.id;
    const konuEslesiyor = konular.length > 0 && (konular.includes(konuId) || (altId && konular.includes(altId)));
    const haberAktorleri = (haber.kilit_aktorler || []).map((a) => norm(String(a).split('(')[0]));
    const aktorEslesiyor = aktorler.length > 0 && aktorler.some((a) => haberAktorleri.some((h) => h.includes(a) || a.includes(h)));
    return (konular.length === 0 && aktorler.length === 0) || konuEslesiyor || aktorEslesiyor;
  });
  const secilenHaberler = (eslesenler.length > 0 ? eslesenler : havuz).slice(0, 45);
  if (!secilenHaberler.length) return {
    ok: false, status: 404, error: 'Son 7 günde kişisel haftalık analiz için yeterli haber bulunamadı.', tercihOzeti,
  };
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return { ok: false, status: 503, error: 'Haftalık analiz servisi yapılandırılmamış.', tercihOzeti };

  const haberMetni = secilenHaberler.map((h, i) =>
    '[' + (i + 1) + '] (' + h.kategori + '; önem ' + h.onem_puani + ') ' + h.baslik + ': ' + (h.net_bilgi || '') + ' ' + (h.arka_plan || '')
  ).join('\n\n');
  const prompt = 'Sen PERSPEKTİF365\'in kıdemli strateji editörüsün. Bu kullanıcı için kişiselleştirilmiş haftalık analiz üret.\n' +
    'KULLANICININ TAKİP ETTİĞİ KONULAR: ' + (konular.join(', ') || 'Henüz konu seçmedi') + '\n' +
    'TAKİP ETTİĞİ AKTÖRLER: ' + (aktorler.join(', ') || 'Henüz aktör seçmedi') + '\n' +
    'Aşağıdaki haberler son 7 günde yayınlanmış ve önem puanı en az 7 olan gelişmelerdir. Kullanıcının ilgi alanlarıyla doğrudan ilişkili gelişmelere ağırlık ver. İlgisiz başlıkları sırf sayı artsın diye dahil etme. İlgili gelişme sayısı azsa bunu açıkça belirt.\n' +
    'HABERLER:\n' + haberMetni + '\n\n' +
    'Haberleri tek tek özetleme. Kullanıcının takip ettiği başlıklar arasındaki neden-sonuç ilişkilerini, aktörlerin hamlelerini, Türkiye\'ye ve küresel güç dengelerine etkileri sentezle. Kaynaklarda olmayan veri, olay, tarih veya olasılık uydurma. Belirsizliği açıkça belirt. Yalnızca geçerli JSON üret: ' +
    '{"hafta_basligi":"Kullanıcının gündemine özel kısa editoryal başlık","ozet":"Kişisel gündeme odaklanan 3-4 cümle","temalar":[{"baslik":"Tema","detay":"Somut ve derin analiz","risk":"Yüksek|Orta|Düşük"}],"aktorler":[{"isim":"Aktör","hamle":"Gözlenen hamle ve anlamı"}],"senaryolar":[{"baslik":"Senaryo","olasilik":40,"sonuc":"Koşullu sonuç"}],"takvim":[],"gelecek_hafta":"Kullanıcının takip ettiği konular için izlenecek göstergeler"}';
  const sonuc = await geminiCagir({ apiKey, prompt, json: true, temperature: 0.3, maxOutputTokens: 2200, butceMs: 45000 });
  if (!sonuc.ok) return { ok: false, status: sonuc.status || 502, error: sonuc.hata || 'Kişisel haftalık analiz üretilemedi.', tercihOzeti };
  const rapor = guvenliJsonParse(sonuc.metin);
  if (!rapor || typeof rapor !== 'object' || !rapor.hafta_basligi || !rapor.ozet) {
    return { ok: false, status: 502, error: 'Kişisel haftalık analiz geçerli biçimde üretilemedi.', tercihOzeti };
  }
  const olusturulma = new Date().toISOString();
  const { error: kayitHatasi } = await supabase.from('kullanici_haftalik_analizleri').upsert({
    user_id: userId, hafta_anahtari: hafta, tercih_ozeti: tercihOzeti, rapor, created_at: olusturulma,
  }, { onConflict: 'user_id,hafta_anahtari,tercih_ozeti' });
  if (kayitHatasi) throw new Error(kayitHatasi.message);
  return { ok: true, haftalik: raporYaniti(rapor, hafta, olusturulma), tercihOzeti, kayitli: false };
}
