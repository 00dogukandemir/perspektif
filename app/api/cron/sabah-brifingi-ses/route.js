import { NextResponse } from 'next/server';
import { EdgeTTS } from 'node-edge-tts';
import { getServiceSupabase } from '../../../../lib/supabase';
import { istekYetkiliMi } from '../../../../lib/yetki';
import { ortakBrifingOku, ortakBrifingYaz, istanbulTarihAnahtari } from '../../../../lib/sabahBrifingiOrtak';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

const SES_SURUMU = 5;

async function edgeSesOlustur(metin) {
  const tts = new EdgeTTS({
    voice: 'tr-TR-AhmetNeural',
    lang: 'tr-TR',
    outputFormat: 'audio-24khz-96kbitrate-mono-mp3',
    rate: '+12%',
    pitch: '0Hz',
    volume: '+0%',
    timeout: 45000,
  });
  const chunks = [];
  for await (const chunk of tts.streamAudio(metin)) {
    if (Buffer.isBuffer(chunk)) chunks.push(chunk);
  }
  const audio = Buffer.concat(chunks);
  if (!audio.length) throw new Error('Edge TTS ses verisi döndürmedi.');
  return audio;
}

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

    if (kayit.ses && kayit.sesMimeType === 'audio/mpeg' && kayit.sesSurum === SES_SURUMU) {
      return NextResponse.json({ ok: true, atlandi: true, saglayici: 'Microsoft Edge TTS' });
    }

    const audio = await edgeSesOlustur(kayit.metin);
    await ortakBrifingYaz(supabase, {
      ...kayit,
      ses: audio.toString('base64'),
      sesMimeType: 'audio/mpeg',
      sesSaglayici: 'Microsoft Edge TTS',
      sesDurumu: 'hazir',
      sesSurum: SES_SURUMU,
      sesOlusturuldu: new Date().toISOString(),
      sesHatasi: null,
    });

    return NextResponse.json({
      ok: true,
      tarih: kayit.tarih,
      saglayici: 'Microsoft Edge TTS',
      mimeType: 'audio/mpeg',
      sesSurum: SES_SURUMU,
    });
  } catch (error) {
    console.error('Ortak sabah brifingi ses cron hatasi:', error?.message || error);
    return NextResponse.json({ error: 'Ortak sabah brifingi sesi hazırlanamadı.' }, { status: 500 });
  }
}
