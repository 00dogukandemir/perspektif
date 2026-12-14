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
        input: `Aşağıdaki Türkçe haber brifingini doğal, tok ve sakin bir erkek haber-podcast anlatıcısı gibi seslendir. İstanbul Türkçesine yakın, anlaşılır telaffuz kullan. Güven veren, ciddi ve ölçülü ol; yapay bir reklam veya abartılı radyo spikeri tonuna kaçma. Cümle sonlarında kısa doğal duraklamalar ver, önemli gelişmeleri hafifçe vurgula. Metni değiştirme, ekleme veya özetleme.\n\n${metin}`,
        response_format: { type: 'audio' },
        generation_config: { speech_config: [{ voice: 'Charon' }] },
      }),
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