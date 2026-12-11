'use client';

import React, { useMemo, useState } from 'react';
import { ChevronDown, Network } from 'lucide-react';

const TUR_RENK = {
  'diplomatik iş birliği': '#3b82f6',
  'ekonomik ortaklık': '#22c55e',
  'askeri iş birliği': '#a855f7',
  'rekabet': '#f97316',
  'çatışma': '#ef4444',
  'müzakere': '#06b6d4',
  'stratejik bağımlılık': '#eab308',
  'birlikte geçti': '#94a3b8',
};

function aktorAdi(a) {
  return String(a || '').split('(').at(0).trim();
}

function ciftAnahtari(a, b) {
  return [a, b].sort().join('||');
}

export default function AktorIliskiAgi({ haber, haberler, karanlik }) {
  const [acikSatir, setAcikSatir] = useState(null);

  const aktorler = useMemo(
    () => (Array.isArray(haber?.kilit_aktorler) ? haber.kilit_aktorler.map(aktorAdi).filter(Boolean).slice(0, 8) : []),
    [haber]
  );

  const iliskiler = useMemo(() => {
    if (aktorler.length === 0) return [];
    const harita = new Map();

    function ekle(a, b, tur, kanit, kaynak) {
      if (!a || !b || a === b) return;
      if (!aktorler.includes(a) || !aktorler.includes(b)) return;
      const anahtar = ciftAnahtari(a, b);
      if (!harita.has(anahtar)) {
        harita.set(anahtar, { a, b, tur, kanit: kanit || '', kaynaklar: new Set() });
      }
      const kayit = harita.get(anahtar);
      if (kaynak && !kayit.kaynaklar.has(kaynak)) kayit.kaynaklar.add(kaynak);
      if (!kayit.kanit && kanit) kayit.kanit = kanit;
    }

    // Mevcut haberin açık ilişki türleri.
    (Array.isArray(haber?.aktor_iliskileri) ? haber.aktor_iliskileri : []).forEach((r) => {
      ekle(aktorAdi(r?.aktor_a), aktorAdi(r?.aktor_b), r?.tur || 'birlikte geçti', r?.kanit, haber.baslik);
    });

    // Diğer haberlerde geçen açık ilişki türleri.
    (Array.isArray(haberler) ? haberler : []).forEach((h) => {
      if (!h || String(h.id) === String(haber?.id)) return;
      (Array.isArray(h.aktor_iliskileri) ? h.aktor_iliskileri : []).forEach((r) => {
        ekle(aktorAdi(r?.aktor_a), aktorAdi(r?.aktor_b), r?.tur || 'birlikte geçti', r?.kanit, h.baslik);
      });
    });

    // Geriye dönük: açık ilişki yoksa birlikte geçme kaydı.
    if (harita.size === 0) {
      (Array.isArray(haberler) ? haberler : []).forEach((h) => {
        if (!h || String(h.id) === String(haber?.id)) return;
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

  if (!haber || iliskiler.length === 0) return null;

  return (
    <div className="pt-2">
      <div className="mb-2 flex items-center gap-1.5">
        <Network className="h-3.5 w-3.5 text-[var(--p-ink-soft)]" />
        <span className="text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
          Aktör İlişkileri
        </span>
        <span className="text-2xs text-[var(--p-ink-soft)]">· {iliskiler.length} bağ</span>
      </div>

      <div className="grid gap-1.5 sm:grid-cols-2">
        {iliskiler.map((r, i) => {
          const renk = TUR_RENK[r.tur] || '#94a3b8';
          const detayVar = Boolean(r.kanit) || r.kaynaklar.size > 0;
          const acik = acikSatir === i;
          return (
            <div
              key={`${r.a}-${r.b}-${i}`}
              className={`rounded-xl border px-2.5 py-2 ${
                karanlik ? 'border-slate-800 bg-slate-800/40' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <button
                type="button"
                onClick={() => detayVar && setAcikSatir(acik ? null : i)}
                aria-expanded={detayVar ? acik : undefined}
                className={`flex w-full items-start gap-2 text-left ${detayVar ? 'cursor-pointer' : 'cursor-default'}`}
              >
                <span
                  className="mt-1 h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: renk }}
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold leading-snug">
                    {r.a} <span className="text-[var(--p-ink-soft)]">↔</span> {r.b}
                  </span>
                  <span className="mt-0.5 block text-2xs font-semibold" style={{ color: renk }}>
                    {r.tur}
                  </span>
                </span>
                {detayVar && (
                  <ChevronDown
                    className={`mt-0.5 h-3 w-3 shrink-0 text-[var(--p-ink-soft)] transition-transform ${
                      acik ? 'rotate-180' : ''
                    }`}
                  />
                )}
              </button>

              {acik && (
                <div className="mt-1.5 space-y-1 border-t border-[var(--p-line)] pt-1.5">
                  {r.kanit && <p className="text-2xs leading-relaxed text-[var(--p-ink-soft)]">{r.kanit}</p>}
                  {r.kaynaklar.size > 0 && (
                    <p className="text-2xs text-[var(--p-ink-soft)]">
                      Kaynak: {Array.from(r.kaynaklar).slice(0, 2).join(' · ')}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
