'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';

export default function TakvimSayfasi() {
  const [takvim, setTakvim] = useState([]);
  const [baslik, setBaslik] = useState('');
  const [yukleniyor, setYukleniyor] = useState(true);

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

  return (
    <main className="min-h-screen p-6 md:p-10 max-w-3xl mx-auto">
      <Link href="/" className="text-sm text-blue-600 underline">← Ana sayfa</Link>
      <h1 className="text-2xl font-bold mt-4 mb-2">Gündem Takvimi</h1>
      {baslik && <p className="text-sm text-slate-500 mb-6">{baslik}</p>}

      {yukleniyor && <p>Yükleniyor...</p>}

      {!yukleniyor && takvim.length === 0 && (
        <p>Bu hafta için takvim verisi bulunamadı.</p>
      )}

      {!yukleniyor && takvim.length > 0 && (
        <ul className="space-y-3">
          {takvim.map((t, i) => (
            <li key={i} className="border-l-2 border-slate-300 pl-3">
              <div className="text-xs font-bold text-slate-400">{t.gun}</div>
              <div className="font-semibold">{t.olay}</div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}