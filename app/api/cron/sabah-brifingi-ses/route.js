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

async function geminiSesOlustur(metin, apiKey) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-lite-tts:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: `Aşağıdaki Türkçe haber brifingini aynen oku. İstanbul Türkçesi kullan. Deneyimli bir radyo haber sunucusu gibi net, güven veren, doğal ve akıcı konuş. Tempo canlı ve orta-hızlı olsun; ağır, uyku veren veya robotik bir anlatım kullanma. Önemli gelişmelerde hafif vurgu yap, cümleler arasında kısa ve doğal nefes araları bırak. Metne yeni bilgi ekleme ve hiçbir cümleyi atlama.\n\n${metin}`,
            speechMetadata: {
              style: 'Natural, fluent Turkish news anchor. Clear Istanbul Turkish pronunciation, confident and warm, moderately brisk pace, crisp articulation, short natural pauses, engaging editorial delivery. Not slow or theatrical.',
            },
          }],
        }],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Charon' },
            },
          },
        },
      }),
      signal: AbortSignal.timeout(50000),
    }
  );

  const data = await response.json().catch(() => null);
  const part = data?.candidates?.[0]?.content?.parts?.find((item) => item?.inlineData?.data);
  if (!response.ok || !part?.inlineData?.data) {
    throw new Error(data?.error?.message || `Gemini TTS HTTP ${response.status}`);
  }

  return {
    ses: part.inlineData.data,
    mimeType: part.inlineData.mimeType || 'audio/wav',
    saglayici: 'Gemini 3.8 Flash-Lite TTS',
  };
}

async function edgeSesOlustur(metin) {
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
  if (!audio.length) throw new Error('Edge TTS ses verisi döndürmedi.');
  return {
    ses: audio.toString('base64'),
    mimeType: 'audio/mpeg',
    saglayici: 'Microsoft Edge TTS yedeği',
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

    if (!kayit?.metin || kayit.tarih !== bugun) {
      return NextResponse.json({ error: 'Bugünün ortak brifingi henüz oluşturulmamış.' }, { status: 404 });
    }
    if (kayit.ses && kayit.sesMimeType) {
      return NextResponse.json({ ok: true, atlandi: true, saglayici: kayit.sesSaglayici });
    }
    if (kayit.sesDurumu === 'basarisiz') {
      return NextResponse.json({ ok: false, atlandi: true, hata: 'Bugünün ses üretimi daha önce başarısız oldu.' }, { status: 502 });
    }

    let sesSonucu;
    let geminiHatasi = null;
    try {
      const apiKey = (process.env.GEMINI_API_KEY || '').trim();
      if (!apiKey) throw new Error('GEMINI_API_KEY tanımlı değil.');
      sesSonucu = await geminiSesOlustur(kayit.metin, apiKey);
    } catch (error) {
      geminiHatasi = error?.message || 'Gemini TTS başarısız.';
      console.error('Ortak brifing Gemini TTS hatası:', geminiHatasi);
      try {
        sesSonucu = await edgeSesOlustur(kayit.metin);
      } catch (edgeError) {
        console.error('Ortak brifing Edge TTS yedeği başarısız:', edgeError?.message || edgeError);
      }
    }

    if (!sesSonucu) {
      await ortakBrifingYaz(supabase, {
        ...kayit,
        sesDurumu: 'basarisiz',
        sesHatasi: geminiHatasi || 'Ses üretilemedi.',
      });
      return NextResponse.json({ error: 'Günlük brifing sesi üretilemedi.' }, { status: 502 });
    }

    await ortakBrifingYaz(supabase, {
      ...kayit,
      ses: sesSonucu.ses,
      sesMimeType: sesSonucu.mimeType,
      sesSaglayici: sesSonucu.saglayici,
      sesDurumu: 'hazir',
      sesOlusturuldu: new Date().toISOString(),
      ...(geminiHatasi ? { geminiYedekHatasi: geminiHatasi } : {}),
    });

    return NextResponse.json({
      ok: true,
      tarih: kayit.tarih,
      saglayici: sesSonucu.saglayici,
      mimeType: sesSonucu.mimeType,
      yedekKullanildi: Boolean(geminiHatasi),
    });
  } catch (error) {
    console.error('Ortak sabah brifingi ses cron hatası:', error?.message || error);
    return NextResponse.json({ error: 'Ortak sabah brifingi sesi hazırlanamadı.' }, { status: 500 });
  }
}
