'use client';

import React from 'react';

function aktorAdi(a) {
  return String(a || '').split('(').at(0).trim();
}

export default function AktorIliskiAgi({ haber, haberler, karanlik }) {
  if (!haber || !Array.isArray(haber.kilit_aktorler) || haber.kilit_aktorler.length === 0) return null;

  const aktorler = haber.kilit_aktorler.map(aktorAdi).filter(Boolean).slice(0, 6);

  const birliktelik = new Map();
  aktorler.forEach((a) => birliktelik.set(a, new Set()));

  (Array.isArray(haberler) ? haberler : []).forEach((h) => {
    if (!h || String(h.id) === String(haber.id)) return;
    const hAktorler = (h.kilit_aktorler || []).map(aktorAdi).filter(Boolean);
    const ortak = aktorler.filter((a) => hAktorler.includes(a));
    if (ortak.length === 0) return;
    ortak.forEach((a) => {
      hAktorler.forEach((b) => {
        if (b !== a) birliktelik.get(a).add(b);
      });
    });
  });

  const satirlar = aktorler.map((a) => ({
    ad: a,
    iliskiler: Array.from(birliktelik.get(a) || []).slice(0, 5),
  }));

  if (satirlar.every((s) => s.iliskiler.length === 0)) return null;

  return (
    <div className="pt-2">
      <span className="text-2xs font-bold uppercase tracking-widest text-slate-400 block mb-2">
        AKTÖR İLİŞKİ AĞI
      </span>
      <div className={`rounded-xl border p-3 text-sm2 space-y-2 ${karanlik ? 'border-slate-700 bg-slate-800/60' : 'border-slate-200 bg-slate-50'}`}>
        {satirlar.map((s) => (
          <div key={s.ad}>
            <span className="font-semibold">{s.ad}</span>
            {s.iliskiler.length > 0 ? (
              <span className="text-slate-500"> — {s.iliskiler.join(', ')}</span>
            ) : (
              <span className="text-slate-400"> — bağlantılı aktör bulunamadı</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}