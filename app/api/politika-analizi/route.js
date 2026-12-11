import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';
import { geminiCagir, guvenliJsonParse } from '../../../lib/gemini';
import { hizSiniriAsildiMi, sinirMesaji } from '../../../lib/hizSiniri';
import { oturumKullanicisi } from '../../../lib/yetki';
import { onbellektenOku, onbellegeYaz } from '../../../lib/analizOnbellegi';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(request) {
  const kullanici = await oturumKullanicisi(request);
  if (!kullanici) {
    return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
  }

  try {
    const govde = await request.json();
    const haberId = String(govde?.haberId || '');
    if (!haberId) {
      return NextResponse.json({ error: 'Haber seçilmelidir.' }, { status: 400 });
    }

    // Aynı haber için analiz daha önce üretildiyse Gemini kotası harcanmaz.
    const onbellek = await onbellektenOku('politika-analizi', haberId);
    if (onbellek) {
      return NextResponse.json({ ok: true, haber: { id: haberId }, analiz: onbellek, onbellek: true });
    }

    const sinir = await hizSiniriAsildiMi(`politika-analizi:${kullanici.id}`, {
      sinir: 5,
      pencereMs: 10 * 60 * 1000,
    });
    if (sinir.asildi) {
      return NextResponse.json({ error: sinirMesaji(sinir.kalanSaniye) }, { status: 429 });
    }

    const supabase = getServiceSupabase();
    const { data: haber, error } = await supabase
      .from('haberler')
      .select('id, kategori, konu_ekseni, baslik, net_bilgi, arka_plan, karsit_tezler, somut_etki, olasi_etkiler, kilit_aktorler, created_at, kaynak_url')
      .eq('id', haberId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!haber) {
      return NextResponse.json({ error: 'Haber bulunamadı.' }, { status: 404 });
    }

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return NextResponse.json({ error: 'GEMINI_API_KEY eksik.' }, { status: 500 });
    }

    const prompt = `Sen kamu politikası ve karar analizi uzmanısın. Aşağıdaki haberden bir karar/politika analizi üret.
Yalnızca verilen metne dayan. Bilinmeyen alanı "belirtilmemiş" olarak işaretle; uydurma.

HABER:
Başlık: ${haber.baslik}
Kategori: ${haber.kategori}
Özet: ${haber.net_bilgi}
Arka plan: ${haber.arka_plan || ''}
Karşıt tezler: ${JSON.stringify(haber.karsit_tezler || {})}
Somut etki: ${JSON.stringify(haber.somut_etki || {})}
Olası etkiler: ${JSON.stringify(haber.olasi_etkiler || [])}
Aktörler: ${JSON.stringify(haber.kilit_aktorler || [])}
Tarih: ${haber.created_at || ''}

Çıktıyı SADECE geçerli bir JSON objesi olarak döndür:
{
  "sorun_tanimi": "Kararın çözmeye çalıştığı sorun (2-3 cümle)",
  "hukuki_dayanak": "Kararın dayandığı hukuki veya kurumsal çerçeve; yoksa belirtilmemiş",
  "karar_vericiler": ["Kararı veren aktör/kurum"],
  "alternatifler": ["Değerlendirilen veya mümkün alternatif politika seçeneği"],
  "uygulama_mekanizmasi": "Kararın nasıl uygulanacağı (1-2 cümle)",
  "beklenen_sonuclar": ["Beklenen sonuç"],
  "gerceklesen_sonuclar": ["Haber metninde görülen gerçekleşmiş sonuç; yoksa boş dizi"],
  "belirsizlikler": ["Veri eksikliği veya belirsizlik"],
  "kaynaklar": ["Haber içindeki dayanak veya belge"],
  "guven": "yuksek" | "orta" | "dusuk",
  "gerekce": "Güven düzeyinin kısa gerekçesi"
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
    await onbellegeYaz('politika-analizi', haberId, analiz);

    return NextResponse.json({
      ok: true,
      haber: { id: haber.id, baslik: haber.baslik, kaynak_url: haber.kaynak_url },
      analiz,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Politika analizi yapılamadı.' },
      { status: 500 }
    );
  }
}