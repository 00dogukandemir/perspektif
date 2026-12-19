import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../../lib/supabase';
import { istekYetkiliMi } from '../../../../lib/yetki';
import { ortakBrifingOku, ortakBrifingYaz, istanbulTarihAnahtari } from '../../../../lib/sabahBrifingiOrtak';
import { geminiBrifingSesiOlustur } from '../../../../lib/geminiBrifingTts';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

const SES_SURUMU = 5;

export async function GET(request) {
  const yetki = await istekYetkiliMi(request);
  if (!yetki.ok) return NextResponse.json({ error: yetki.hata }, { status: yetki.status });

  try {
    const supabase = getServiceSupabase();
    const kayit = await ortakBrifingOku(supabase);
    const bugun = istanbulTarihAnahtari();

    if (!kayit?.metin || kayit.tarih !== bugun || kayit.surum !== 3) {
      return NextResponse.json({ error: 'Günün ortak brifingi henüz oluşturulmamış.' }, { status: 404 });
    }

    if (kayit.ses && kayit.sesMimeType === 'audio/wav' && kayit.sesSurum === SES_SURUMU && String(kayit.sesSaglayici || '').startsWith('Google Gemini 3.8')) {
      return NextResponse.json({ ok: true, atlandi: true, saglayici: kayit.sesSaglayici });
    }

    const sesSonucu = await geminiBrifingSesiOlustur(kayit.metin);
    await ortakBrifingYaz(supabase, {
      ...kayit,
      ses: sesSonucu.ses,
      sesMimeType: sesSonucu.mimeType,
      sesSaglayici: sesSonucu.saglayici,
      sesDurumu: 'hazir',
      sesSurum: SES_SURUMU,
      sesOlusturuldu: new Date().toISOString(),
      sesHatasi: null,
    });

    return NextResponse.json({ ok: true, tarih: kayit.tarih, saglayici: sesSonucu.saglayici, mimeType: sesSonucu.mimeType, sesSurum: SES_SURUMU });
  } catch (error) {
    console.error('Gemini ortak sabah brifingi ses cron hatasi:', error?.message || error);
    return NextResponse.json({ error: 'Gemini günlük brifing sesi hazırlanamadı.', detail: error?.message || 'Bilinmeyen hata' }, { status: 502 });
  }
}
