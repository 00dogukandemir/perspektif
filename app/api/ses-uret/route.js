import { NextResponse } from 'next/server';
import { Communicate } from 'edge-tts-universal';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 10;

async function sesOlusturZamanAsimli(metin, ses = 'tr-TR-AhmetNeural', timeoutMs = 7000) {
  const temizMetin = metin
    .replace(/[*#_`>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 2500);

  const uretimIsi = (async () => {
    const communicate = new Communicate(temizMetin, {
      voice: ses,
      rate: '+0%',
      pitch: '+0Hz',
    });

    const parcalar = [];
    for await (const chunk of communicate.stream()) {
      if (chunk.type === 'audio' && chunk.data) {
        parcalar.push(Buffer.from(chunk.data));
      }
    }

    if (parcalar.length === 0) {
      throw new Error('Ses verisi alınamadı.');
    }
    return Buffer.concat(parcalar);
  })();

  const zamanAsimi = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('Microsoft TTS sunucusu 7 saniyede yanıt vermedi.')), timeoutMs)
  );

  return Promise.race([uretimIsi, zamanAsimi]);
}

export async function GET() {
  try {
    const mp3Buffer = await sesOlusturZamanAsimli('Perspektif ses sistemi test yayını.');
    return new NextResponse(mp3Buffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': String(mp3Buffer.length),
      },
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, hata: err.message },
      { status: 504 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const hamMetin = (body?.metin || '').trim();
    const ses = body?.ses || 'tr-TR-AhmetNeural';

    if (!hamMetin) {
      return NextResponse.json({ error: 'Metin boş.' }, { status: 400 });
    }

    const mp3Buffer = await sesOlusturZamanAsimli(hamMetin, ses);

    return new NextResponse(mp3Buffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': String(mp3Buffer.length),
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Nöral ses üretim hatası' },
      { status: 504 }
    );
  }
}
