import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../../lib/supabase';
import { istekYetkiliMi } from '../../../../lib/yetki';
import { hizSiniriAsildiMi, sinirMesaji } from '../../../../lib/hizSiniri';
import { abonelereBildirimGonder } from '../../../../lib/webpush';
import { abonelikleriTerciheGoreFiltrele } from '../../../../lib/bildirimler';
import { konuBul, altKonuBul } from '../../../../lib/konular';
import { geminiCagir } from '../../../../lib/gemini';
import {
  ayniOlayMi,
  havuzuTekillestir,
  analizeUygunHaberler,
  kritikleriSec,
  onemDegerlendir,
  ozelIsimleriCikar,
  urlAnahtari,
  yayinciGuvenilirlikPuani,
} from '../../../../lib/haberSecimi';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Küresel ve yerel RSS haber kaynakları
import { RSS_KAYNAKLARI } from '../../../../lib/rssKaynaklari';
import { rssXmlGuvenliCek, rssIzinliHostlariOlustur } from '../../../../lib/rssGuvenliCek';
import { gdeltKesifAra } from '../../../../lib/gdeltKesif';
import { ongoruNormalize, ongoruDegerlendirmeGecerliMi } from '../../../../lib/ongoru';
import { somutEtkiTemizle, olasiEtkilerTemizle } from '../../../../lib/somutEtki';

// RSS metinlerindeki HTML varlıkları: Bing başlıkları "&#231;" gibi sayısal
// varlıklar, bağlantıları "&amp;" ile geliyor. Çözülmezse T24 bağlantısı
// Bing yönlendirmesinde kalıyor ve başlık bozuk görünüyor.
function varlikCoz(metin) {
  return String(metin || '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
}

// Bing Haberler RSS bağlantıları kendi yönlendirmesini kullanır; hedef adresi
// "url" parametresinden alırız. Böylece kaynak adı ve orijinal bağlantı doğru kalır.
function gercekBaglanti(link) {
  try {
    const u = new URL(link);
    if (/bing\.com$/i.test(u.hostname) && u.pathname.includes('apiclick')) {
      const hedef = u.searchParams.get('url');
      if (hedef && /^https?:\/\//i.test(hedef)) return hedef;
    }
    return link;
  } catch {
    return link;
  }
}

function ortakAktorSayisi(aday, mevcut) {
  const set = new Set((aday?.kilit_aktorler || []).map((x) => String(x).toLowerCase()));
  return (mevcut?.kilit_aktorler || []).filter((x) => set.has(String(x).toLowerCase())).length;
}

// Olay ailesi eşleşmesi iki ortak aktörden ibaret değildir; iki ayrı
// diplomatik gelişmede Türkiye ve ABD ortak aktör olabilir. Aynı aileye
// bağlamak için konu ekseni, iki ortak aktör, başlıkta iki ortak özel isim ve
// en az 0,5 başlık benzerliği birlikte aranır. Açık olay kimliği varsa
// yalnızca aynı olay_id eşleşir; bu ilk ve kesin ölçüttür.
function olayAilesiMi(aday, mevcut, konuEkseni) {
  if (!mevcut) return false;
  if (mevcut.olay_id && aday.olay_id) {
    return String(aday.olay_id) === String(mevcut.olay_id);
  }
  if (mevcut.konu_ekseni && konuEkseni && mevcut.konu_ekseni !== konuEkseni) return false;
  if (ortakAktorSayisi(aday, mevcut) < 2) return false;

  const adayIsimler = ozelIsimleriCikar(aday.baslik);
  const mevcutIsimler = ozelIsimleriCikar(mevcut.baslik);
  let ortakIsim = 0;
  adayIsimler.forEach((isim) => {
    if (mevcutIsimler.has(isim)) ortakIsim += 1;
  });
  if (ortakIsim < 2) return false;

  return ayniOlayMi(
    { baslik: aday.baslik, net_bilgi: aday.net_bilgi || '', kaynak_url: aday.kaynak_url || null },
    mevcut
  ).skor >= 0.5;
}

/**
 * Karşıt tezleri temizler. Boş veya çok kısa alanlar atılır; böylece
 * dayanağı olmayan bir haber için zorlama "kör nokta" kaydı oluşmaz.
 */

function temizTezler(tezler) {
  if (!tezler || typeof tezler !== 'object') return {};
  const temiz = {};
  ['bati_okumasi', 'bolgesel_okuma', 'kor_nokta'].forEach((alan) => {
    const deger = typeof tezler[alan] === 'string' ? tezler[alan].trim() : '';
    if (deger.length >= 20) temiz[alan] = deger;
  });
  if (Object.keys(temiz).length === 0) return {};
  temiz.guven = tezler.guven === 'orta' ? 'orta' : 'yuksek';
  return temiz;
}

const RSS_IZINLI_HOSTLAR = rssIzinliHostlariOlustur(RSS_KAYNAKLARI);
const RSS_KAYNAK_SAGLIK = new Map();

async function sinirliParalelCalistir(liste, eszamanlilik, islem) {
  const sonuc = new Array(liste.length);
  let siradaki = 0;
  const isciSayisi = Math.min(Math.max(1, eszamanlilik), liste.length);
  await Promise.all(Array.from({ length: isciSayisi }, async () => {
    while (true) {
      const index = siradaki++;
      if (index >= liste.length) return;
      sonuc[index] = await islem(liste[index]);
    }
  }));
  return sonuc;
}

async function rssCek(kaynak) {
  const baslangic = Date.now();
  try {
    const xml = await rssXmlGuvenliCek(kaynak, { izinliHostlar: RSS_IZINLI_HOSTLAR });
    const items = [...xml.matchAll(/<item[\s\S]*?<\/item>/gi)].slice(0, 8);
    const sonuc = items.map((m) => {
      const blok = m.at(0);
      const title = (blok.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/i)?.at(1) ||
                     blok.match(/<title>([\s\S]*?)<\/title>/i)?.at(1) || '').trim();
      const link = (blok.match(/<link><!\[CDATA\[([\s\S]*?)\]\]><\/link>/i)?.at(1) ||
                    blok.match(/<link>([\s\S]*?)<\/link>/i)?.at(1) || '').trim();
      // Metadata-only kaynaklarda açıklama metni hiç ayrıştırılmaz; yalnız başlık ve özgün URL kullanılır.
      const desc = kaynak.metadataOnly ? '' :
        (blok.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/i)?.at(1) ||
         blok.match(/<description>([\s\S]*?)<\/description>/i)?.at(1) || '')
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 260);
      return {
        kaynak: kaynak.ad,
        title: varlikCoz(title).replace(/\s+-\s+[^-]{2,30}$/, '').trim(),
        link: gercekBaglanti(varlikCoz(link)),
        desc: varlikCoz(desc),
        metadataOnly: kaynak.metadataOnly === true || !Boolean(varlikCoz(desc)),
      };
    }).filter((x) => x.title && x.link && /^https:\/\//i.test(x.link));

    RSS_KAYNAK_SAGLIK.set(kaynak.ad, {
      ok: true,
      haber: sonuc.length,
      sureMs: Date.now() - baslangic,
    });
    return sonuc;
  } catch (error) {
    RSS_KAYNAK_SAGLIK.set(kaynak.ad, {
      ok: false,
      haber: 0,
      sureMs: Date.now() - baslangic,
      hata: String(error.message || 'RSS hatası').slice(0, 160),
    });
    console.warn('RSS kaynağı atlandı: ' + kaynak.ad + ' — ' + error.message);
    return [];
  }
}

// Mükerrer kontrolü tüm arşive bakmalı. Eskiden yalnızca son 300 kayıt
// okunuyordu; 300'den eski bir olay yeniden gündeme gelince mükerrer olarak
// yakalanmıyordu. Artık kayıtlar 500'lük sayfalar hâlinde sonuna kadar okunur.
const SAYFA_BOYUTU = 500;
const EN_FAZLA_KARSILASTIRMA = 6000;

