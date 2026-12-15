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

    // Aynı günün brifingi bir kez üretilir; tekrar çağrılar Gemini kotası tüketmez.
    if (mevcut?.tarih === aralik.bugun && mevcut?.metin) {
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

    const prompt = `Sen PERSPEKTİF365'in kıdemli haber editörü ve uluslararası ilişkiler analistisin.
${aralik.hedefTarih} gününün gelişmelerini kullanarak tüm okuyucular için ortak, yaklaşık 2-3 dakikalık bir sabah haber brifingi hazırla.

EDİTORYAL YAKLAŞIM:
- Açılış: “Günaydın, PERSPEKTİF365'in günlük brifingine hoş geldiniz.”
- Önceki günün en önemli 5-7 gelişmesini önem sırasına göre birbirine bağlayarak anlat; gündemin ana gövdesi uluslararası gelişmeler olsun.
- Uluslararası gelişmelerin en az 4-5 tanesine yer ver: dış politika, diplomasi, savaş ve güvenlik, büyük güç rekabeti, küresel ekonomi ve uluslararası kurumlar.
- Türkiye'nin iç gündeminden en fazla 1-2 önemli gelişmeye yer ver; Türkiye'nin dış politikadaki rolü uluslararası gündem içinde ele alınır.
- Sadece haberleri art arda sıralama; aralarındaki ilişkiyi, güç dengelerine etkisini ve Türkiye açısından önemini açıkla.
- Kaynak metinlerde olmayan bilgi, tarih, sayı, neden-sonuç veya kulis üretme.
- Kör nokta alanı boşsa spekülasyon yapma.
- Metin konuşma dilinde, akıcı ve doğal olsun. Kısa ve orta uzunlukta cümleler kullan.
- Başlık, madde imi, markdown veya parantezli editör notu kullanma.
- Kişiye özel hitap, kullanıcı profili veya takip edilen uzman görüşü kullanma. Herkes aynı metni dinleyecek.
- 260-330 kelime aralığında kal.
- Kapanışta “PERSPEKTİF365, günün gelişmelerini izlemeyi sürdürecek.” de.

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
