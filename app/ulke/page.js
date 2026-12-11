'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import AltSayfaKabugu from '../../components/AltSayfaKabugu';
import { ULKE_ADLARI } from '../../lib/ulkeVerisi';

export default function UlkeListesiSayfasi() {
  const [q, setQ] = useState('');

  const liste = useMemo(() => {
    const aranan = q.trim().toLocaleLowerCase('tr-TR');
    if (!aranan) return ULKE_ADLARI;
    return ULKE_ADLARI.filter((ad) => ad.toLocaleLowerCase('tr-TR').includes(aranan));
  }, [q]);

  return (
    <AltSayfaKabugu
      baslik="Ülke Profilleri"
      aciklama="Bir ülke seçin. Canlı veri, siyasi yapı ve arşivdeki gelişmeler birlikte açılır."
    >
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Ülke ara"
        className="mb-5 w-full rounded-xl border border-[var(--p-line)] bg-[var(--p-surface)] px-3 py-2 text-sm outline-none placeholder:text-[var(--p-ink-soft)]"
      />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {liste.map((ad) => (
          <Link
            key={ad}
            href={`/ulke/${encodeURIComponent(ad)}`}
            className="rounded-xl border border-[var(--p-line)] bg-[var(--p-surface)] px-3 py-2 text-sm font-semibold transition hover:bg-slate-500/10"
          >
            {ad}
          </Link>
        ))}
      </div>

      {liste.length === 0 && <p className="text-sm text-[var(--p-ink-soft)]">Eşleşen ülke bulunamadı.</p>}

      <p className="mt-6 text-2xs text-[var(--p-ink-soft)]">
        Ülke verisi REST Countries, Dünya Bankası ve Wikidata kaynaklarından okunur.
      </p>
    </AltSayfaKabugu>
  );
}
