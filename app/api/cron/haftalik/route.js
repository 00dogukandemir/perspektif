import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../../lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const supabase = getServiceSupabase();
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();

    const yediGunOnce = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { data: sonHaberler } = await supabase
      .from('haberler')
      .select('baslik, net_bilgi, kategori, olasi_etkiler')
      .gte('created_at', yediGunOnce)
      .order('onem_puani', { ascending: false })
      .limit(25);

    if (!sonHaberler || sonHaberler.length === 0) {
      return NextResponse.json({ message: 'Analiz için yeterli haber yok' });
    }

    const haberMetni = sonHaberler
      .map((h, i) => `${i + 1}. [${h.kategori}] ${h.baslik}: ${h.net_bilgi}`)
      .join('\n');

    const prompt = `Sen Uluslararası İlişkiler ve Siyaset Bilimi öğrencileri için yayın yapan PERSPEKTİF gazetesinin baş editörüsün. Bu hafta öne çıkan aşağıdaki gelişmeleri sentezleyerek Pazar günü yayınlanacak Haftalık Stratejik Analiz dosyasını hazırla. SADECE geçerli JSON döndür.

Haftanın Gelişmeleri:
${haberMetni}

İstenen JSON Formatı:
{
  "hafta_basligi": "Haftanın ana temasını özetleyen ciddi gazete manşeti",
  "ozet": "Haftanın genel görünümünü özetleyen 3 cümlelik giriş paragrafı",
  "temalar": [
    { "baslik": "1. Tema Başlığı", "detay": "Derinlikli analiz paragrafı" },
    { "baslik": "2. Tema Başlığı", "detay": "Derinlikli analiz paragrafı" }
  ],
  "gelecek_hafta": "Önümüzdeki hafta takip edilecek kritik başlıklar"
}`;

    const res = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );
    const data = await res.json();
    const rawText = (data.candidates?.[0]?.content?.parts?.[0]?.text || '')
      .replace(/```json|```/g, '')
      .trim();
    const analiz = JSON.parse(rawText);

    await supabase.from('haftalik_analiz').insert({
      hafta_basligi: analiz.hafta_basligi,
      ozet: analiz.ozet,
      temalar: analiz.temalar || [],
      gelecek_hafta: analiz.gelecek_hafta,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
