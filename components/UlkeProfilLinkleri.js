'use client';

import React from 'react';
import Link from 'next/link';

const ULKELER = [
  'Türkiye', 'ABD', 'Çin', 'Rusya', 'Ukrayna', 'İran', 'İsrail', 'Almanya', 'Fransa',
  'İngiltere', 'Yunanistan', 'Suriye', 'Lübnan', 'Yemen', 'Suudi Arabistan', 'Katar',
  'Mısır', 'İtalya', 'İspanya', 'Polonya', 'Japonya', 'Hindistan', 'Brezilya',
];

export default function UlkeProfilLinkleri({ haber, karanlik }) {
  if (!haber) return null;
  const metin = `${haber.baslik || ''} ${haber.net_bilgi || ''} ${(haber.kilit_aktorler || []).join(' ')}`.toLocaleLowerCase('tr-TR');
  const bulunan = ULKELER.filter((u) => metin.includes(u.toLocaleLowerCase('tr-TR')));
  if (bulunan.length === 0) return null;

  return (
    <div className="pt-2">
      <span className="text-2xs font-bold uppercase tracking-widest text-slate-400 block mb-2">
        ÜLKE PROFİLLERİ
      </span>
      <div className="flex flex-wrap gap-2">
        {bulunan.map((u) => (
          <Link
            key={u}
            href={`/ulke/${encodeURIComponent(u)}`}
            className={`text-xs px-2 py-1 rounded border ${karanlik ? 'border-slate-700 text-slate-200' : 'border-slate-200 text-slate-700'}`}
          >
            {u}
          </Link>
        ))}
      </div>
    </div>
  );
}