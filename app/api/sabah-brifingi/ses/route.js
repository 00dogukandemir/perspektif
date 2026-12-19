import { NextResponse } from 'next/server';
import { EdgeTTS } from 'node-edge-tts';
import { getServiceSupabase } from '../../../../lib/supabase';
import { hizSiniriAsildiMi, sinirMesaji } from '../../../../lib/hizSiniri';
import { oturumKullanicisi } from '../../../../lib/yetki';
import { ortakBrifingOku, ortakBrifingYaz, istanbulTarihAnahtari } from '../../../../lib/sabahBrifingiOrtak';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

const SES_SURUMU = 5;

async function ortakBrifingSesiOlustur(metin) {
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

function sesYaniti(ses, kapsamTarihi) {
  const tarihBasligi = String(kapsamTarihi || istanbulTarihAnahtari()).replace(/[^0-9T:Z+.-]/g, '');
  return new NextResponse(ses, {
    headers: {
      'Content-Type': 'audio/mpeg',
      'Content-Length': String(ses.length),
      'Cache-Control': 'private, no-store',
      'X-Perspektif-Audio-Provider': 'Microsoft Edge TTS',
      'X-Perspektif-Briefing-Date': tarihBasligi,
    },
  });
}

// Ortak ses cron tarafindan hazirlanir. Cron gecikirse veya eski ses surumu varsa
// kullanici istegi uzerine ayni ortak kayit Edge TTS ile tamamlanir.
export async function GET(request) {
  const kullanici = await oturumKullanicisi(request);
  if (!kullanici) {
    return NextResponse.json({ error: 'Günlük brifingi dinlemek için giriş yapın.' }, { status: 401 });
  }

  try {
    const supabase = getServiceSupabase();
    const brifing = await ortakBrifingOku(supabase);
    if (!brifing?.metin || brifing.surum !== 3 || brifing.tarih !== istanbulTarihAnahtari()) {
      return NextResponse.json({ error: 'Günün yazılı brifingi henüz hazır değil.' }, { status: 404 });
    }

    if (brifing.ses && brifing.sesMimeType === 'audio/mpeg' && brifing.sesSurum === SES_SURUMU) {
      return sesYaniti(Buffer.from(brifing.ses, 'base64'), brifing.kapsamTarihi);
    }

    const audio = await ortakBrifingSesiOlustur(brifing.metin);
    const sesBase64 = audio.toString('base64');
    try {
      await ortakBrifingYaz(supabase, {
        ...brifing,
        ses: sesBase64,
        sesMimeType: 'audio/mpeg',
        sesSaglayici: 'Microsoft Edge TTS',
        sesDurumu: 'hazir',
        sesSurum: SES_SURUMU,
        sesOlusturuldu: new Date().toISOString(),
        sesHatasi: null,
      });
    } catch (kayitHatasi) {
      // Veritabani yazimi gecici olarak basarisiz olsa da uretilen ses bu istekte oynatilabilir.
      console.error('Ortak brifing sesi kaydedilemedi:', kayitHatasi?.message || kayitHatasi);
    }

    return sesYaniti(audio, brifing.kapsamTarihi);
  } catch (error) {
    console.error('Ortak brifing sesi okunamadi:', error?.message || error);
    return NextResponse.json({ error: 'Günlük brifing sesi şu anda oluşturulamıyor. Lütfen tekrar deneyin.' }, { status: 502 });
  }
}

// Haber ve diger tekil metinler Edge TTS ile sunucu tarafinda seslendirilir.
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