async function tumHaberleriGetir(supabase) {
  const hepsi = [];
  for (let baslangic = 0; baslangic < EN_FAZLA_KARSILASTIRMA; baslangic += SAYFA_BOYUTU) {
    const { data, error } = await supabase
      .from('haberler')
      .select('id, kategori, baslik, net_bilgi, kaynak_url, kilit_aktorler, ongoruler, created_at, olay_id, konu_ekseni')
      .order('created_at', { ascending: false })
      .range(baslangic, baslangic + SAYFA_BOYUTU - 1);

    if (error) throw new Error(`Mükerrer havuzu okunamadı: ${error.message}`);
    if (!data || data.length === 0) break;
    hepsi.push(...data);
    if (data.length < SAYFA_BOYUTU) break;
  }
  return hepsi;
}

function dengeliHavuzOlustur(kaynakListeleri, mevcutUrlAnahtarlari, maxLimit = 36) {
  const dengeliListe = [];
  const maxUzunluk = Math.max(...kaynakListeleri.map((l) => l.length), 0);

  for (let i = 0; i < maxUzunluk; i++) {
    for (const liste of kaynakListeleri) {
      const haber = liste[i];
      if (haber && !mevcutUrlAnahtarlari.has(urlAnahtari(haber.link))) {
        dengeliListe.push(haber);
        if (dengeliListe.length >= maxLimit) return dengeliListe;
      }
    }
  }
  return dengeliListe;
}

