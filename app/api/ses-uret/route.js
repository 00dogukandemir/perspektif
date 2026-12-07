import { NextResponse } from 'next/server';
import { Communicate } from 'edge-tts-universal';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

async function sesOlustur(metin, ses = 'tr-TR-AhmetNeural') {
  const temizMetin = metin
    .replace(/[*#_`>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 3500);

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
    throw new Error('Ses parçası boş döndü (Microsoft bağlantısı reddedilmiş olabilir).');
  }

  return Buffer.concat(parcalar);
}

// Tarayıcı adres çubuğundan doğrudan test etmek için: /api/ses-uret
export async function GET() {
  try {
    const mp3Buffer = await sesOlustur('Perspektif ses sistemi test yayını.');
    return new NextResponse(mp3Buffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': String(mp3Buffer.length),
      },
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, hata: err.message, stack: err.stack?.slice(0, 300) },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const hamMetin = (body?.metin || '').trim();
    const ses = body?.ses || 'tr-TR-AhmetNeural';

    if (!hamMetin) {
      return NextResponse.json({ error: 'Seslendirilecek metin boş.' }, { status: 400 });
    }

    const mp3Buffer = await sesOlustur(hamMetin, ses);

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
