import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../../lib/supabase';
import { istekYetkiliMi } from '../../../../lib/yetki';
import { geminiCagir, guvenliJsonParse } from '../../../../lib/gemini';
import { abonelereBildirimGonder } from '../../../../lib/webpush';
import { abonelikleriTerciheGoreFiltrele } from '../../../../lib/bildirimler';
import { hizSiniriAsildiMi, sinirMesaji } from '../../../../lib/hizSiniri';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const GUN = 24 * 60 * 60 * 1000;

async function haftaHaberleriGetir(supabase, baslangic) {
  const hepsi = [];
  const sayfaBoyutu = 1000;

  for (let baslangicIndeksi = 0; baslangicIndeksi < 50000; baslangicIndeksi += sayfaBoyutu) {
    const { data, error } = await supabase
      .from('haberler')
      .select('kategori, baslik, net_bilgi, kilit_aktorler, onem_puani, created_at')
      .gte('created_at', baslangic)
      .order('onem_puani', { ascending: false })
      .range(baslangicIndeksi, baslangicIndeksi + sayfaBoyutu - 1);

    if (error) throw new Error(error.message);
    if (!data || data.length === 0) break;
    hepsi.push(...data);
    if (data.length < sayfaBoyutu) break;
  }

  return hepsi;
}

