import { NextResponse } from 'next/server';
import { Communicate } from 'edge-tts-universal';

export const dynamic = 'force-dynamic';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const hamMetin = (body?.metin || '').trim();
    const ses = body?.ses || 'tr-TR-AhmetNeural'; // Erkek spiker: tr-TR-AhmetNeural | Kadın spiker: tr-TR-EmelNeural

    if (!hamMetin) {
      return NextResponse.json({ error: 'Seslendirilecek metin boş.' }, { status: 400 });
    }

    // Markdown veya gereksiz sembolleri temizle, uzun metni güvenli sınıra çek
    const temizMetin = hamMetin
      .replace(/[*#_`>]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 4500);

    const communicate = new Communicate(temizMetin, {
      voice: ses,
      rate: '+0%',
      pitch: '+0Hz',
    });

    const parcalar = [];
    for await (const chunk of communicate.stream()) {
      if (chunk.type === 'audio' && chunk.data) {
        parcalar.push(chunk.data);
      }
    }

    if (parcalar.length === 0) {
      return NextResponse.json({ error: 'Ses verisi üretilemedi.' }, { status: 500 });
    }

    const mp3Buffer = Buffer.concat(parcalar);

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
      { status: 500 }
    );
  }
}
