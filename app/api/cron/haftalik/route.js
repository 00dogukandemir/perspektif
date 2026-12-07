import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../../lib/supabase';
import { istekYetkiliMi } from '../../../../lib/yetki';
import { geminiCagir, guvenliJsonParse } from '../../../../lib/gemini';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request) {
  const yetki = await istekYetkiliMi(request);
  if (!yetki.ok) {
    return NextResponse.json({ error: yetki.hata }, { status: yetki.status });
  }

  try {
    const supabase = getServiceSupabase();

    const yediGunOnce = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { data: haberler, error: hErr } = await supabase
      .from('haberler')
      .select('kategori, baslik, net_bilgi, arka_plan, onem_puani, created_at')
      .gte('created_at', yediGunOnce)
      .order('onem_puani', { ascending: false })
      .limit(40);

    if (hErr) {
      return NextResponse.json({ error: hErr.message }, { status: 500 });
    }

    if (!haberler || haberler.length === 0) {
      return NextResponse.json({
        ok: false,
        mesaj: 'Son 7 günde analiz edilecek haber bulunamadı.',
      });
    }

    const prompt = `Sen Siyaset Bilimi, Uluslararası İlişkiler ve Küresel Ekonomi alanında uzman kıdemli bir başeditörsün.
Aşağıda son 7 günde yayınlanan analizlerin özeti yer almaktadır. Bu gelişmeleri sentezleyerek kapsamlı, ciddi ve akademik derinliği olan bir "PAZAR DOSYASI (Haftalık Stratejik Değerlendirme)" hazırla.

SON 7 GÜNÜN GELİŞMELERİ:
${haberler.map((h, i) => `[${i + 1}] (${h.kategori} - Puan: ${h.onem_puani}) ${h.baslik}: ${h.net_bilgi}`).join('\n')}

Çıktıyı SADECE geçerli bir JSON objesi olarak döndür:
{
  "hafta_basligi": "Haftanın ana eksenini özetleyen çarpıcı editoryal başlık",
  "ozet": "Haftanın küresel ve bölgesel güç dengelerine etkisini özetleyen 3-4 cümlelik giriş paragrafı",
  "temalar": [
    {
      "baslik": "1. Ana Tema Başlığı",
      "detay": "Bu temadaki gelişmelerin diplomatik, ekonomik veya güvenlik boyutunu açıklayan derinlemesine paragraf"
    },
    {
      "baslik": "2. Ana Tema Başlığı",
      "detay": "Derinlemesine paragraf"
    },
    {
      "baslik": "3. Ana Tema Başlığı",
      "detay": "Derinlemesine paragraf"
    }
  ],
  "gelecek_hafta": "Önümüzdeki hafta takip edilmesi gereken kritik diplomatik zirveler, ekonomik kararlar ve risk alanları (2-3 cümle)"
}`;

    const geminiSonuc = await geminiCagir({
      apiKey: process.env.GEMINI_API_KEY,
      prompt,
      json: true,
      temperature: 0.35,
    });

    if (!geminiSonuc.ok) {
      return NextResponse.json({ ok: false, hata: geminiSonuc.hata }, { status: 500 });
    }

    const analiz = guvenliJsonParse(geminiSonuc.metin);

    const { data: kayit, error: kErr } = await supabase
      .from('haftalik_analiz')
      .insert({
        hafta_basligi: analiz.hafta_basligi,
        ozet: analiz.ozet,
        temalar: analiz.temalar || [],
        gelecek_hafta: analiz.gelecek_hafta || '',
      })
      .select()
      .single();

    if (kErr) {
      return NextResponse.json({ error: kErr.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, haftalik: kayit, model: geminiSonuc.model });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Haftalık analiz hatası' },
      { status: 500 }
    );
  }
}