export async function GET(request) {
  const yetki = await istekYetkiliMi(request);
  if (!yetki.ok) {
    return NextResponse.json({ error: yetki.hata }, { status: yetki.status });
  }

  // Elle çalıştırılan yönetici istekleri maliyetli işlemlerin tekrarlanmasını önlemek için sınırlandırılır.
  if (yetki.tur === 'kullanici') {
    const sinir = await hizSiniriAsildiMi(`cron-haftalik:${yetki.kullanici.id}`, {
      sinir: 1,
      pencereMs: 1800000,
    });
    if (sinir.asildi) {
      return NextResponse.json({ error: sinirMesaji(sinir.kalanSaniye) }, { status: 429 });
    }
  }

  try {
    const supabase = getServiceSupabase();

    const yediGunOnce = new Date(Date.now() - 7 * GUN).toISOString();
    const onDortGunOnce = new Date(Date.now() - 14 * GUN).toISOString();

    const [haftaSonucu, { count: toplamSayi }, { count: oncekiSayi }] = await Promise.all([
      haftaHaberleriGetir(supabase, yediGunOnce)
        .then((data) => ({ data }))
        .catch((error) => ({ error })),
      supabase
        .from('haberler')
        .select('id', { count: 'exact', head: true })
        .gte('created_at', yediGunOnce),
      supabase
        .from('haberler')
        .select('id', { count: 'exact', head: true })
        .gte('created_at', onDortGunOnce)
        .lt('created_at', yediGunOnce),
    ]);

    if (haftaSonucu.error) {
      return NextResponse.json({ error: haftaSonucu.error.message }, { status: 500 });
    }

    const tumHaberler = haftaSonucu.data || [];
    const haberler = tumHaberler.slice(0, 60);

    if (haberler.length === 0) {
      return NextResponse.json({
        ok: false,
        mesaj: 'Son 7 günde analiz edilecek haber bulunamadı.',
      });
    }

    // Haftanın sayısal nabzı veritabanından hesaplanır; yapay zekâya bırakılmaz.
    const kategoriHarita = new Map();
    const aktorHarita = new Map();
    (tumHaberler || []).forEach((h) => {
      kategoriHarita.set(h.kategori || 'Diğer', (kategoriHarita.get(h.kategori || 'Diğer') || 0) + 1);
      (h.kilit_aktorler || []).forEach((a) => {
        const ad = String(a).split('(').at(0).trim();
        if (ad.length > 1) aktorHarita.set(ad, (aktorHarita.get(ad) || 0) + 1);
      });
    });

    const kategoriDagilimi = Array.from(kategoriHarita.entries())
      .map(([ad, sayi]) => ({ ad, sayi }))
      .sort((a, b) => b.sayi - a.sayi)
      .slice(0, 6);

    const oneCikanAktorler = Array.from(aktorHarita.entries())
      .sort((a, b) => b.at(1) - a.at(1))
      .slice(0, 5)
      .map(([ad]) => ad);

    const nabiz = {
      toplam: typeof toplamSayi === 'number' ? toplamSayi : (tumHaberler || []).length,
      kritik: (tumHaberler || []).filter((h) => (h.onem_puani || 0) >= 8).length,
      degisim:
        typeof oncekiSayi === 'number' && oncekiSayi > 0
          ? Math.round((((typeof toplamSayi === 'number' ? toplamSayi : tumHaberler.length) - oncekiSayi) / oncekiSayi) * 100)
          : null,
      kategori_dagilimi: kategoriDagilimi,
      one_cikan_aktorler: oneCikanAktorler,
    };

    const prompt = `Sen Siyaset Bilimi, Uluslararası İlişkiler ve Küresel Ekonomi alanında uzman kıdemli bir başeditörsün.
Aşağıda son 7 günde yayınlanan analizlerin özeti ve haftanın sayısal verileri yer alıyor. Bu malzemeden "PAZAR DOSYASI" biçiminde, dergi üslubunda, ciddi ve akademik derinliği olan bir haftalık stratejik değerlendirme hazırla.

HAFTANIN SAYILARI:
Toplam gelişme: ${nabiz.toplam} • Kritik eşik: ${nabiz.kritik} • Öne çıkan aktörler: ${oneCikanAktorler.join(', ') || 'belirtilmedi'}
Konu dağılımı: ${kategoriDagilimi.map((k) => `${k.ad} (${k.sayi})`).join(', ')}

SON 7 GÜNÜN GELİŞMELERİ:
${haberler
  .map((h, i) => `[${i + 1}] (${h.kategori} - Puan: ${h.onem_puani}) ${h.baslik}: ${h.net_bilgi}`)
  .join('\n')}

Kurallar:
1. Tek tek haber özeti yazma; gelişmeler arasındaki nedensellik, güç dengesi değişimi ve kronolojik örüntüyü sentezle.
2. Sayıları kendin uydurma; yalnızca yukarıdaki verileri kullan.
3. Her tema için bir risk düzeyi ver: "Yüksek", "Orta" ya da "Düşük".
4. Senaryolar birbirinden farklı ve somut olsun; olasılık toplamı 100'e yakın olsun.
5. Yalnızca geçerli JSON döndür; markdown ve açıklama ekleme.

JSON biçimi:
{
  "hafta_basligi": "Haftanın ana eksenini özetleyen çarpıcı editoryal başlık",
  "ozet": "Haftanın küresel ve bölgesel güç dengelerine etkisini anlatan 3-4 cümlelik giriş",
  "temalar": [
    { "baslik": "1. Ana Tema Başlığı", "detay": "Diplomatik, ekonomik veya güvenlik boyutunu açıklayan derinlemesine paragraf", "risk": "Yüksek" },
    { "baslik": "2. Ana Tema Başlığı", "detay": "Derinlemesine paragraf", "risk": "Orta" },
    { "baslik": "3. Ana Tema Başlığı", "detay": "Derinlemesine paragraf", "risk": "Düşük" }
  ],
  "aktorler": [
    { "isim": "Aktör adı", "hamle": "Bu hafta yaptığı belirleyici hamle ve sonucu (tek cümle)" }
  ],
  "senaryolar": [
    { "baslik": "Senaryo başlığı", "olasilik": 45, "sonuc": "Gerçekleşirse doğuracağı sonuç (1-2 cümle)" },
    { "baslik": "Senaryo başlığı", "olasilik": 35, "sonuc": "Sonuç" },
    { "baslik": "Senaryo başlığı", "olasilik": 20, "sonuc": "Sonuç" }
  ],
  "takvim": [
    { "gun": "Pazartesi", "olay": "Takip edilmesi gereken zirve, karar veya veri açıklaması", "tur": "resmi" | "tahmini", "kaynak": "Resmî açıklama veya haber kaynağı; yoksa boş string" }
  ],
  "gelecek_hafta": "Önümüzdeki hafta izlenecek kritik göstergeler ve risk alanları (2-3 cümle)"
}`;

    const geminiSonuc = await geminiCagir({
      apiKey: process.env.GEMINI_API_KEY,
      prompt,
      json: true,
      temperature: 0.3,
    });

    if (!geminiSonuc.ok) {
      return NextResponse.json({ ok: false, hata: geminiSonuc.hata }, { status: 500 });
    }

    const analiz = guvenliJsonParse(geminiSonuc.metin);

    const kayitVerisi = {
      hafta_basligi: analiz.hafta_basligi,
      ozet: analiz.ozet,
      temalar: analiz.temalar || [],
      gelecek_hafta: analiz.gelecek_hafta || '',
      nabiz,
      aktorler: analiz.aktorler || [],
      senaryolar: analiz.senaryolar || [],
      takvim: analiz.takvim || [],
    };

    // Haftada tek satır: aynı hafta içinde yeniden çalışırsa yeni satır
    // eklenmez, var olan dosya güncellenir.
    const { data: sonDosya } = await supabase
      .from('haftalik_analiz')
      .select('id, created_at')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    const ayniHafta =
      sonDosya?.created_at && Date.now() - new Date(sonDosya.created_at).getTime() < 7 * GUN;

    const { data: kayit, error: kErr } = ayniHafta
      ? await supabase
          .from('haftalik_analiz')
          .update(kayitVerisi)
          .eq('id', sonDosya.id)
          .select()
          .single()
      : await supabase.from('haftalik_analiz').insert(kayitVerisi).select().single();

    if (kErr) {
      return NextResponse.json({ error: kErr.message }, { status: 500 });
    }

    // Haftalık stratejik dosya hazır olduğunda kayıtlı cihazlara tek bildirim.
    let bildirim = { gonderilen: 0 };
    try {
      const { data: abonelikler } = await supabase
        .from('bildirim_abonelikleri')
        .select('id, user_id, endpoint, p256dh, auth');
      const gecerliAbonelikler = (abonelikler || []).filter((a) => a.p256dh && a.auth);
      const hedefler = await abonelikleriTerciheGoreFiltrele(supabase, gecerliAbonelikler, { tur: 'haftalik' });
      if (!ayniHafta && hedefler.length > 0) {
        const gonderim = await abonelereBildirimGonder({
          supabase,
          abonelikler: hedefler,
          payload: JSON.stringify({
            title: 'PERSPEKTİF • Haftalık stratejik dosya hazır',
            body: kayit.hafta_basligi || 'Haftanın güç dengeleri ve risk değerlendirmesi yayınlandı.',
            url: '/?sekme=haftalik',
          }),
        });
        bildirim = { gonderilen: gonderim.gonderilen || 0, hata: gonderim.hata || null };
      }
    } catch (bildirimHatasi) {
      console.error('Haftalık bildirim gönderilemedi:', bildirimHatasi.message);
      bildirim = { gonderilen: 0, hata: bildirimHatasi.message };
    }

    return NextResponse.json({
      ok: true,
      bildirim,
      haftalik: kayit,
      guncellendi: Boolean(ayniHafta),
      model: geminiSonuc.model,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Haftalık analiz hatası' },
      { status: 500 }
    );
  }
}
