'use client';

import React, { useMemo } from 'react';

const TUR_RENK = {
  'diplomatik iş birliği': '#2563eb',
  'ekonomik ortaklık': '#16a34a',
  'askeri iş birliği': '#7c3aed',
  'rekabet': '#ea580c',
  'çatışma': '#dc2626',
  'müzakere': '#0891b2',
  'stratejik bağımlılık': '#ca8a04',
  'birlikte geçti': '#64748b',
};

function aktorAdi(a) {
  return String(a || '').split('(').at(0).trim();
}

function ciftAnahtari(a, b) {
  return [a, b].sort().join('||');
}

export default function AktorIliskiAgi({ haber, haberler, karanlik }) {
  if (!haber || !Array.isArray(haber.kilit_aktorler) || haber.kilit_aktorler.length === 0) return null;

  const aktorler = haber.kilit_aktorler.map(aktorAdi).filter(Boolean).slice(0, 8);

  const iliskiler = useMemo(() => {
    const harita = new Map();

    function ekle(a, b, tur, kanit, kaynak) {
      if (!a || !b || a === b) return;
      if (!aktorler.includes(a) || !aktorler.includes(b)) return;
      const anahtar = ciftAnahtari(a, b);
      if (!harita.has(anahtar)) {
        harita.set(anahtar, { a, b, tur, kanit: kanit || '', kaynaklar: new Set() });
      }
      const kayit = harita.get(anahtar);
      if (kaynak) kayit.kaynaklar.add(kaynak);
      if (!kayit.kanit && kanit) kayit.kanit = kanit;
    }

    // Mevcut haberin açık ilişki türleri.
    (Array.isArray(haber.aktor_iliskileri) ? haber.aktor_iliskileri : []).forEach((r) => {
      ekle(aktorAdi(r?.aktor_a), aktorAdi(r?.aktor_b), r?.tur || 'birlikte geçti', r?.kanit, haber.baslik);
    });

    // Diğer haberlerde geçen açık ilişki türleri.
    (Array.isArray(haberler) ? haberler : []).forEach((h) => {
      if (!h || String(h.id) === String(haber.id)) return;
      (Array.isArray(h.aktor_iliskileri) ? h.aktor_iliskileri : []).forEach((r) => {
        ekle(aktorAdi(r?.aktor_a), aktorAdi(r?.aktor_b), r?.tur || 'birlikte geçti', r?.kanit, h.baslik);
      });
    });

    // Geriye dönük: açık ilişki yoksa birlikte geçme kaydı.
    if (harita.size === 0) {
      (Array.isArray(haberler) ? haberler : []).forEach((h) => {
        if (!h || String(h.id) === String(haber.id)) return;
        const hAktorler = (h.kilit_aktorler || []).map(aktorAdi).filter(Boolean);
        const ortak = aktorler.filter((a) => hAktorler.includes(a));
        for (let i = 0; i < ortak.length; i++) {
          for (let j = i + 1; j < ortak.length; j++) {
            ekle(ortak[i], ortak[j], 'birlikte geçti', '', h.baslik);
          }
        }
      });
    }

    return Array.from(harita.values());
  }, [haber, haberler, aktorler]);

  if (iliskiler.length === 0) return null;

  // Düğümleri çember üzerine yerleştir.
  const n = aktorler.length;
  const merkez = 150;
  const yaricap = 110;
  const konumlar = {};
  aktorler.forEach((a, i) => {
    const aci = (2 * Math.PI * i) / Math.max(n, 1);
    konumlar[a] = {
      x: merkez + yaricap * Math.cos(aci),
      y: merkez + yaricap * Math.sin(aci),
    };
  });

  return (
    <div className="pt-2">
      <span className="text-2xs font-bold uppercase tracking-widest text-slate-400 block mb-2">
        AKTÖR İLİŞKİ AĞI
      </span>
      <div className={`rounded-xl border p-3 ${karanlik ? 'border-slate-700 bg-slate-800/60' : 'border-slate-200 bg-slate-50'}`}>
        <svg viewBox="0 0 300 300" className="w-full max-w-[320px] mx-auto">
          {iliskiler.map((r, i) => {
            const a = konumlar[r.a];
            const b = konumlar[r.b];
            if (!a || !b) return null;
            const renk = TUR_RENK[r.tur] || '#64748b';
            const ortaX = (a.x + b.x) / 2;
            const ortaY = (a.y + b.y) / 2;
            return (
              <g key={i}>
                <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={renk} strokeWidth="2" opacity="0.7" />
                <title>{`${r.a} — ${r.b}: ${r.tur}${r.kanit ? ' | ' + r.kanit : ''}`}</title>
                <text x={ortaX} y={ortaY} fontSize="8" fill={renk} textAnchor="middle">
                  {r.tur}
                </text>
              </g>
            );
          })}
          {aktorler.map((a) => {
            const p = konumlar[a];
            return (
              <g key={a}>
                <circle cx={p.x} cy={p.y} r="16" fill="#0f172a" stroke="#94a3b8" strokeWidth="1.5" />
                <text x={p.x} y={p.y + 3} fontSize="8" fill="#f8fafc" textAnchor="middle">
                  {a.slice(0, 10)}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="mt-3 space-y-2 text-sm2">
          {iliskiler.map((r, i) => (
            <div key={i} className="flex flex-col gap-0.5">
              <span className="font-semibold">
                <span style={{ color: TUR_RENK[r.tur] || '#64748b' }}>●</span> {r.a} — {r.b}: {r.tur}
              </span>
              {r.kanit && <span className="text-slate-500">{r.kanit}</span>}
              {r.kaynaklar.size > 0 && (
                <span className="text-xs text-slate-400">Kaynak: {Array.from(r.kaynaklar).slice(0, 2).join(', ')}</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}