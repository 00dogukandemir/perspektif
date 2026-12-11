'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';

const HATIRLATMA_ANAHTARI = 'perspektif_takvim_hatirlatmalari';

function olayAnahtari(t, i) {
  return `${t.gun || ''}|${t.olay || ''}|${i}`;
}

export default function TakvimSayfasi() {
  const [takvim, setTakvim] = useState([]);
  const [baslik, setBaslik] = useState('');
  const [yukleniyor, setYukleniyor] = useState(true);
  const [hatirlatmalar, setHatirlatmalar] = useState([]);

  useEffect(() => {
    try {
      const kayit = JSON.parse(localStorage.getItem(HATIRLATMA_ANAHTARI) || '[]');
      if (Array.isArray(kayit)) setHatirlatmalar(kayit);
    } catch {}
  }, []);

  useEffect(() => {
    let aktif = true;
    async function yukle() {
      setYukleniyor(true);
      const { data } = await supabase
        .from('haftalik_analiz')
        .select('hafta_basligi, takvim, created_at')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!aktif) return;
      setBaslik(data?.hafta_basligi || '');
      setTakvim(Array.isArray(data?.takvim) ? data.takvim : []);
      setYukleniyor(false);
    }
    yukle();
    return () => {
      aktif = false;
    };
  }, []);

  function hatirlatDegistir(anahtar) {
    setHatirlatmalar((onceki) => {
      const yeni = onceki.includes(anahtar)
        ? onceki.filter((x) => x !== anahtar)
        : [...onceki, anahtar];
      try {
        localStorage.setItem(HATIRLATMA_ANAHTARI, JSON.stringify(yeni));
      } catch {}
      return yeni;
    });
  }

  const resmi = takvim.filter((t) => t.tur === 'resmi');
  const tahmini = takvim.filter((t) => t.tur !== 'resmi');

  return (
    <main className="min-h-screen p-6 md:p-10 max-w-3xl mx-auto">
      <Link href="/" className="text-sm text-blue-600 underline">← Ana sayfa</Link>
      <h1 className="text-2xl font-bold mt-4 mb-2">Gündem Takvimi</h1>
      {baslik && <p className="text-sm text-slate-500 mb-2">{baslik}</p>}
      <p className="text-sm text-slate-500 mb-6">
        Resmî etkinlikler ile yapay zekâ tahminleri ayrı etiketlenir. Hatırlatmalar bu cihazda saklanır.
      </p>

      {yukleniyor && <p>Yükleniyor...</p>}

      {!yukleniyor && takvim.length === 0 && (
        <p>Bu hafta için takvim verisi bulunamadı.</p>
      )}

      {!yukleniyor && takvim.length > 0 && (
        <>
          {resmi.length > 0 && (
            <section className="mb-6">
              <h2 className="text-lg font-semibold mb-3">Resmî etkinlikler</h2>
              <ul className="space-y-3">
                {resmi.map((t, i) => {
                  const anahtar = olayAnahtari(t, i);
                  return (
                    <li key={anahtar} className="border-l-2 border-blue-500 pl-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-400">{t.gun}</span>
                        <span className="text-2xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-bold">Resmî</span>
                      </div>
                      <div className="font-semibold">{t.olay}</div>
                      {t.kaynak && <div className="text-xs text-slate-500">Kaynak: {t.kaynak}</div>}
                      <button
                        type="button"
                        onClick={() => hatirlatDegistir(anahtar)}
                        className="mt-1 text-xs text-blue-600 underline"
                      >
                        {hatirlatmalar.includes(anahtar) ? 'Hatırlatmayı kaldır' : 'Hatırlat'}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {tahmini.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold mb-3">Tahmini etkinlikler</h2>
              <ul className="space-y-3">
                {tahmini.map((t, i) => {
                  const anahtar = olayAnahtari(t, i + resmi.length);
                  return (
                    <li key={anahtar} className="border-l-2 border-amber-500 pl-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-400">{t.gun}</span>
                        <span className="text-2xs px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-bold">Tahmini</span>
                      </div>
                      <div className="font-semibold">{t.olay}</div>
                      {t.kaynak && <div className="text-xs text-slate-500">Kaynak: {t.kaynak}</div>}
                      <button
                        type="button"
                        onClick={() => hatirlatDegistir(anahtar)}
                        className="mt-1 text-xs text-blue-600 underline"
                      >
                        {hatirlatmalar.includes(anahtar) ? 'Hatırlatmayı kaldır' : 'Hatırlat'}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </>
      )}
    </main>
  );
}