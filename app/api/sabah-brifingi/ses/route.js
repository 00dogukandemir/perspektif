import { NextResponse } from 'next/server';
import { hizSiniriAsildiMi, sinirMesaji } from '../../../../lib/hizSiniri';
import { oturumKullanicisi } from '../../../../lib/yetki';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(request) {
  const kullanici = await oturumKullanicisi(request);
  if (!kullanici) return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });

  const kontrol = await hizSiniriAsildiMi(`brifing-tts:${kullanici.id}`, {
    sinir: 5,
    pencereMs: 10 * 60 * 1000,
  });
  if (kontrol.asildi) {
    return NextResponse.json({ error: sinirMesaji(kontrol.kalanSaniye) }, { status: 429 });
  }

  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return NextResponse.json({ error: 'Ses servisi yapılandırılmamış.' }, { status: 503 });

  try {
    const body = await request.json().catch(() => ({}));
    const metin = String(body?.metin || '').trim().slice(0, 6000);
    if (metin.length < 20) return NextResponse.json({ error: 'Seslendirilecek metin bulunamadı.' }, { status: 400 });

    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        model: 'gemini-3.8-flash-lite-tts',
        input: [{
          type: 'user_input',
          content: [{
            type: 'text',
            text: metin,
            annotations: [{
              type: 'speech_metadata',
              style: 'Natural, deep and calm male Turkish news-podcast narrator. Clear Istanbul Turkish pronunciation, measured pace, warm authoritative tone, subtle emphasis on important developments, short natural pauses between sentences. Serious and trustworthy, never theatrical or robotic. Read the transcript verbatim without adding or omitting words.',
            }],
          }],
        }],
        response_format: { type: 'audio' },
        generation_config: { speech_config: [{ voice: 'Charon' }] },      }),
      signal: AbortSignal.timeout(50000),
    });

    const data = await response.json().catch(() => null);
    const audio = data?.output_audio?.data;
    if (!response.ok || !audio) {
      console.error('Gemini TTS error:', response.status, data?.error?.message || 'Ses verisi dönmedi.');
      return NextResponse.json({ error: 'Doğal ses şu anda oluşturulamadı.' }, { status: response.status || 502 });
    }

    return NextResponse.json({ audio, mimeType: data.output_audio.mime_type || 'audio/wav' });
  } catch (error) {
    console.error('Brifing TTS error:', error?.message || error);
    return NextResponse.json({ error: 'Ses oluşturulurken geçici bir sorun oluştu.' }, { status: 502 });
  }
}