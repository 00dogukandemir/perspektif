import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../lib/supabase';
import { istekYetkiliMi } from '../../../lib/yetki';
import { hizSiniriAsildiMi, sinirMesaji } from '../../../lib/hizSiniri';
import { RSS_KAYNAKLARI } from '../../../lib/rssKaynaklari';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request) {
  const yetki = await istekYetkiliMi(request);
  if (!yetki.ok) {
    return NextResponse.json({ error: yetki.hata }, { status: yetki.status });
  }

  const supabase = getServiceSupabase();
  const { data: profil } = await supabase
    .from('profiller')
    .select('rol')
    .eq('id', yetki.kullanici.id)
    .maybeSingle();

  if (profil?.rol !== 'admin') {
    return NextResponse.json({ error: 'Yönetici yetkisi gerekli.' }, { status: 403 });
  }

  const sinir = await hizSiniriAsildiMi(`kaynak-durumu:${yetki.kullanici.id}`, {
    sinir: 1,
    pencereMs: 5 * 60 * 1000,
  });
  if (sinir.asildi) {
    return NextResponse.json({ error: sinirMesaji(sinir.kalanSaniye) }, { status: 429 });
  }

  const sonuclar = await Promise.all(
    RSS_KAYNAKLARI.map(async (kaynak) => {
      try {
        const res = await fetch(kaynak.url, { signal: AbortSignal.timeout(8000) });
        if (!res.ok) {
          return { ad: kaynak.ad, url: kaynak.url, durum: 'hata', kayitSayisi: 0, hata: `HTTP ${res.status}` };
        }
        const xml = await res.text();
        const sayi = (xml.match(/<item[\s\S]*?<\/item>/gi) || []).length;
        return { ad: kaynak.ad, url: kaynak.url, durum: 'ok', kayitSayisi: sayi };
      } catch (err) {
        return { ad: kaynak.ad, url: kaynak.url, durum: 'hata', kayitSayisi: 0, hata: err.message || 'bağlantı hatası' };
      }
    })
  );

  return NextResponse.json({ kaynaklar: sonuclar });
}