'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';

export default function PolitikaAnaliziSayfasi() {
  const [haberler, setHaberler] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(true);

  useEffect(() => {
    let aktif = true;
    async function yukle() {
      setYukleniyor(true);
      const { data } = await supabase
        .from('haberler')
        .select('id, kategori, baslik, net_bilgi, kilit_aktorler, onem_puani, created_at')
        .in('kategori', ['Siyaset', 'Diplomasi'])
        .order('created_at', { ascending: false })
        .limit(120);
      if (!aktif) return;
      setHaberler(data || []);
      setYukleniyor(false);
    }
    yukle();
    return () => {
      aktif = false;
    };
  }, []);

  const aktorGruplari = useMemo(() => {
    const harita = new Map();
    haberler.forEach((h) => {
      const aktorler = Array.isArray(h.kilit_aktorler) ? h.kilit_aktorler : [];
      if (aktorler.length === 0) aktorler.push('Diğer');
      aktorler.slice(0, 2).forEach((a) => {
        const ad = String(a).split('(').at(0).trim();
        if (!harita.has(ad)) harita.set(ad, []);
        harita.get(ad).push(h);
      });
    });
    return Array.from(harita.entries())
      .map(([ad, liste]) => ({ ad, liste: liste.slice(0, 6), sayi: liste.length }))
      .sort((a, b) => b.sayi - a.sayi)
      .slice(0, 12);
  }, [haberler]);

  return (
    <main className="min-h-screen p-6 md:p-10 max-w-5xl mx-auto">
      <Link href="/" className="text-sm text-blue-600 underline">← Ana sayfa</Link>
      <h1 className="text-2xl font-bold mt-4 mb-2">Politika ve Karar Analizi</h1>
      <p className="text-sm text-slate-500 mb-6">Siyaset ve diplomasi alanındaki son gelişmeler ve aktörler.</p>

      {yukleniyor && <p>Yükleniyor...</p>}

      {!yukleniyor && aktorGruplari.length === 0 && <p>Veri bulunamadı.</p>}

      {!yukleniyor && aktorGruplari.length > 0 && (
        <div className="space-y-4">
          {aktorGruplari.map((grup) => (
            <section key={grup.ad} className="border rounded p-4">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-lg font-semibold">{grup.ad}</h2>
                <span className="text-xs text-slate-400">{grup.sayi} gelişme</span>
              </div>
              <ul className="space-y-2">
                {grup.liste.map((h) => (
                  <li key={h.id} className="text-sm">
                    <div className="font-medium">{h.baslik}</div>
                    <div className="text-xs text-slate-400">{h.kategori}</div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}