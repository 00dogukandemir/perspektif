'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '../../../../lib/supabase';
import AltSayfaKabugu from '../../../../components/AltSayfaKabugu';

const KART = 'rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-4';
const BASLIK = 'text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]';

export default function HaberKarsilastirmaSayfasi() {
  const params = useParams();
  const a = String(params?.a || '');
  const b = String(params?.b || '');
  const [haberA, setHaberA] = useState(null);
  const [haberB, setHaberB] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(true);

  useEffect(() => {
    let aktif = true;
    async function yukle() {
      setYukleniyor(true);
      const [{ data: da }, { data: db }] = await Promise.all([
        supabase.from('haberler').select('*').eq('id', a).maybeSingle(),
        supabase.from('haberler').select('*').eq('id', b).maybeSingle(),
      ]);
      if (!aktif) return;
      setHaberA(da || null);
      setHaberB(db || null);
      setYukleniyor(false);
    }
    if (a && b) yukle();
    return () => {
      aktif = false;
    };
  }, [a, b]);

  const bloklar = [
    { ad: 'A', haber: haberA },
    { ad: 'B', haber: haberB },
  ];

  return (
    <AltSayfaKabugu
      baslik="Makale Karşılaştırması"
      aciklama="İki haberi yan yana okuyun. Başlığa dokununca haber tam metniyle açılır."
      genis
    >
      {yukleniyor && <p className="text-sm text-[var(--p-ink-soft)]">Yükleniyor…</p>}

      {!yukleniyor && (
        <>
          <Link
            href={`/karsilastir-haber?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`}
            className="mb-4 inline-block rounded-xl border border-[var(--p-line)] px-3 py-1.5 text-xs font-semibold transition hover:bg-slate-500/10"
          >
            Seçimi değiştir
          </Link>

          <div className="grid gap-4 md:grid-cols-2">
            {bloklar.map((blok) => (
              <section key={blok.ad} className={KART}>
                <h2 className={BASLIK}>Makale {blok.ad}</h2>
                {!blok.haber && <p className="mt-2 text-sm text-[var(--p-ink-soft)]">Bulunamadı.</p>}
                {blok.haber && (
                  <>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-2xs text-[var(--p-ink-soft)]">
                      {blok.haber.kategori && (
                        <span className="rounded-md border border-[var(--p-line)] px-1.5 py-0.5">
                          {blok.haber.kategori}
                        </span>
                      )}
                      {blok.haber.created_at && (
                        <span>{new Date(blok.haber.created_at).toLocaleDateString('tr-TR')}</span>
                      )}
                      {typeof blok.haber.onem_puani === 'number' && (
                        <span className="rounded-md bg-amber-400 px-1.5 py-0.5 font-bold text-slate-950">
                          Puan {blok.haber.onem_puani}
                        </span>
                      )}
                    </div>
                    <Link
                      href={`/haber/${blok.haber.id}`}
                      className="mt-2 block text-base font-bold leading-snug underline-offset-4 hover:underline"
                    >
                      {blok.haber.baslik}
                    </Link>
                    {blok.haber.net_bilgi && (
                      <p className="mt-2 text-sm leading-relaxed text-[var(--p-ink-soft)]">{blok.haber.net_bilgi}</p>
                    )}
                    {Array.isArray(blok.haber.kilit_aktorler) && blok.haber.kilit_aktorler.length > 0 && (
                      <div className="mt-3">
                        <div className={BASLIK}>Aktörler</div>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {blok.haber.kilit_aktorler.map((aktor, i) => (
                            <span
                              key={i}
                              className="rounded-full border border-[var(--p-line)] px-2 py-0.5 text-2xs font-semibold"
                            >
                              {aktor}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {Array.isArray(blok.haber.olasi_etkiler) && blok.haber.olasi_etkiler.length > 0 && (
                      <div className="mt-3">
                        <div className={BASLIK}>Olası etkiler</div>
                        <ul className="mt-1 ml-4 list-disc text-sm leading-relaxed">
                          {blok.haber.olasi_etkiler.map((e, i) => (
                            <li key={i}>{e}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    <Link
                      href={`/haber/${blok.haber.id}`}
                      className="mt-3 inline-block text-2xs font-semibold underline underline-offset-4"
                    >
                      Haberi aç
                    </Link>
                  </>
                )}
              </section>
            ))}
          </div>
        </>
      )}
    </AltSayfaKabugu>
  );
}
