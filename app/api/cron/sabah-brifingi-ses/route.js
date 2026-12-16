import { NextResponse } from 'next/server';
import { EdgeTTS } from 'node-edge-tts';
import { getServiceSupabase } from '../../../../lib/supabase';
import { istekYetkiliMi } from '../../../../lib/yetki';
import {
  ortakBrifingOku,
  ortakBrifingYaz,
  istanbulTarihAnahtari,
} from '../../../../lib/sabahBrifingiOrtak';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

async function edgeSesOlustur(metin) {
  const tts = new EdgeTTS({
    voice: 'tr-TR-AhmetNeural',
    lang: 'tr-TR',
    outputFormat: 'audio-24khz-96kbitrate-mono-mp3',
    rate: '+12%',
    pitch: '0Hz',
    volume: '+0%',
    timeout: 30000,
  });
  const chunks = [];
  for await (const chunk of tts.streamAudio(metin)) {
    if (Buffer.isBuffer(chunk)) chunks.push(chunk);
  }
  const audio = Buffer.concat(chunks);
  if (!audio.length) throw new Error('Edge TTS ses verisi döndürmedi.');
  return {
    ses: audio.toString('base64'),
    mimeType: 'audio/mpeg',
    saglayici: 'Microsoft Edge Türkçe TTS',
  };
}

export async function GET(request) {
  const yetki = await istekYetkiliMi(request);
  if (!yetki.ok) {
    return NextResponse.json({ error: yetki.hata }, { status: yetki.status });
  }

  try {
    const supabase = getServiceSupabase();
    const kayit = await ortakBrifingOku(supabase);
    const bugun = istanbulTarihAnahtari();

    if (!kayit?.metin || kayit.tarih !== bugun || kayit.surum !== 2) {
      return NextResponse.json({ error: 'Günün yeni sürüm brifingi henüz oluşturulmamış; önce metin üretim görevi çalışmalı.' }, { status: 404 });
    }
    if (kayit.ses && kayit.sesMimeType && kayit.sesSurum === 2) {
      return NextResponse.json({ ok: true, atlandi: true, saglayici: kayit.sesSaglayici });
    }
    let sesSonucu;
    let sesHatasi = null;
    try {
      // Edge TTS'ye yalnızca yayınlanacak metin verilir; editör talimatları asla seslendirilmez.
      sesSonucu = await edgeSesOlustur(kayit.metin);
    } catch (error) {
      sesHatasi = error?.message || 'Türkçe ses üretimi başarısız.';
      console.error('Ortak brifing Edge TTS hatası:', sesHatasi);
    }

    if (!sesSonucu) {
      await ortakBrifingYaz(supabase, {
        ...kayit,
        sesDurumu: 'basarisiz',
        sesHatasi: sesHatasi || 'Ses üretilemedi.',
      });
      return NextResponse.json({ error: 'Günlük brifing sesi üretilemedi.' }, { status: 502 });
    }

    await ortakBrifingYaz(supabase, {
      ...kayit,
      ses: sesSonucu.ses,
      sesMimeType: sesSonucu.mimeType,
      sesSaglayici: sesSonucu.saglayici,
      sesDurumu: 'hazir',
      sesSurum: 2,
      sesOlusturuldu: new Date().toISOString(),
      ...(sesHatasi ? { sesUretimHatasi: sesHatasi } : {}),
    });

    return NextResponse.json({
      ok: true,
      tarih: kayit.tarih,
      saglayici: sesSonucu.saglayici,
      mimeType: sesSonucu.mimeType,
      yedekKullanildi: false,
    });
  } catch (error) {
    console.error('Ortak sabah brifingi ses cron hatası:', error?.message || error);
    return NextResponse.json({ error: 'Ortak sabah brifingi sesi hazırlanamadı.' }, { status: 500 });
  }
}
