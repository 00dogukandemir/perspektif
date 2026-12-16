import { NextResponse } from 'next/server';
import { EdgeTTS } from 'node-edge-tts';
import { getServiceSupabase } from '../../../../lib/supabase';
import { hizSiniriAsildiMi, sinirMesaji } from '../../../../lib/hizSiniri';
import { oturumKullanicisi } from '../../../../lib/yetki';
import { ortakBrifingOku } from '../../../../lib/sabahBrifingiOrtak';
import { istanbulTarihAnahtari } from '../../../../lib/sabahBrifingiOrtak';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;
export const maxDuration = 60;

// Ortak sabah brifinginin sesi cron tarafından günde bir kez üretilir.
// Her ziyaretçi aynı kayıtlı ses dosyasını alır; yeni TTS kotası harcanmaz.
export async function GET() {
  try {
    const supabase = getServiceSupabase();
    let brifing = await ortakBrifingOku(supabase);
    if (!brifing?.metin || brifing.surum !== 2) {
      return NextResponse.json({ error: 'Dünün brifingi yeni sürümle henüz oluşturulmadı.' }, { status: 404 });
    }

    // Eski promptu okuyan ses kayıtlarını kullanma. İlk dinleyici için güncel Türkçe sesi üretip sakla.
    if (!brifing.ses || !brifing.sesMimeType || brifing.sesSurum !== 2) {
      const tts = new EdgeTTS({
        voice: 'tr-TR-AhmetNeural',
        lang: 'tr-TR',
        outputFormat: 'audio-24khz-96kbitrate-mono-mp3',
        rate: '+3%',
        pitch: '0Hz',
        volume: '+0%',
        timeout: 50000,
      });
      const chunks = [];
      for await (const chunk of tts.streamAudio(brifing.metin)) {
        if (Buffer.isBuffer(chunk)) chunks.push(chunk);
      }
      const audio = Buffer.concat(chunks);
      if (!audio.length) throw new Error('Günlük brifing için Türkçe ses üretilemedi.');
      brifing = {
        ...brifing,
        ses: audio.toString('base64'),
        sesMimeType: 'audio/mpeg',
        sesSaglayici: 'Microsoft Edge Türkçe TTS',
        sesSurum: 2,
        sesDurumu: 'hazir',
        sesOlusturuldu: new Date().toISOString(),
      };
      await ortakBrifingYaz(supabase, brifing);
    }

    const ses = Buffer.from(brifing.ses, 'base64');
    return new NextResponse(ses, {
      headers: {
        'Content-Type': brifing.sesMimeType,
        'Content-Length': String(ses.length),
        'Cache-Control': 'private, no-store',
        'X-Perspektif-Audio-Provider': brifing.sesSaglayici || 'Microsoft Edge Türkçe TTS',
        'X-Perspektif-Briefing-Date': brifing.kapsamTarihi || istanbulTarihAnahtari(),
      },
    });
  } catch (error) {
    console.error('Ortak brifing sesi okunamadı:', error?.message || error);
    return NextResponse.json({ error: 'Günlük brifing sesi alınamıyor.' }, { status: 500 });
  }
}

// Haber ve diğer tekil metinler Edge TTS ile sunucu tarafında seslendirilir.
export async function POST(request) {
  const kullanici = await oturumKullanicisi(request);
  if (!kullanici) {
    return NextResponse.json({ error: 'Sesli okuma için oturum doğrulanamadı.' }, { status: 401 });
  }

  const kontrol = await hizSiniriAsildiMi(`haber-edge-tts:${kullanici.id}`, {
    sinir: 30,
    pencereMs: 10 * 60 * 1000,
  });
  if (kontrol.asildi) {
    return NextResponse.json({ error: sinirMesaji(kontrol.kalanSaniye) }, { status: 429 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const metin = String(body?.metin || '').trim().slice(0, 12000);
    if (metin.length < 20) {
      return NextResponse.json({ error: 'Seslendirilecek metin bulunamadı.' }, { status: 400 });
    }

    const tts = new EdgeTTS({
      voice: 'tr-TR-AhmetNeural',
      lang: 'tr-TR',
      outputFormat: 'audio-24khz-96kbitrate-mono-mp3',
      rate: '+3%',
      pitch: '0Hz',
      volume: '+0%',
      timeout: 50000,
    });

    const chunks = [];
    for await (const chunk of tts.streamAudio(metin)) {
      if (Buffer.isBuffer(chunk)) chunks.push(chunk);
    }
    const audio = Buffer.concat(chunks);
    if (!audio.length) {
      return NextResponse.json({ error: 'Edge TTS ses verisi döndürmedi.' }, { status: 502 });
    }

    return new NextResponse(audio, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': String(audio.length),
        'Cache-Control': 'private, no-store',
        'X-Perspektif-Audio-Provider': 'Microsoft Edge TTS',
      },
    });
  } catch (error) {
    console.error('Haber Edge TTS hatası:', error?.message || error);
    return NextResponse.json({ error: 'Haber sesi şu anda oluşturulamadı.' }, { status: 502 });
  }
}