export async function GET(request) {
  const yetki = await istekYetkiliMi(request);
  if (!yetki.ok) {
    return NextResponse.json({ error: yetki.hata }, { status: yetki.status });
  }

  // Elle tetiklemede kullanıcı başına 5 dakikada 1 tarama. Cron anahtarı sınırsız.
  if (yetki.tur === 'kullanici') {
    const sinir = await hizSiniriAsildiMi(`cron-guncelle:${yetki.kullanici.id}`, {
      sinir: 1,
      pencereMs: 5 * 60 * 1000,
    });
    if (sinir.asildi) {
      return NextResponse.json(
        { ok: false, bekleme: true, hata: sinirMesaji(sinir.kalanSaniye) },
        { status: 429 }
      );
    }
  }

  try {
    const supabase = getServiceSupabase();

    const tumMevcutListe = await tumHaberleriGetir(supabase);

    if (tumMevcutListe.length > 0) {
      const enSonTarih = new Date(tumMevcutListe.at(0).created_at).getTime();
      if (Date.now() - enSonTarih < 10 * 60 * 1000) {
        return NextResponse.json({ bekleme: true, mesaj: 'Akış zaten güncel (son 10 dk içinde tarandı).' });
      }
    }

    const mevcutUrlAnahtarlari = new Set(
      tumMevcutListe.map((h) => h.kaynak_url).filter(Boolean).map(urlAnahtari)
    );

    // Tarih ve kısa olgusal bağlam, olay geçmişinin yalnızca başlıklardan çıkarılmasını önler.
    const sonBasliklarOzet = tumMevcutListe
      .slice(0, 100)
      .map((h) => {
        const tarih = h.created_at ? new Date(h.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' }) : 'Tarih belirtilmemiş';
        const ozet = String(h.net_bilgi || h.arka_plan || '').replace(/\\s+/g, ' ').trim().slice(0, 360);
        return `- [${tarih} · ${h.kategori || 'Gündem'}] ${h.baslik}${ozet ? `\\n  Doğrulanmış kısa bağlam: ${ozet}` : ''}`;
      })
      .join('\\n');

    const bekleyenOngoruler = tumMevcutListe
      .filter((h) =>
        h.ongoruler?.tahmin &&
        h.ongoruler?.durum === 'bekliyor' &&
        h.ongoruler?.basari_kosulu &&
        h.ongoruler?.olculebilir_gosterge &&
        h.ongoruler?.hedef_tarih
      )
      .slice(0, 10);

    const ongoruSonTarih = (ongoru) => {
      const tarih = ongoru?.gecerlilik_tarihi || ongoru?.son_degerlendirme_tarihi;
      return tarih ? String(tarih).slice(0, 10) : 'belirtilmedi';
    };

    const [rssSonuclari, gdeltSonuclari] = await Promise.all([
      sinirliParalelCalistir(RSS_KAYNAKLARI, 24, rssCek),
      gdeltKesifAra({
        query: '("diplomacy" OR "conflict" OR "election" OR "trade" OR "sanctions")',
        maxRecords: 50,
        timespan: '24h',
      }).then((makaleler) => makaleler.map((haber) => ({
        kaynak: 'GDELT keşif',
        title: haber.baslik,
        link: haber.kaynakUrl,
        desc: [haber.yayinci && `Yayıncı: ${haber.yayinci}`, haber.ulke && `Ülke: ${haber.ulke}`, haber.dil && `Dil: ${haber.dil}`].filter(Boolean).join(' · '),
      }))).catch((error) => {
        console.warn('GDELT keşif geçici olarak kullanılamadı:', error.message);
        return [];
      }),
    ]);
    // GDELT yalnızca keşif/kapsam sinyali üretir. İndekslediği yayıncıların
    // kullanım izni ayrı doğrulanmadığı için sonuçları otomatik yayın havuzuna
    // sokmuyoruz; böylece tek başına GDELT kaydı haber yayımlatamaz.
    const gdeltKesifOzeti = {
      bulunan: gdeltSonuclari.length,
      yayincilar: [...new Set(gdeltSonuclari.map((haber) => haber.desc.match(/Yayıncı: ([^·]+)/)?.[1]?.trim()).filter(Boolean))].slice(0, 12),
    };
    console.info('GDELT keşif özeti:', JSON.stringify(gdeltKesifOzeti));
    const rssSaglikKayitlari = [...RSS_KAYNAK_SAGLIK.entries()].map(([ad, durum]) => ({ ad, ...durum }));
    const rssSaglikOzeti = {
      toplamKaynak: RSS_KAYNAKLARI.length,
      basariliKaynak: rssSaglikKayitlari.filter((x) => x.ok).length,
      hataliKaynak: rssSaglikKayitlari.filter((x) => !x.ok).length,
      bulunanHaber: rssSaglikKayitlari.reduce((toplam, x) => toplam + x.haber, 0),
      ortalamaSureMs: rssSaglikKayitlari.length
        ? Math.round(rssSaglikKayitlari.reduce((toplam, x) => toplam + x.sureMs, 0) / rssSaglikKayitlari.length)
        : 0,
      hatalar: rssSaglikKayitlari.filter((x) => !x.ok).slice(0, 10).map(({ ad, hata }) => ({ ad, hata })),
    };
    console.info('RSS kaynak sağlık özeti:', JSON.stringify(rssSaglikOzeti));
    const dengeliHavuz = dengeliHavuzOlustur(rssSonuclari, mevcutUrlAnahtarlari, 102);

    // Önceki 30 dakikalık taramalarda eklenen haberler de RSS havuzundan
    // çıkarılır. Böylece mükerrer adaylar Gemini'ye gönderilmeden elenir.
    // En güncel 500 kayıt ön kontrol için yeterlidir; aşağıdaki son kontrol
    // ise tüm arşiv üzerinde çalışmaya devam eder.
    const guncelHaberler = tumMevcutListe.slice(0, 500);
    const mevcutlaEslesenHamHaberler = [];
    const yeniHamHaberler = [];
    for (const haber of dengeliHavuz) {
      const eslesen = guncelHaberler.find((mevcut) =>
        ayniOlayMi(
          { baslik: haber.title, net_bilgi: haber.desc, kaynak_url: haber.link },
          mevcut
        ).ayni
      );
      if (eslesen) {
        mevcutlaEslesenHamHaberler.push({ baslik: haber.title, benzer: eslesen.baslik });
      } else {
        yeniHamHaberler.push(haber);
      }
    }

    // Aynı olayı anlatan ajans haberleri tek temsilciye indirilir; her
    // temsilci kaç bağımsız kaynakta çıktığını taşır. Bu hem prompt'u
    // kısaltır hem de bağımsız doğrulama göstergesini besler.
    const hamHaberler = analizeUygunHaberler(havuzuTekillestir(yeniHamHaberler));

    // Yeni haber bulunmasa bile bekleyen öngörüler değerlendirilmelidir.
    // Aksi hâlde sakin haber günlerinde 30 günlük öngörüler hiç sonuçlanmaz.
    if (hamHaberler.length === 0 && bekleyenOngoruler.length === 0) {
      return NextResponse.json({
        ok: true,
        eklenen: 0,
        detay: yeniHamHaberler.length > 0
          ? 'Yalnızca başlık/link düzeyindeki kaynaklar bulundu; bunlar olay keşfi ve başlık düzeyinde çapraz kontrol için tutuldu, içerik dayanağı olmadan AI analizine alınmadı.'
          : 'RSS kaynaklarında yeni URL bulunamadı; değerlendirilecek bekleyen öngörü de yok.',
        mevcutlaEslesenHam: mevcutlaEslesenHamHaberler.length,
        gdeltKesif: gdeltKesifOzeti,
        rssSaglik: rssSaglikOzeti,
      });
    }

    const kaynakHaritasi = new Map();
    hamHaberler.forEach((h) => {
      kaynakHaritasi.set(urlAnahtari(h.link), {
        sayi: h.kaynakSayisi || 1,
        kaynaklar: Array.isArray(h.kaynaklar) ? h.kaynaklar : [],
        kayitlar: Array.isArray(h.kaynakKayitlari) ? h.kaynakKayitlari : [],
      });
    });

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return NextResponse.json({ error: 'GEMINI_API_KEY eksik' }, { status: 500 });
    }

    const ongorulerMetni = bekleyenOngoruler.length > 0
      ? bekleyenOngoruler.map((h) => {
          const o = h.ongoruler || {};
          return [
            `[ID: ${h.id}] Haber: "${h.baslik}"`,
            `Öngörü: "${o.tahmin}"`,
            `Başlangıç durumu: "${o.baslangic_durumu || 'Belirtilmemiş'}"`,
            `Başarı koşulu: "${o.basari_kosulu}"`,
            `Doğrulama göstergesi: "${o.olculebilir_gosterge}"`,
            `Son tarih: ${ongoruSonTarih(o)}`,
          ].join(' | ');
        }).join('\n')
      : '(Ölçülebilir kriterleri bulunan bekleyen öngörü yok)';

    // Modele tüm yayıncı kayıtları verilir; başlık/link-only kayıtlar içerik kanıtı sayılmaz.
    const hamHaberAkisiMetni = hamHaberler.map((h, i) => {
      const kaynakKayitlari = h.kaynakKayitlari || [];
      const icerikYayincilari = new Set(kaynakKayitlari
        .filter((k) => !k.metadataOnly && !k.sendikasyon)
        .map((k) => k.yayinci)
        .filter(Boolean));
      const kaynakSatirlari = kaynakKayitlari.map((k) => {
        const rol = k.metadataOnly ? 'yalnız başlık/kaynak/link; içerik kanıtı değildir' : 'RSS açıklaması mevcut';
        const dagitim = k.sendikasyon ? '; sendikasyon/kopya olabilir' : '';
        const aciklama = !k.metadataOnly && k.aciklama ? ` | RSS açıklaması: ${k.aciklama}` : '';
        return `  - ${k.ad} [${rol}${dagitim}] ${k.url}${aciklama}`;
      }).join('\n');
      return `[${i + 1}] Temsilci: ${h.kaynak} | bağımsız yayıncı sayısı: ${h.kaynakSayisi} | açıklamalı bağımsız yayıncı sayısı: ${icerikYayincilari.size} | temsilci açıklama durumu: ${h.metadataOnly ? 'yok' : 'var'}
Başlık: ${h.title}
RSS açıklaması: ${h.desc || '(yok)'}
Orijinal bağlantı: ${h.link}
Kaynak kayıtları:
${kaynakSatirlari || '  - Kaynak kaydı bulunamadı'}`;
    }).join('\n\n');

    const promptTarihi = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const prompt = `Sen Siyaset Bilimi, Uluslararası İlişkiler ve Küresel Ekonomi alanında uzman kıdemli bir stratejik istihbarat başeditörüsün.
Aşağıdaki ham haber akışından analize değer en fazla 10 benzersiz haberi seç ve Türkçe olarak derinlemesine, çok boyutlu analiz et.

ULUSLARARASI GÜNDEM ÖNCELİĞİ VE TÜRKİYE DENGESİ:
1. PERSPEKTİF365'in ana editoryal odağı uluslararası gelişmeler, dış politika, diplomasi, savaş ve güvenlik, büyük güç rekabeti, küresel ekonomi, enerji, ticaret ve uluslararası kurumlardır. Önem eşiğini karşılayan yeterli haber varsa seçilen 10 haberin yaklaşık 8'i uluslararası gündemden gelsin.
2. Türkiye'nin iç gündemi göz ardı edilmesin; yeterli nitelikte gelişme varsa yaklaşık 10 haberin 2'si Türkiye'nin iç gündeminden seçilebilir. Bu bir kota değildir: önemli gelişme yoksa düşük değerli haberle doldurma.
3. Türkiye iç gündemini yalnızca parti açıklamalarına indirgeme. Vatandaşın hayatını, kamu hizmetlerini ve kurumları etkileyen somut kararları; enflasyon, bütçe, vergi, istihdam, emeklilik, tarım, eğitim, sağlık, belediyeler, yargı, kamu yönetimi, afet ve çevre gelişmelerini izle.
4. Türkiye'nin dış politika ve uluslararası ilişkiler haberlerini Türkiye iç gündemi diye etiketleme. Türkiye-AB, NATO, Suriye, Doğu Akdeniz, Türk dünyası, bölgesel diplomasi ve Ankara'nın küresel girişimleri Diplomasi, Savunma, Ekonomi veya ilgili uluslararası kategoride değerlendirilir; uluslararası gündem payına dahildir.
5. Rutin demeç, polemik, kulis, doğrulanmamış iddia ve tek cümlelik açıklamaları haber kotası doldurmak için seçme. Karar, yasa, Meclis süreci, yargı kararı, veri, bütçe, atama, uygulama değişikliği veya ölçülebilir toplumsal etki ara.
6. Türkiye iç gündeminde yeterli sayıda yüksek nitelikli gelişme yoksa 2 haber hedefini zorlamadan daha güçlü küresel haberleri seç. Farklı coğrafya ve bakış açılarını dengeli kullan.

KANIT, KAYNAK VE ÖZGÜN ANALİZ STANDARDI (ZORUNLU):
1. "RSS açıklaması mevcut" kaynakların sağlanan başlık/açıklamaları mevcut olgusal kanıttır. "yalnız başlık/kaynak/link; içerik kanıtı değildir" kayıtları yalnızca başlık düzeyinde olay keşfi/çapraz kontrol sağlar; ayrıntı, neden, aktör tutumu veya sonuç kanıtı değildir.
2. Bağımsız yayıncı sayısı ile içerik bakımından kullanılabilir kaynak sayısını karıştırma. Sendikasyon/kopya kayıtlarını bağımsız doğrulama sayma.
3. Birincil kurum açıklaması ilgili tarafın kendi beyanıdır; bağımsız doğrulama değildir. "Kurumun açıklamasına göre" diye nitele.
4. Ham başlık/açıklamada bulunmayan güncel ayrıntı, tarih, rakam, alıntı, belge, aktör niyeti veya kesin sonuç uydurma. Bilgi yoksa alanı sınırlı tut veya boş bırak.
5. "arka_plan" alanında genel tarihsel bağlamı analiz edebilirsin; güncel olaya ilişkin yeni olgular ekleme. Genel bağlamı doğrulanmış güncel olgulardan dilde ayır.
6. "karsit_tezler", "aktor_iliskileri", "kazananlar/kaybedenler" ve "ongoruler" alanlarında doluluk uğruna taraflara görüş, niyet veya pozisyon atfetme. Kanıt yetmiyorsa boş liste/string kullan.
7. Birincil bağlantıyı aynen koru. Diğer kaynakların bağlantılarını da kaynak kayıtlarında muhafaza et; kaynak sayısı tek başına doğruluk kanıtı değildir.
8. Haber metnini yeniden üretme veya RSS açıklamasını uzun biçimde kopyalama. Kısa olgusal özet ve özgün PERSPEKTİF365 sentezi yaz.
9. Tek açıklamalı kaynak varsa olgusal iddiaları o açıklamanın sınırında tut, çıkarımları değerlendirme olarak işaretle ve güven düzeyini düşür. İkinci bir başlık kaydı tek başına çok kaynaklı teyit değildir.
10. "surec_analizi" alanı haber oluşturulurken bir kez yazılacak kalıcı editoryal sentezdir. Haberin arka planını, önceki gelişmeler listesindeki ilgili haber başlıklarını ve mevcut haberin doğrulanmış ayrıntılarını kullanarak "Bu noktaya nasıl gelindi?" sorusunu 2 kısa paragrafta (100-150 kelime) yanıtla. Yalnızca başlıklardan kesin neden-sonuç çıkarma; desteklenmeyen bağlantıları ihtiyatlı ifade et. Bilgi uydurma. Başka bir haberin bağlamı yoksa bunu dürüstçe belirt ve mevcut arka planı sentezle. Bu metin haberin yayımlandığı andaki sabit bağlamıdır.

MÜKERRER & ÇAPRAZ KAYNAK ÖNLEME KURALI:
1. Aşağıdaki "SİTEMİZDE ZATEN VAR OLAN SON HABERLER" listesini (TÜM KATEGORİLER DAHİL) dikkatle tara.
2. Dili, kaynağı veya kategorisi farklı olsa bile AYNI OLAYI, AYNI AÇIKLAMAYI veya AYNI KARARI konu alan hiçbir haberi tekrar seçme. Ancak aynı konunun YENİ GELİŞMESİ (yeni karar, yeni rakam, yeni açıklama, yeni tur/ziyaret) ayrı haberdir; bunları stratejik değeri varsa seç.
3. Yeni ham haber listesinin kendi içinde de aynı olayı anlatan 2 farklı ajans haberi varsa sadece 1 tanesini seç.
4. Seçtiğin haberlerin farklı coğrafya ve kategorilere dengeli dağılmasına özen göster.
5. "kaynak_url" alanına mutlaka ilgili ham haberin URL'sini birebir kopyala.
6. Listeden yeterli sayıda farklı olay bulabiliyorsan 10'a kadar doldur; aynı olayı bölerek yapay sayı üretme.
7. Önemli bir siyasi figürün ölümü/istifası, büyük zirve veya karar gelişmesi, savaş/saldırı/patlama gibi yüksek etkili olaylar ham akışta varsa bunları mutlaka seç; düşük etkili rutin açıklamaları bunların yerine koyma.

ÇOKLU PERSPEKTİF, UZMAN GÖRÜŞÜ VE ETKİ EDİTORYAL KURALLARI:
1. Uzman görüşü yalnızca RSS kaynak açıklamasında adı ve görüşü açıkça bulunan, haberle doğrudan ilgili gerçek kişi için eklenebilir. Ad, unvan, kurum, söz veya URL uydurulamaz.
2. Siyasetçi, sözcü, taraf temsilcisi veya olaya dahil aktörü bağımsız uzman gibi sunma. Uzmanlık alanı haberle ilgili olmalı ve kaynakta doğrulanabilmeli.
3. Uzman görüşünde "X, ... değerlendirmesinde bulundu" biçiminde tarafsız aktarım yap. Doğrudan alıntı yalnızca kaynakta kelimesi kelimesine bulunuyorsa yaz.
4. Aynı olay en az iki bağımsız yayın organında yer almış ve açıklamaları gerçekten farklı vurgu/çerçeve taşıyorsa çoklu_perspektif oluştur. Her perspektif kendi URL'sine bağlanmalı.
5. Aynı ajans metninin kopyaları, sendikasyon veya farklı başlıklar perspektif farkı değildir. Anlamlı fark yoksa alan boş dizi olmalı.
6. Türkiye etkisi, cüzdan etkisi, kazananlar ve kaybedenler zorunlu değildir. Yalnızca doğrulanmış gelişmeyle doğrudan kurulabilen nedensel bağ varsa yaz.
7. "Türkiye yakından izliyor", "piyasalar etkilenebilir", "vatandaşları ilgilendiriyor" gibi genel/varsayımsal cümleler somut etki değildir. Etkinin kimleri, hangi mekanizmayla etkilediği açık değilse boş bırak.
8. "olasi_etkiler" yalnızca doğrulanmış gelişmenin doğrudan stratejik sonuçlarını içermeli; olasılık, senaryo veya genel temenniyi etki diye yazma.
9. "karsit_tezler" zorunlu değildir; belgelenmiş farklı pozisyon yoksa boş bırak. Dolu görünen analiz yerine editoryal dürüstlüğü tercih et.

ÇOKLU PERSPEKTİF VE KÖR NOKTA KURALI (ÖNEMLİ):
1. "karsit_tezler" alanını her haber için doldurmak zorunlu değildir. Elinde yeterli dayanak yoksa alanı boş string ("") olarak bırak. Boş alan normaldir.
2. Bir alanı yalnızca ham haberde açıkça geçen somut bir bilgi, belge, resmi açıklama, karar veya doğrulanmış zamanlama varsa doldur. Kendi çıkarımını gerçekmiş gibi yazma.
3. "kor_nokta" yalnızca ana akım medyanın atladığı, haberde geçen somut bir pazarlık, zamanlama veya iç siyaset hesabı varsa yazılır. Kulis, isimsiz iddia, söylenti, komplo teorisi veya spekülasyon yazma. Böyle bir bilgi yoksa kor_nokta = "".
4. Yazdığın her cümle haber metnindeki bir bilgiyle desteklenebilir olmalı. Emin değilsen alanı boş bırak.
5. "guven": bütün doldurduğun alanlar somut habere dayanıyorsa "yuksek"; en az bir alan yorum içeriyorsa "orta"; hiç alan doldurmadıysan boş string.
6. Haber akışında gerçek bir dayanak yoksa "doğrulanmış okuma" görünümü verme: uydurma cümle yerine boşluk bırak.

ÖNEM PUANLAMA (KRİTİKLİK) KURALI:
Serbest bir "1-10" hissi puanı verme. Her haber için aşağıdaki beş ölçütü ayrı ayrı puanla; sistem ağırlıklı toplamı kendisi hesaplayacak.
- "kuresel_etki" (0-4): Kaç bölgeyi/pazarı etkiliyor? 0 = yalnızca yerel ve rutin, 4 = küresel sistemik (savaş, büyük merkez bankası kararı, küresel enerji arzı).
- "kalici_sonuc" (0-4): Kalıcı kurumsal/hukuki/yapısal sonuç doğuruyor mu? 0 = günlük açıklama, 4 = sınır, ittifak, anayasa, yaptırım rejimi değişikliği.
- "aciliyet" (0-4): Şu anda karar/eylem gerektiriyor mu? 0 = geçmişe dönük özet, 4 = saatler içinde sonuç doğuracak karar veya askeri hareket.
- "turkiye_etkisi" (0-3): Türkiye haberlerinde vatandaşları, kamu kurumlarını, hukuku veya ekonomiyi doğrudan etkileyen sonuç; küresel haberlerde Türkiye'nin dış politikası, güvenliği, ticareti veya piyasalarına etkisi.
- "haber_degeri" (0-3): Olayın kendisi doğrulanmış ve somut mu? 0 = yorum/söylenti veya tek cümlelik rutin temas, 3 = doğrulanmış somut karar/gelişme.
Kritik eşiği: Ölçütlü değerlendirmede 10 üzerinden 9 veya daha yüksek puan alan haber kritiktir. Bu puanı yalnızca etkisi gerçekten güçlü ve somut gelişmelere ver. Rutin bakan görüşmesi, tekrarlanan tehdit söylemi, anket/tahmin ve zaten bilinen bir pozisyonun yeniden açıklanması düşük puan alır. Kaynak sayısı haber_degeri veya stratejik önem puanını yükseltmez; kaynak sayısı ayrı bir bağımsız doğrulama göstergesidir. haber_degeri yalnızca olayın somut ve doğrulanabilir olmasına göre puanlanır.

SİTEMİZDE ZATEN VAR OLAN SON HABERLER:
${sonBasliklarOzet || '(Henüz kayıt yok)'}

DOĞRULANMAYI BEKLEYEN GEÇMİŞ ÖNGÖRÜLER:
${ongorulerMetni}

ÖNGÖRÜ KALİTESİ — KATI EDİTORYAL STANDART:
Bugünün tarihi ${promptTarihi}. Her habere öngörü üretmek zorunda değilsin; ölçülebilir ve haberin dayanaklarından çıkarılabilir bir sonuç yoksa ongoruler alanını boş bırak.
1. Öngörü tek bir somut, dışarıdan gözlenebilir ve yanlışlanabilir sonuç olmalı. "Gerilim artabilir", "baskı sürebilir", "görüşmeler devam edebilir", "yeni adımlar atılabilir", "süreç ilerleyebilir", "muhtemelen gerçekleşir" gibi ihtimal, eğilim, niyet veya genel yorumları öngörü diye yazma.
2. Bir aktörün ne yapacağı veya hangi sonucun ortaya çıkacağı açıkça belirtilmeli. Kurum/ülke/kişi + somut eylem/karar + mümkünse sayı/oran/tutar/eşik + son tarih formatını kullan. Örnek: "2027 yılı net asgari ücretinin 30.000 TL veya üzerinde açıklanması." / "ABD Hazine Bakanlığının İran bağlantılı en az üç kuruluşa yeni yaptırım açıklaması."
3. Her tahmin için "baslangic_durumu", "basari_kosulu" ve "olculebilir_gosterge" alanlarını doldur. Başarı koşulu ikili ve açık olmalı: hangi somut olay olursa tuttu, olmazsa tutmadı sayılacak? Kısmi gerçekleşme hangi ölçülebilir bölümün karşılandığıyla açıklanmalı. Başlangıç verisi bilinmiyorsa sayı uydurma; "başlangıç verisi: kaynakta belirtilmiyor" yaz.
4. "olculebilir_gosterge" yalnızca izlenecek kanıt türünü/kurum kaydını belirtmeli (resmî karar, yayımlanmış tarife, açıklanan net tutar, imzalanmış anlaşma, yayımlanan yaptırım listesi vb.). "Haberlerde yer alması" tek başına yeterli değil.
5. Hedef tarihi bugünden sonraki 1-30 gün içinde gerçek YYYY-MM-DD tarihi olarak ver. Bu tarih tahminin gerçekleşmesi için son tarihtir. Olasılığı 5-95 arasında tam sayı olarak ver; olasılık hiçbir koşulda gerçekleşme kanıtı değildir.
6. Tahmin zaten olmuş bir olayı tekrar etmemeli. Mevcut haberin kesinleşmiş bilgisini gelecek tahmini gibi sunma. Bir tahmin ancak açık bir başarı koşulu ve son tarih ile anlamlıysa yaz.
7. Tahmin dilinde "olabilir", "muhtemel", "bekleniyor", "sürebilir", "artabilir", "gündeme gelebilir" gibi kaçamak ifadeler kullanma. Tahmini olasılık alanı taşır; cümle somut sonucu tarif eder.

ÖNGÖRÜ SONUÇ DENETİMİ — YANLIŞ POZİTİFİ ENGELLE:
Aşağıdaki bekleyen öngörüler yalnızca tahmin, başarı koşulu, gösterge ve son tarih birlikte verilmişse değerlendirilebilir.
1. Bir olayın muhtemel görünmesi, analistlerin beklemesi, aktörün niyet açıklaması, hazırlık yapması, görüşme/tehdit/teklif veya sürecin devam etmesi "tuttu" değildir. Sonucun gerçekten meydana geldiğini gösteren yayımlanmış somut kanıt gerekir.
2. "tuttu", yalnızca başarı koşulunun tamamı gerçekleştiyse seçilebilir. "kismen", yalnızca ölçülebilir bir bölümü gerçekleştiyse seçilebilir. "degisti", yalnızca öngörünün dayandığı senaryoyu değiştiren somut yeni olay varsa seçilebilir.
3. Gerçekleşme kanıtı olarak yalnızca aşağıdaki yeni haber akışında açıklaması bulunan, sendikasyon/kopya olmayan bir kaynak kaydının URL'sini "kanit_url" alanında aynen ver. Yalnızca başlık/link kaydı kanıt değildir. Kanıt cümlesi, hangi somut sonucun hangi başarı koşulunu karşıladığını açıkça yazmalı.
4. Kaynak yalnızca olasılık, beklenti, kulis, yorum, niyet veya tahmin bildiriyorsa hiçbir gerçekleşme durumu verme; öngörüyü bekliyor bırak.
5. Son tarih henüz geçmediyse "belirsiz" deme. Son tarih geçtikten sonra da yeterli kanıt bulunamazsa "belirsiz" seçilebilir. Son tarihten önce somut sonuç gerçekten gerçekleşmiş ve kaynakla doğrulanmışsa değerlendirme yapılabilir.
6. Öngörüyü değerlendirmek için yeterli kanıt yoksa JSON listesine hiç ekleme. Kanıt URL'si uydurma veya yeni haber akışında bulunmayan bir bağlantıyı kullanma.
7. Önceki öngörüler için değerlendirme kanıtı, yeni haber akışındaki kaynak açıklamalarından gelmeli; eski haber başlığı, öngörü olasılığı veya kendi yorumun kanıt değildir.

YENİ HAM HABER AKIŞI (her yayıncının bağlantısı ve varsa kısa RSS açıklaması ayrı gösterilir):
${hamHaberAkisiMetni}

Çıktıyı SADECE geçerli bir JSON objesi olarak döndür:
{
  "yeni_haberler": [
    {
      "kategori": "Tek konu seç: Türkiye Gündemi | Siyaset | Diplomasi | Ekonomi | Finans | Savunma | Güvenlik | Enerji | Ticaret | Sanayi | Teknoloji | Dijital | Hukuk | Kamu | Yönetişim | Göç | Toplum | Sağlık | Çevre | Bölgesel Krizler | Küresel Düzen. Türkiye içindeki gelişmelerde Türkiye Gündemi; Türkiye'nin dış ilişkilerinde ilgili konu kategorisini seç. Birleşik ad yazma.",
      "konu_ekseni": "turkiye" | "siyaset" | "diplomasi" | "ekonomi" | "finans" | "savunma" | "guvenlik" | "enerji" | "ticaret" | "sanayi" | "teknoloji" | "dijital" | "hukuk" | "kamu" | "yonetim" | "goc" | "toplum" | "saglik" | "cevre" | "bolge" | "kuresel",
      "baslik": "Çarpıcı, ciddi gazete manşeti",
      "net_bilgi": "Olayın ne olduğunu özetleyen 2 net cümle",
      "arka_plan": "Olayın tarihsel, diplomatik ve jeopolitik arka planını açıklayan 2 paragraf (paragraflar arası \\n\\n kullan)",
      "surec_analizi": "Bu noktaya nasıl gelindiğini anlatan, önceki ilgili haber başlıkları ve mevcut haberin doğrulanmış bilgileriyle sınırlı, 2 kısa paragraf ve 100-150 kelimelik kalıcı sentez",
      "karsit_tezler": {
        "bati_okumasi": "Washington/Brüksel ve küresel piyasaların bu olayı nasıl okuduğu (1-2 net cümle)",
        "bolgesel_okuma": "Ankara, Moskova, Pekin veya ilgili bölgesel aktörlerin karşı perspektifi (1-2 net cümle)",
        "kor_nokta": "Yalnızca haberde geçen somut bir pazarlık, zamanlama veya iç siyaset hesabı varsa (1-2 net cümle); yoksa boş string",
        "guven": "yuksek" | "orta"
      },
      "somut_etki": {
        "turkiye_etkisi": "Yalnızca doğrulanmış, doğrudan ve somut etki varsa yaz; yoksa boş string",
        "cuzdan_etkisi": "Yalnızca fiyat, ücret, vergi, istihdam veya gündelik yaşama doğrudan etki varsa yaz; yoksa boş string",
        "kazananlar": [],
        "kaybedenler": []
      },
      "uzman_gorusleri": [
        {
          "uzman_adi": "Kaynak açıklamasında açıkça adı geçen uzman",
          "unvan": "Kaynakta doğrulanan unvan",
          "kurum": "Kaynakta doğrulanan kurum",
          "uzmanlik_alani": "Haberle ilgili uzmanlık alanı",
          "degerlendirme": "Kaynağa sadık kısa özet",
          "dogrudan_alinti": "Kaynakta birebir bulunan kısa ifade; yoksa boş string",
          "kaynak_adi": "Yayın organı",
          "kaynak_url": "Uzman açıklamasının tam URL'si"
        }
      ],
      "coklu_perspektif": [
        {
          "kaynak_adi": "Bağımsız yayın organı",
          "kaynak_url": "Bu olayla ilgili tam URL",
          "yaklasim": "Kaynak açıklamasındaki farklı vurgu",
          "öne_cikardigi_nokta": "Açıklamada somut olarak öne çıkarılan husus"
        }
      ],
      "ongoruler": {
        "tahmin": "Tek ve somut sonuç; aktör + eylem/karar + mümkünse ölçülebilir eşik",
        "baslangic_durumu": "Tahmin anındaki ölçülebilir mevcut durum veya kaynakta belirtilmediği bilgisi",
        "basari_kosulu": "Hangi tek somut sonuç gerçekleşirse tam başarılı sayılacağı; açık ve yanlışlanabilir kriter",
        "olasilik": 65,
        "hedef_tarih": "Gerçek bir YYYY-MM-DD son tarihi",
        "olculebilir_gosterge": "Başarı koşulunu doğrulayacak resmî veri, karar veya yayımlanmış kayıt",
        "tetikleyici": "Tahmini değiştirebilecek somut gelişme",
        "durum": "bekliyor",
        "kanit": "",
        "kanit_url": ""
      },
      "olasi_etkiler": ["Stratejik sonuç 1", "Stratejik sonuç 2"],
      "kilit_aktorler": ["İsim/Kurum (Görevi/Rolü)"],
      "aktor_iliskileri": [
        {
          "aktor_a": "Aktör A",
          "aktor_b": "Aktör B",
          "tur": "diplomatik iş birliği | ekonomik ortaklık | askeri iş birliği | rekabet | çatışma | müzakere | stratejik bağımlılık",
          "kanit": "İlişki türünü destekleyen haberden kısa cümle"
        }
      ],
      "onem_degerlendirmesi": {
        "kuresel_etki": 0-4 arası tam sayı,
        "kalici_sonuc": 0-4 arası tam sayı,
        "aciliyet": 0-4 arası tam sayı,
        "turkiye_etkisi": 0-3 arası tam sayı,
        "haber_degeri": 0-3 arası tam sayı,
        "gerekce": "Puanlamayı tek cümleyle gerekçelendir"
      },
      "kaynak_url": "Haberin orijinal URL'si"
    }
  ],
  "dogrulanan_ongoruler": [
    {
      "id": "Bekleyen öngörünün ID'si",
      "durum": "tuttu" | "kismen" | "degisti" | "belirsiz",
      "kanit": "Gerçekleşen somut olguyu ve başarı koşuluyla ilişkisini açıklayan kanıt cümlesi",
      "kanit_url": "Yeni haber akışında açıklaması bulunan, sendikasyon olmayan kaydın URL'si; belirsiz için boş olabilir"
    }
  ]
}`;

    // Toplam süre bütçesi: route maxDuration = 60 sn. Model yavaşlarsa
    // fonksiyon kesilip hiçbir şey yazılmadan çıkmayalım; kalan sürede
    // kayıt ve bildirim adımları tamamlansın.
    const geminiSonuc = await geminiCagir({
      apiKey,
      prompt,
      json: true,
      temperature: 0.2,
      maxOutputTokens: 16384,
      butceMs: 38000,
    });
    if (!geminiSonuc.ok) {
      return NextResponse.json({
        ok: false,
        eklenen: 0,
        hata: geminiSonuc.hata,
      });
    }

    const rawText = geminiSonuc.metin;

    const temizJson = rawText
      .replace(/```json|```/g, '')
      .replace(/,\s*([}\]])/g, '$1')
      .trim();

    let sonucObj;
    try {
      sonucObj = JSON.parse(temizJson);
    } catch {
      const kurtarilanHaberler = [];
      const eslesmeler = temizJson.match(/\{\s*"kategori"[\s\S]*?"kaynak_url"\s*:\s*"[^"]*"\s*\}/g) || [];
      for (const parca of eslesmeler) {
        try {
          kurtarilanHaberler.push(JSON.parse(parca.replace(/,\s*([}\]])/g, '$1')));
        } catch {}
      }
      sonucObj = { yeni_haberler: kurtarilanHaberler, dogrulanan_ongoruler: [] };
    }

    // Yalnızca açıklaması bulunan, sendikasyon olmayan güncel RSS kayıtları
    // gerçekleşme kanıtı olabilir. Başlık/link-only kayıtları kanıt sayma.
    const kanitKaynaklari = hamHaberler.flatMap((h) => [
      { url: h.link, ad: h.kaynak, aciklama: h.desc, metadataOnly: h.metadataOnly, sendikasyon: false },
      ...(Array.isArray(h.kaynakKayitlari) ? h.kaynakKayitlari : []),
    ]).filter((k) =>
      k.url &&
      !k.metadataOnly &&
      !k.sendikasyon &&
      typeof k.aciklama === 'string' &&
      k.aciklama.trim().length >= 30
    );

    const guncellenenOngoruler = (Array.isArray(sonucObj.dogrulanan_ongoruler) ? sonucObj.dogrulanan_ongoruler : [])
      .filter((dog) => dog.id && ['tuttu', 'kismen', 'degisti', 'belirsiz'].includes(dog.durum))
      .map((dog) => ({
        dog,
        haber: bekleyenOngoruler.find((x) => String(x.id) === String(dog.id)),
      }))
      .filter(({ dog, haber }) => haber && ongoruDegerlendirmeGecerliMi({
        dog,
        haber,
        kanitKaynaklari,
        now: new Date(),
      }));

    if (guncellenenOngoruler.length > 0) {
      await Promise.all(guncellenenOngoruler.map(({ dog, haber }) =>
        supabase
          .from('haberler')
          .update({
            ongoruler: {
              ...haber.ongoruler,
              durum: dog.durum,
              kanit: dog.kanit || '',
              kanit_url: dog.kanit_url || '',
              degerlendirme_tarihi: new Date().toISOString(),
            },
          })
          .eq('id', haber.id)
      ));

      // Sonuç bildirimi yalnızca ilgili öngörüyü takip listesine ekleyen kullanıcılara gider.
      try {
        const { data: tumAbonelikler } = await supabase
          .from('bildirim_abonelikleri')
          .select('id, user_id, endpoint, p256dh, auth');
        const gecerliAbonelikler = (tumAbonelikler || []).filter((a) => a.user_id && a.p256dh && a.auth);

        for (const { dog, haber } of guncellenenOngoruler) {
          const { data: takipler } = await supabase
            .from('ongoru_takipleri')
            .select('user_id')
            .eq('haber_id', haber.id);
          const takipciIdleri = new Set((takipler || []).map((x) => x.user_id).filter(Boolean));
          if (!takipciIdleri.size) continue;

          const payload = {
            title: dog.durum === 'tuttu' ? 'PERSPEKTİF • Öngörü gerçekleşti' : 'PERSPEKTİF • Öngörü sonucu güncellendi',
            body: `“${haber.baslik}” öngörüsü: ${dog.durum}.`,
            url: `/haber/${haber.id}`,
          };
          // Takip eden kullanıcı uygulama kutusuna sonucu push aboneliği olmasa da alır.
          const { error: kayitHatasi } = await supabase.from('uygulama_bildirimleri').insert(
            [...takipciIdleri].map((user_id) => ({
              user_id,
              title: payload.title,
              body: payload.body,
              url: payload.url,
            }))
          );
          if (kayitHatasi) console.error('Takip edilen öngörü uygulama bildirimi kaydedilemedi:', kayitHatasi.message);

          const hedefler = gecerliAbonelikler.filter((a) => takipciIdleri.has(a.user_id));
          if (!hedefler.length) continue;
          await abonelereBildirimGonder({
            supabase,
            abonelikler: hedefler,
            payload: JSON.stringify(payload),
            uygulamaKaydiYaz: false,
          });
        }
      } catch (bildirimHatasi) {
        console.error('Takip edilen öngörü bildirimi gönderilemedi:', bildirimHatasi.message);
      }
    }

    const adayHaberler = Array.isArray(sonucObj.yeni_haberler) ? sonucObj.yeni_haberler : [];
    if (adayHaberler.length === 0) {
      return NextResponse.json({
        ok: true,
        eklenen: 0,
        model: geminiSonuc.model,
        detay: `Ham haber: ${hamHaberler.length}, model yeni aday üretmedi.`,
        gdeltKesif: gdeltKesifOzeti,
        rssSaglik: rssSaglikOzeti,
        ornekCikti: temizJson.slice(0, 300),
      });
    }

    const onaylananHaberler = [];
    const degerlendirilenler = [];
    const reddedilenler = [];
    // Karşılaştırma havuzu: veritabanındaki tüm haberler (sayfalanmış tam
    // okuma) + bu taramada kabul edilen adaylar.
    const karsilastirmaHavuzu = [...tumMevcutListe];

    for (const aday of adayHaberler) {
      if (onaylananHaberler.length >= 10) break;
      if (!aday.baslik || !aday.net_bilgi) continue;
      if (aday.kaynak_url && mevcutUrlAnahtarlari.has(urlAnahtari(aday.kaynak_url))) continue;

      let enYakin = null;
      for (const mevcut of karsilastirmaHavuzu) {
        const karsilastirma = ayniOlayMi(aday, mevcut);
        if (!karsilastirma.ayni) continue;
        if (!enYakin || karsilastirma.skor > enYakin.skor) {
          enYakin = { mevcut, skor: karsilastirma.skor, neden: karsilastirma.neden };
        }
      }

      if (enYakin) {
        reddedilenler.push({
          baslik: aday.baslik,
          skor: Number(enYakin.skor.toFixed(2)),
          neden: enYakin.neden,
          benzer: enYakin.mevcut.baslik,
        });
        continue;
      }

      // Birleşik kategori adlarını tek konuya ayır: "Siyaset & Diplomasi"
      // gibi etiketler kaydedilmez.
      const hamKategori = String(aday.kategori || '').trim();
      const konu = konuBul({
        kategori: hamKategori,
        konu_ekseni: aday.konu_ekseni,
        baslik: aday.baslik,
        net_bilgi: aday.net_bilgi,
        arka_plan: aday.arka_plan,
        kilit_aktorler: aday.kilit_aktorler,
      });
      // Kategori ve konu ekseni tek sınıflandırma sonucundan yazılır;
      // eski etiketlerle eksen uyuşmazlığı oluşmaz.
      const kategori = konu.ad;
      const konuEkseni = konu.id;

      const kaynakBilgisi = aday.kaynak_url
        ? kaynakHaritasi.get(urlAnahtari(aday.kaynak_url))
        : null;
      const kapsam = kaynakBilgisi?.sayi || 1;

      let eslesenOlay = null;
      for (const mevcut of karsilastirmaHavuzu) {
        if (olayAilesiMi(aday, mevcut, konuEkseni)) {
          eslesenOlay = mevcut;
          break;
        }
      }

      let olayId;
      if (eslesenOlay) {
        if (!eslesenOlay.olay_id) {
          const yeniOlayId = eslesenOlay.id ? String(eslesenOlay.id) : crypto.randomUUID();
          await supabase.from('haberler').update({ olay_id: yeniOlayId }).eq('id', eslesenOlay.id);
          eslesenOlay.olay_id = yeniOlayId;
        }
        olayId = eslesenOlay.olay_id || (eslesenOlay.id ? String(eslesenOlay.id) : crypto.randomUUID());
      } else {
        olayId = crypto.randomUUID();
      }

      const yayinciPuani = yayinciGuvenilirlikPuani(kaynakBilgisi?.kaynaklar || []);
      const onem = onemDegerlendir(aday, kapsam, yayinciPuani);

      // Sisteme yalnızca önem puanı 5 ve üzerindeki haberler eklenir.
      if (onem.puan < 5) {
        reddedilenler.push({
          baslik: aday.baslik,
          skor: onem.puan,
          neden: 'Önem puanı 5’in altında',
        });
        continue;
      }

      const yeniKayit = {
        kategori,
        konu_ekseni: konuEkseni,
        baslik: aday.baslik,
        net_bilgi: aday.net_bilgi,
        arka_plan: aday.arka_plan || '',
        surec_analizi: typeof aday.surec_analizi === 'string' && aday.surec_analizi.trim().length >= 100 && aday.surec_analizi.trim().length <= 1800 ? aday.surec_analizi.trim() : '',
        karsit_tezler: temizTezler(aday.karsit_tezler),
        somut_etki: somutEtkiTemizle(aday.somut_etki),
        uzman_gorusleri: Array.isArray(aday.uzman_gorusleri) ? aday.uzman_gorusleri.map((g) => {
          const kaynak = (kaynakBilgisi?.kayitlar || []).find((k) =>
            !k.metadataOnly && !k.sendikasyon && k.url === g?.kaynak_url &&
            typeof k.aciklama === 'string' &&
            g?.uzman_adi && k.aciklama.toLocaleLowerCase('tr-TR').includes(String(g.uzman_adi).toLocaleLowerCase('tr-TR')) &&
            g?.unvan && k.aciklama.toLocaleLowerCase('tr-TR').includes(String(g.unvan).toLocaleLowerCase('tr-TR')) &&
            g?.kurum && k.aciklama.toLocaleLowerCase('tr-TR').includes(String(g.kurum).toLocaleLowerCase('tr-TR')) &&
            g?.degerlendirme && String(g.degerlendirme).length >= 25
          );
          if (!kaynak) return null;
          const dogrudanAlinti = String(g.dogrudan_alinti || '').trim();
          return {
            ...g,
            kaynak_adi: kaynak.ad || g.kaynak_adi || '',
            kaynak_url: kaynak.url,
            dogrudan_alinti: dogrudanAlinti && kaynak.aciklama.includes(dogrudanAlinti) ? dogrudanAlinti : '',
          };
        }).filter(Boolean).slice(0, 4) : [],
        coklu_perspektif: (() => {
          const adaylar = Array.isArray(aday.coklu_perspektif) ? aday.coklu_perspektif : [];
          const dogrulanan = adaylar.map((p) => {
            const kaynak = (kaynakBilgisi?.kayitlar || []).find((k) =>
              !k.metadataOnly && !k.sendikasyon && k.url === p?.kaynak_url &&
              typeof k.aciklama === 'string' && k.aciklama.trim().length >= 50
            );
            if (!kaynak || !p?.yaklasim || !p?.öne_cikardigi_nokta) return null;
            let yayinci = kaynak.yayinci || '';
            try { yayinci = yayinci || new URL(kaynak.url).hostname; } catch {}
            return { veri: { ...p, kaynak_adi: kaynak.ad || p.kaynak_adi || '', kaynak_url: kaynak.url }, yayinci };
          }).filter(Boolean);
          const bagimsizYayincilar = new Set(dogrulanan.map((x) => x.yayinci));
          return bagimsizYayincilar.size >= 2 ? dogrulanan.map((x) => x.veri).slice(0, 5) : [];
        })(),
        ongoruler: ongoruNormalize(aday.ongoruler),
        olasi_etkiler: olasiEtkilerTemizle(aday.olasi_etkiler),
        kilit_aktorler: Array.isArray(aday.kilit_aktorler) ? aday.kilit_aktorler : [],
        aktor_iliskileri: Array.isArray(aday.aktor_iliskileri) ? aday.aktor_iliskileri : [],
        onem_puani: onem.puan,
        kaynak_url: aday.kaynak_url || null,
        kaynaklar: kaynakBilgisi?.kaynaklar || [],
        kaynak_sayisi: kaynakBilgisi?.sayi || 1,
        olay_id: olayId,
      };

      onaylananHaberler.push(yeniKayit);
      degerlendirilenler.push({
        kayit: yeniKayit,
        puan: onem.puan,
        kritik: onem.kritik,
        kapsam,
        kaynakKayitlari: kaynakBilgisi?.kayitlar || [],
        gerekce: onem.gerekce,
      });
      karsilastirmaHavuzu.push(yeniKayit);
      if (aday.kaynak_url) mevcutUrlAnahtarlari.add(urlAnahtari(aday.kaynak_url));
    }

    if (onaylananHaberler.length === 0) {
      return NextResponse.json({
        ok: true,
        eklenen: 0,
        model: geminiSonuc.model,
        aday: adayHaberler.length,
        karsilastirma: karsilastirmaHavuzu.length,
        reddedilenler: reddedilenler.slice(0, 8),
        detay: `Model ${adayHaberler.length} aday üretti; ${reddedilenler.length} tanesi mevcut haberlerle aynı olay, kalanı eksik alanlı olduğu için eklenmedi.`,
        gdeltKesif: gdeltKesifOzeti,
        rssSaglik: rssSaglikOzeti,
      });
    }

    const { data: eklenenler, error } = await supabase
      .from('haberler')
      .upsert(onaylananHaberler, { onConflict: 'kaynak_url', ignoreDuplicates: true })
      .select();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Kritik: 9/10 ve üzeri puan alan haberler; tarama başına en fazla 1 bildirim.
    const eklenenAnahtar = new Map();
    (eklenenler || []).forEach((h) => {
      if (h.kaynak_url) eklenenAnahtar.set(urlAnahtari(h.kaynak_url), h);
    });

    // Kaynaklar haberin içine gömülmez; ayrı haber_kaynaklari tablosuna
    // yayıncı kimliği, orijinal URL ve sendikasyon bilgisiyle yazılır.
    // Tablo henüz oluşturulmadıysa cron akışı bozulmaz.
    const kaynakSatirlari = [];
    degerlendirilenler.forEach((d) => {
      const kayit = d.kayit.kaynak_url
        ? eklenenAnahtar.get(urlAnahtari(d.kayit.kaynak_url))
        : null;
      if (!kayit?.id) return;
      (d.kaynakKayitlari || []).forEach((k) => {
        if (!k.url) return;
        kaynakSatirlari.push({
          haber_id: kayit.id,
          yayinci_kimligi: k.yayinci || null,
          kaynak_adi: k.ad || null,
          orijinal_url: k.url,
          sendikasyon: Boolean(k.sendikasyon),
          dogrulama_durumu: 'yapilmadi',
        });
      });
    });
    if (kaynakSatirlari.length > 0) {
      await supabase.from('haber_kaynaklari').insert(kaynakSatirlari);
    }

    const kritikListe = kritikleriSec(
      degerlendirilenler
        .map((d) => {
          const kayit = d.kayit.kaynak_url
            ? eklenenAnahtar.get(urlAnahtari(d.kayit.kaynak_url))
            : null;
          return kayit
            ? { ...d, id: kayit.id, baslik: kayit.baslik, onem_puani: kayit.onem_puani }
            : null;
        })
        .filter(Boolean)
    );

    // 8 puanlı (kritik olmayan) yeni haberlerde, yalnızca haberdeki aktörleri takip
    // eden kullanıcılara bildirim gönder. Her taramada en fazla bir tane.
    const takipEdilenAktorHaberi = degerlendirilenler
      .filter((d) => d.puan >= 8 && d.puan < 9 && Array.isArray(d.kayit.kilit_aktorler) && d.kayit.kilit_aktorler.length > 0)
      .sort((a, b) => b.puan - a.puan)[0];
    let aktorBildirimi = { gonderilen: 0 };
    if (takipEdilenAktorHaberi) {
      const kayit = takipEdilenAktorHaberi.kayit.kaynak_url
        ? eklenenAnahtar.get(urlAnahtari(takipEdilenAktorHaberi.kayit.kaynak_url))
        : null;
      if (kayit?.id) {
        try {
          const { data: abonelikler } = await supabase
            .from('bildirim_abonelikleri')
            .select('id, user_id, endpoint, p256dh, auth');
          const hedefler = await abonelikleriTerciheGoreFiltrele(
            supabase,
            (abonelikler || []).filter((a) => a.p256dh && a.auth),
            { tur: 'takip', aktorler: takipEdilenAktorHaberi.kayit.kilit_aktorler, sadeceAktorTakibi: true }
          );
          if (hedefler.length > 0) {
            const gonderim = await abonelereBildirimGonder({
              supabase,
              abonelikler: hedefler,
              payload: JSON.stringify({
                title: 'PERSPEKTİF • Takip ettiğin aktör gündemde',
                body: takipEdilenAktorHaberi.kayit.baslik,
                url: `/haber/${kayit.id}`,
              }),
            });
            aktorBildirimi = { gonderilen: gonderim.gonderilen || 0, abonelik: hedefler.length };
          }
        } catch (bildirimHatasi) {
          console.error('Aktör takip bildirimi gönderilemedi:', bildirimHatasi.message);
        }
      }
    }

    const kritikHaber = kritikListe[0] || null;
    const bildirimler = [];

    if (kritikListe.length > 0) {
      const { data: tumAbonelikler } = await supabase
        .from('bildirim_abonelikleri')
        .select('id, user_id, endpoint, p256dh, auth');

      const gecerliAbonelikler = (tumAbonelikler || []).filter((a) => a.p256dh && a.auth);

      // Kritik adayların her biri ayrı filtrelenir. Böylece kullanıcının seçtiği
      // aktör ilk sıradaki kritik haberde yoksa, sonraki kritik haber eşleştiğinde
      // o kullanıcı yine de kendi tercihine uygun bildirimi alabilir.
      for (const kritikHaber of kritikListe) {
        const abonelikler = await abonelikleriTerciheGoreFiltrele(
          supabase,
          gecerliAbonelikler,
          {
            tur: 'kritik',
            konu: altKonuBul(kritikHaber.kayit)?.id || kritikHaber.kayit.konu_ekseni || null,
            aktorler: Array.isArray(kritikHaber.kayit.kilit_aktorler) ? kritikHaber.kayit.kilit_aktorler : [],
          }
        );

        if (abonelikler.length === 0) {
          bildirimler.push({
            haberId: kritikHaber.id,
            baslik: kritikHaber.baslik,
            gonderilen: 0,
            abonelik: 0,
            hata: 'Bu kritik haber için eşleşen bildirim aboneliği yok.',
          });
          continue;
        }

        const payload = JSON.stringify({
          title: `PERSPEKTİF • ${kritikHaber.kayit.kategori}`,
          body: kritikHaber.baslik,
          url: `/haber/${kritikHaber.id}`,
        });

        const gonderim = await abonelereBildirimGonder({ supabase, abonelikler, payload });
        bildirimler.push({
          haberId: kritikHaber.id,
          baslik: kritikHaber.baslik,
          gonderilen: gonderim.gonderilen || 0,
          abonelik: abonelikler.length,
          hata: gonderim.hata || null,
          hatalar: (gonderim.hatalar || []).slice(0, 3),
        });
      }
    }

    return NextResponse.json({
      ok: true,
      eklenen: eklenenler?.length || 0,
      model: geminiSonuc.model,
      aday: adayHaberler.length,
      karsilastirma: karsilastirmaHavuzu.length,
      reddedilenler: reddedilenler.slice(0, 8),
      mevcutlaEslesenHam: mevcutlaEslesenHamHaberler.length,
      kritik: kritikHaber
        ? { id: kritikHaber.id, baslik: kritikHaber.baslik, onem: kritikHaber.onem_puani, kaynak: kritikHaber.kapsam }
        : null,
      kritikler: kritikListe.map((k) => ({
        id: k.id,
        baslik: k.baslik,
        onem: k.onem_puani,
        kaynak: k.kapsam,
      })),
      puanlar: degerlendirilenler.map((d) => ({
        baslik: d.kayit.baslik,
        onem: d.puan,
        kritik: d.kritik,
        kaynak: d.kapsam,
      })),
      bildirim: bildirimler[0] || null,
      bildirimler,
      aktorBildirimi,
      gdeltKesif: gdeltKesifOzeti,
      rssSaglik: rssSaglikOzeti,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Tarama hatası' }, { status: 500 });
  }
}
