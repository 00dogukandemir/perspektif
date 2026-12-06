import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = getServiceSupabase();

    const yirmiDortSaatOnce = new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString();
    const { data: haberler, error } = await supabase
      .from('haberler')
      .select('kategori, baslik, net_bilgi, karsit_tezler, somut_etki, onem_puani')
      .gte('created_at', yirmiDortSaatOnce)
      .order('onem_puani', { ascending: false })
      .limit(6);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!haberler || haberler.length === 0) {
      return NextResponse.json({ error: 'Brifing için güncel gelişme bulunamadı.' }, { status: 404 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'GEMINI_API_KEY eksik' }, { status: 500 });
    }

    const ozetMetin = haberler
      .map((h, i) => `[${i + 1}] (${h.kategori}) ${h.baslik}: ${h.net_bilgi} | Türkiye Etkisi: ${h.somut_etki?.turkiye_etkisi || '-'} | Kör Nokta: ${h.karsit_tezler?.kor_nokta || '-'}`)
      .join('\n');

    const prompt = `Sen PERSPEKTİF gazetesinin kıdemli yayın yönetmenisin. Dinleyicinin sabah kahvesini içerken veya yola çıkarken kulaklıkla 2-3 dakikada dinleyebileceği akıcı, vurucu ve sesli okumaya uygun bir "GÜNÜN STRATEJİK BRİFİNGİ" metni yaz.

KURALLAR:
1. Madde işareti, yıldız (*), parantez veya başlık kullanma; tamamen doğal konuşma dilinde, cümleleri birbirine bağlayan akıcı bir spiker metni yaz.
2. "Günaydın, PERSPEKTİF Günün Brifingine hoş geldiniz." diye başla.
3. Gelişmeleri sadece sıralama; aralarındaki bağlantıyı, perde arkasındaki kör noktayı ve Türkiye'ye/piyasalara yansımasını vurgula.
4. En fazla 320 kelime olsun ve güçlü bir kapanış cümlesiyle bitir.

GELİŞMELER:
${ozetMetin}`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4 },
        }),
      }
    );

    const geminiData = await geminiRes.json();
    if (!geminiRes.ok) {
      return NextResponse.json({ error: geminiData?.error?.message || 'Brifing üretilemedi' }, { status: 500 });
    }

    const metin = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
    return NextResponse.json({ ok: true, metin, haberSayisi: haberler.length });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Brifing hatası' }, { status: 500 });
  }
}
