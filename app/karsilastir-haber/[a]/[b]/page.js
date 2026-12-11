'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '../../../../lib/supabase';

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

  if (yukleniyor) {
    return <main className="min-h-screen p-6 md:p-10 max-w-5xl mx-auto"><p>Yükleniyor...</p></main>;
  }

  const bloklar = [
    { ad: 'A', haber: haberA },
    { ad: 'B', haber: haberB },
  ];

  return (
    <main className="min-h-screen p-6 md:p-10 max-w-5xl mx-auto">
      <Link href="/" className="text-sm text-blue-600 underline">← Ana sayfa</Link>
      <h1 className="text-2xl font-bold mt-4 mb-6">Haber Karşılaştırması</h1>

      <div className="grid md:grid-cols-2 gap-6">
        {bloklar.map((blok) => (
          <section key={blok.ad} className="border rounded p-4">
            <h2 className="text-xl font-semibold mb-2">Haber {blok.ad}</h2>
            {!blok.haber && <p>Bulunamadı.</p>}
            {blok.haber && (
              <>
                <div className="text-xs text-slate-400 mb-2">
                  {blok.haber.kategori}
                  {blok.haber.created_at ? ` · ${new Date(blok.haber.created_at).toLocaleDateString('tr-TR')}` : ''}
                  {typeof blok.haber.onem_puani === 'number' ? ` · Puan ${blok.haber.onem_puani}` : ''}
                </div>
                <h3 className="font-semibold mb-2">{blok.haber.baslik}</h3>
                {blok.haber.net_bilgi && <p className="text-sm text-slate-600 mb-3">{blok.haber.net_bilgi}</p>}
                {Array.isArray(blok.haber.kilit_aktorler) && blok.haber.kilit_aktorler.length > 0 && (
                  <div className="mb-3">
                    <div className="text-xs font-bold text-slate-400 mb-1">Aktörler</div>
                    <div className="flex flex-wrap gap-2">
                      {blok.haber.kilit_aktorler.map((aktor, i) => (
                        <span key={i} className="text-xs px-2 py-1 rounded bg-slate-100">{aktor}</span>
                      ))}
                    </div>
                  </div>
                )}
                {Array.isArray(blok.haber.olasi_etkiler) && blok.haber.olasi_etkiler.length > 0 && (
                  <div>
                    <div className="text-xs font-bold text-slate-400 mb-1">Olası etkiler</div>
                    <ul className="text-sm list-disc pl-4">
                      {blok.haber.olasi_etkiler.map((e, i) => (
                        <li key={i}>{e}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
          </section>
        ))}
      </div>
    </main>
  );
}