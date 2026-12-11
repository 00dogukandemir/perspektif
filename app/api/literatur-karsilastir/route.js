import { NextResponse } from 'next/server';
import { geminiCagir, guvenliJsonParse } from '../../../lib/gemini';
import { hizSiniriAsildiMi, sinirMesaji } from '../../../lib/hizSiniri';
import { oturumKullanicisi } from '../../../lib/yetki';
import { onbellektenOku, onbellegeYaz } from '../../../lib/analizOnbellegi';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function makaleOzeti(m, etiket) {
  if (!m) return '';
  return [
    `${etiket}: ${m.title || ''}`,
    `Yıl: ${m.year || 'bilinmiyor'} | Atıf: ${m.citationCount || 0}`,
    `Yazarlar: ${(m.authors || []).join(', ') || 'bilinmiyor'}`,
    `Özet: ${m.abstract || '(özet yok)'}`,
  ].join('\n');
}

export async function POST(request) {
  const kullanici = await oturumKullanicisi(request);
  if (!kullanici) {
    return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
  }

  try {
    const govde = await request.json();
    const a = govde?.a;
    const b = govde?.b;
    if (!a?.title || !b?.title) {
      return NextResponse.json({ error: 'İki makale seçilmelidir.' }, { status: 400 });
    }

    // Makale sırası önemli değil: aynı çift her iki sırada da aynı anahtarı üretir.
    const ciftAnahtari = [String(a.title).trim(), String(b.title).trim()].sort().join(' || ');
    const onbellek = await onbellektenOku('literatur-karsilastir', ciftAnahtari);
    if (onbellek) {
      return NextResponse.json({ ok: true, analiz: onbellek, onbellek: true });
    }

    const sinir = await hizSiniriAsildiMi(`literatur:${kullanici.id}`, {
      sinir: 5,
      pencereMs: 10 * 60 * 1000,
    });
    if (sinir.asildi) {
      return NextResponse.json({ error: sinirMesaji(sinir.kalanSaniye) }, { status: 429 });
    }

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return NextResponse.json({ error: 'GEMINI_API_KEY eksik.' }, { status: 500 });
    }

    const prompt = `Sen akademik literatür karşılaştırması yapan bir araştırma editörüsün.
Aşağıdaki iki makaleyi yalnızca verilen başlık, özet ve üst verilere dayanarak karşılaştır.
Uydurma bilgi ekleme. Bir alanı destekleyen bilgi yoksa boş dizi veya "belirtilmemiş" yaz.

${makaleOzeti(a, 'MAKALE A')}

${makaleOzeti(b, 'MAKALE B')}

Çıktıyı SADECE geçerli bir JSON objesi olarak döndür:
{
  "ortak_noktalar": ["..."],
  "yontem_farklari": ["..."],
  "bulgu_farklari": ["..."],
  "varsayimlar": ["..."],
  "sinirliliklar": ["..."],
  "gorus_ayriliklari": ["..."],
  "sentez": "İki makalenin birlikte ne söylediğini 2-3 cümleyle açıklayan sentez"
}`;

    const sonuc = await geminiCagir({
      apiKey,
      prompt,
      json: true,
      temperature: 0.2,
      maxOutputTokens: 4096,
      butceMs: 40000,
    });

    if (!sonuc.ok) {
      return NextResponse.json({ error: sonuc.hata }, { status: 502 });
    }

    const analiz = guvenliJsonParse(sonuc.metin);
    await onbellegeYaz('literatur-karsilastir', ciftAnahtari, analiz);

    return NextResponse.json({ ok: true, analiz });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Literatür karşılaştırması yapılamadı.' },
      { status: 500 }
    );
  }
}