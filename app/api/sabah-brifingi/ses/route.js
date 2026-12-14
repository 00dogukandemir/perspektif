import { NextResponse } from 'next/server';
import { EdgeTTS } from 'node-edge-tts';
import { hizSiniriAsildiMi, sinirMesaji } from '../../../../lib/hizSiniri';
import { oturumKullanicisi } from '../../../../lib/yetki';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

export async function POST(request) {
  const kullanici = await oturumKullanicisi(request);
  if (!kullanici) return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });

  const kontrol = await hizSiniriAsildiMi(`brifing-edge-tts:${kullanici.id}`, {
    sinir: 5,
    pencereMs: 10 * 60 * 1000,
  });
  if (kontrol.asildi) {
    return NextResponse.json({ error: sinirMesaji(kontrol.kalanSaniye) }, { status: 429 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const metin = String(body?.metin || '').trim().slice(0, 6000);
    if (metin.length < 20) {
      return NextResponse.json({ error: 'Seslendirilecek metin bulunamadı.' }, { status: 400 });
    }

    const tts = new EdgeTTS({
      voice: 'tr-TR-AhmetNeural',
      lang: 'tr-TR',
      outputFormat: 'audio-24khz-96kbitrate-mono-mp3',
      rate: '+12%',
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

    return NextResponse.json({
      audio: audio.toString('base64'),
      mimeType: 'audio/mpeg',
      voice: 'tr-TR-AhmetNeural',
    });
  } catch (error) {
    console.error('Edge TTS error:', error?.message || error);
    return NextResponse.json({ error: 'Doğal ses şu anda oluşturulamadı.' }, { status: 502 });
  }
}
