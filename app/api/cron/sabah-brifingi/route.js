import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../../lib/supabase';
import { istekYetkiliMi } from '../../../../lib/yetki';
import { geminiCagir } from '../../../../lib/gemini';
import {
  ortakBrifingOku,
  ortakBrifingYaz,
  oncekiGunAraligi,
} from '../../../../lib/sabahBrifingiOrtak';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request) {
  const yetki = await istekYetkiliMi(request);
  if (!yetki.ok) {
    return NextResponse.json({ error: yetki.hata }, { status: yetki.status });
  }

  try {
    const supabase = getServiceSupabase();
    const aralik = oncekiGunAraligi();
    const mevcut = await ortakBrifingOku(supabase);

    // Prompt sürümü değiştiğinde aynı günün metnini bir kez yeniden üret; ardından tekrar çağrıları atla.
    const BRIFING_SURUMU = 3;
    if (mevcut?.tarih === aralik.bugun && mevcut?.metin && mevcut?.surum === BRIFING_SURUMU) {
      return NextResponse.json({ ok: true, atlandi: true, tarih: mevcut.tarih });
    }

    const { data: haberler, error } = await supabase
      .from('haberler')
      .select('kategori, konu_ekseni, baslik, net_bilgi, karsit_tezler, somut_etki, onem_puani, kilit_aktorler, created_at')
      .gte('created_at', aralik.baslangic)
      .lt('created_at', aralik.bitis)
      .order('onem_puani', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(80);

    if (error) throw new Error(error.message);
    if (!haberler?.length) {
      return NextResponse.json({
        ok: false,
        hata: `${aralik.hedefTarih} tarihinde brifing oluşturacak haber bulunamadı.`,
      }, { status: 404 });
    }

    const turkiyeIciMi = (haber) => haber.konu_ekseni === 'turkiye' || ['Türkiye Gündemi', 'Türkiye'].includes(haber.kategori);
    const uluslararasi = haberler.filter((haber) => !turkiyeIciMi(haber)).slice(0, 10);
    const turkiye = haberler.filter(turkiyeIciMi).slice(0, 2);
    const secilenler = [...uluslararasi, ...turkiye].sort((a, b) => haberler.indexOf(a) - haberler.indexOf(b)).slice(0, 12);
    const haberMetni = secilenler.map((h, i) =>
      `${i + 1}. [${h.kategori || 'Gündem'}] ${h.baslik}
Özet: ${h.net_bilgi || ''}
Türkiye'ye etkisi: ${h.somut_etki?.turkiye_etkisi || 'Belirtilmemiş'}
Kör nokta: ${h.karsit_tezler?.kor_nokta || 'Belirtilmemiş'}
Önem puanı: ${h.onem_puani || 5}
Öne çıkan aktörler: ${(h.kilit_aktorler || []).join(', ')}`
    ).join('\n\n');

    const oncekiGunEtiketi = new Date(`${aralik.hedefTarih}T12:00:00+03:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    const prompt = `Sen PERSPEKTİF365'in kıdemli haber editörü ve uluslararası ilişkiler analistisin.
${oncekiGunEtiketi} tarihinde yaşanan gelişmeleri kullanarak “Dünün Brifingi” başlıklı, tüm okuyucular için ortak, yaklaşık 3-4 dakikalık bir haber anlatısı hazırla.

EDİTORYAL YAKLAŞIM:
- Açılışta “Dün, ${oncekiGunEtiketi} tarihinde...” diyerek tarih aralığını açıkça belirt; “PERSPEKTİF365'in dünkü gelişmeleri ele alan brifingine hoş geldiniz.” cümlesiyle devam et.
- Dünün en önemli 5-7 gelişmesini seç. Her gelişmede ne olduğunu, neden önemli olduğunu ve bir sonraki aşamada neyin izleneceğini anlaşılır biçimde anlat. Haberleri art arda dizme; aralarındaki ilişkiyi kur.
- Uluslararası gelişmelerin en az 4-5 tanesine yer ver: dış politika, diplomasi, savaş ve güvenlik, büyük güç rekabeti, küresel ekonomi ve uluslararası kurumlar.
- Türkiye'nin iç gündeminden en fazla 1-2 önemli gelişmeye yer ver; Türkiye'nin dış politikadaki rolü uluslararası gündem içinde ele alınır.
- Sadece haberleri art arda sıralama; aralarındaki ilişkiyi, güç dengelerine etkisini ve Türkiye açısından önemini açıkla.
- Kaynak metinlerde olmayan bilgi, tarih, sayı, neden-sonuç veya kulis üretme.
- Kör nokta alanı boşsa spekülasyon yapma.
- Metin gerçek bir radyo haber editörünün hazırladığı gibi akıcı, canlı ve doğal olsun. Aynı bilgiyi tekrarlama; klişe girişlerden ve gereksiz sıfatlardan kaçın. Kısa/orta cümlelerle dinleyicinin zihninde net bir gündem resmi oluştur.
- Başlık, madde imi, markdown veya parantezli editör notu kullanma.
- Kişiye özel hitap, kullanıcı profili veya takip edilen uzman görüşü kullanma. Herkes aynı metni dinleyecek.
- 360-430 kelime aralığında kal; 5-7 gelişmeyi yüzeysel geçme, ancak gereksiz uzatma da yapma.
- Kapanışta bir sonraki gün takip edilmesi gereken ana başlığı kısaca belirt ve “PERSPEKTİF365, gelişmeleri izlemeyi sürdürecek.” de.

GELİŞMELER:
${haberMetni}`;

    const sonuc = await geminiCagir({
      apiKey: process.env.GEMINI_API_KEY,
      prompt,
      json: false,
      temperature: 0.35,
      maxOutputTokens: 1200,
      butceMs: 45000,
    });

    if (!sonuc.ok) {
      return NextResponse.json({ error: sonuc.hata }, { status: sonuc.status || 502 });
    }

    const kayit = {
      tarih: aralik.bugun,
      surum: BRIFING_SURUMU,
      kapsamTarihi: aralik.hedefTarih,
      kapsamBaslangic: aralik.baslangic,
      kapsamBitis: aralik.bitis,
      metin: sonuc.metin,
      haberSayisi: secilenler.length,
      model: sonuc.model,
      olusturuldu: new Date().toISOString(),
      ses: null,
      sesMimeType: null,
      sesSaglayici: null,
      sesDurumu: 'bekliyor',
    };

    await ortakBrifingYaz(supabase, kayit);

    return NextResponse.json({
      ok: true,
      tarih: kayit.tarih,
      kapsamTarihi: kayit.kapsamTarihi,
      haberSayisi: kayit.haberSayisi,
      kelimeSayisi: kayit.metin.split(/\s+/).filter(Boolean).length,
      sesDurumu: kayit.sesDurumu,
      model: kayit.model,
    });
  } catch (error) {
    console.error('Ortak sabah brifingi cron hatası:', error?.message || error);
    return NextResponse.json({ error: 'Ortak sabah brifingi oluşturulamadı.' }, { status: 500 });
  }
}
