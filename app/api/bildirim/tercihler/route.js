import { NextResponse } from 'next/server';
import { getServiceSupabase } from '../../../../lib/supabase';
import { oturumKullanicisi } from '../../../../lib/yetki';
import { KONU_IDLERI } from '../../../../lib/konular';

export const dynamic = 'force-dynamic';

export async function GET(req) {
  try {
    const kullanici = await oturumKullanicisi(req);
    if (!kullanici) {
      return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
    }

    const supabase = getServiceSupabase();
    const { data } = await supabase
      .from('bildirim_tercihleri')
      .select('konular, aktorler, kritik, sabah, haftalik_eposta')
      .eq('user_id', kullanici.id)
      .maybeSingle();

    return NextResponse.json({
      ok: true,
      tercih: {
        konular: Array.isArray(data?.konular) ? data.konular : [],
        aktorler: Array.isArray(data?.aktorler) ? data.aktorler : [],
        kritik: data?.kritik !== false,
        sabah: data?.sabah !== false,
        haftalik_eposta: data?.haftalik_eposta === true,
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Tercihler okunamadı.' }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const kullanici = await oturumKullanicisi(req);
    if (!kullanici) {
      return NextResponse.json({ error: 'Oturum doğrulanamadı.' }, { status: 401 });
    }

    const govde = await req.json().catch(() => ({}));
    const konular = Array.isArray(govde?.konular)
      ? [...new Set(govde.konular.map(String).filter((k) => KONU_IDLERI.includes(k)))]
      : [];
    const aktorler = Array.isArray(govde?.aktorler)
      ? [...new Set(govde.aktorler.map((a) => String(a).trim()).filter(Boolean).slice(0, 50))]
      : [];

    const supabase = getServiceSupabase();
    const { error } = await supabase.from('bildirim_tercihleri').upsert({
      user_id: kullanici.id,
      konular,
      aktorler,
      kritik: govde?.kritik !== false,
      sabah: govde?.sabah !== false,
      haftalik_eposta: govde?.haftalik_eposta === true,
      guncellendi: new Date().toISOString(),
    });

    if (error) throw new Error(error.message);

    return NextResponse.json({ ok: true, konular });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Tercihler kaydedilemedi.' }, { status: 500 });
  }
}
