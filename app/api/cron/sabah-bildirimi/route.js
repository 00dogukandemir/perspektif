import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../../lib/supabase';
import { istekYetkiliMi } from '../../../../lib/yetki';
import { abonelereBildirimGonder } from '../../../../lib/webpush';
import { abonelikleriTerciheGoreFiltrele } from '../../../../lib/bildirimler';
import { hizSiniriAsildiMi, sinirMesaji } from '../../../../lib/hizSiniri';
import { ortakBrifingOku, istanbulTarihAnahtari } from '../../../../lib/sabahBrifingiOrtak';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request) {
  const yetki = await istekYetkiliMi(request);
  if (!yetki.ok) {
    return NextResponse.json({ error: yetki.hata }, { status: yetki.status });
  }

  // Elle çalıştırılan yönetici istekleri maliyetli işlemlerin tekrarlanmasını önlemek için sınırlandırılır.
  if (yetki.tur === 'kullanici') {
    const sinir = await hizSiniriAsildiMi(`cron-sabah-bildirimi:${yetki.kullanici.id}`, {
      sinir: 1,
      pencereMs: 900000,
    });
    if (sinir.asildi) {
      return NextResponse.json({ error: sinirMesaji(sinir.kalanSaniye) }, { status: 429 });
    }
  }

  try {
    const supabase = getServiceSupabase();
    const bugun = istanbulTarihAnahtari();
    const brifing = await ortakBrifingOku(supabase);
    if (!brifing?.metin || brifing.tarih !== bugun) {
      return NextResponse.json({ ok: false, gonderilen: 0, mesaj: 'Günlük brifing henüz hazır değil; bildirim gönderilmedi.' }, { status: 409 });
    }
    if (!brifing.ses || !brifing.sesMimeType) {
      return NextResponse.json({ ok: false, gonderilen: 0, mesaj: 'Brifing metni hazır ancak ses dosyası henüz tamamlanmadı; bildirim ertelendi.' }, { status: 409 });
    }
    const bildirimAnahtari = `sabah_bildirimi_gonderildi_${bugun}`;
    const { data: oncekiBildirim } = await supabase.from('site_ayarlari').select('anahtar').eq('anahtar', bildirimAnahtari).maybeSingle();
    if (oncekiBildirim) return NextResponse.json({ ok: true, atlandi: true, mesaj: 'Bugünün sabah bildirimi daha önce gönderildi.' });

    const yirmiDortSaatOnce = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data: haberler, error } = await supabase
      .from('haberler')
      .select('kategori, baslik, onem_puani')
      .gte('created_at', yirmiDortSaatOnce)
      .order('onem_puani', { ascending: false })
      .limit(5);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!haberler || haberler.length === 0) {
      return NextResponse.json({
        ok: true,
        gonderilen: 0,
        mesaj: 'Son 24 saatte yeni gelişme yok.',
      });
    }

    const { data: abonelikler } = await supabase.from('bildirim_abonelikleri').select('*');

    if (!abonelikler || abonelikler.length === 0) {
      return NextResponse.json({ ok: true, gonderilen: 0, mesaj: 'Aktif abone yok.' });
    }

    const manset = haberler[0].baslik;
    const ekSayi = haberler.length > 1 ? ` (+${haberler.length - 1} kritik gelişme)` : '';

    const payload = JSON.stringify({
      title: 'PERSPEKTİF • Sabah 09:00 Brifingi Hazır',
      body: `${manset}${ekSayi} — 2 dakikalık sesli özeti dinlemek için dokunun.`,
      url: '/?brifing=1',
    });

    const hedefAbonelikler = await abonelikleriTerciheGoreFiltrele(supabase, abonelikler, {
      tur: 'sabah',
    });

    if (hedefAbonelikler.length === 0) {
      return NextResponse.json({ ok: true, gonderilen: 0, mesaj: 'Sabah brifingini isteyen abone yok.' });
    }

    const gonderim = await abonelereBildirimGonder({
      supabase,
      abonelikler: hedefAbonelikler,
      payload,
    });

    if (!gonderim.ok) {
      return NextResponse.json({ error: gonderim.hata }, { status: 500 });
    }

    if ((gonderim.gonderilen || 0) > 0) {
      const { error: markerError } = await supabase.from('site_ayarlari').upsert({
        anahtar: bildirimAnahtari,
        deger: JSON.stringify({ tarih: bugun, gonderilen: gonderim.gonderilen, olusturuldu: new Date().toISOString() }),
        guncellendi: new Date().toISOString(),
      }, { onConflict: 'anahtar' });
      if (markerError) console.error('Sabah bildirimi işaretlenemedi:', markerError.message);
    }
    return NextResponse.json({ ok: true, gonderilen: gonderim.gonderilen });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Sabah bildirimi hatası' },
      { status: 500 }
    );
  }
}
