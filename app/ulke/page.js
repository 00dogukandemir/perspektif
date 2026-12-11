'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ULKE_ADLARI } from '../../lib/ulkeVerisi';

export default function UlkeListesiSayfasi() {
  const [q, setQ] = useState('');

  const liste = useMemo(() => {
    const aranan = q.trim().toLocaleLowerCase('tr-TR');
    if (!aranan) return ULKE_ADLARI;
    return ULKE_ADLARI.filter((ad) => ad.toLocaleLowerCase('tr-TR').includes(aranan));
  }, [q]);

  return (
    <main className="min-h-screen p-6 md:p-10 max-w-4xl mx-auto">
      <Link href="/" className="text-sm text-blue-600 underline">
        ← Ana sayfa
      </Link>
      <h1 className="text-2xl font-bold mt-4 mb-2">Ülke Profilleri</h1>
      <p className="text-sm text-slate-500 mb-5">
        Bir ülke seçin. Canlı veri, siyasi yapı ve arşivdeki gelişmeler birlikte açılır.
      </p>

      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Ülke ara"
        className="w-full border rounded px-3 py-2 mb-5"
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {liste.map((ad) => (
          <Link
            key={ad}
            href={`/ulke/${encodeURIComponent(ad)}`}
            className="rounded border border-[var(--p-line)] bg-[var(--p-surface)] px-3 py-2 text-sm font-semibold transition hover:bg-slate-500/10"
          >
            {ad}
          </Link>
        ))}
      </div>

      {liste.length === 0 && <p className="text-sm text-slate-500">Eşleşen ülke bulunamadı.</p>}
    </main>
  );
}
