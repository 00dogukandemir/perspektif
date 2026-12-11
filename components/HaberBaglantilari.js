'use client';

import React from 'react';

function ortakAktorVar(a, b) {
  const setA = new Set((a?.kilit_aktorler || []).map((x) => String(x).toLowerCase()));
  return (b?.kilit_aktorler || []).some((x) => setA.has(String(x).toLowerCase()));
}

export default function HaberBaglantilari({ haber, haberler, karanlik }) {
  if (!haber) return null;

  const iliskili = (Array.isArray(haberler) ? haberler : [])
    .filter((h) => h && String(h.id) !== String(haber.id))
    .filter((h) => {
      if (haber.konu_ekseni && h.konu_ekseni === haber.konu_ekseni) return true;
      if (haber.kategori && h.kategori === haber.kategori) return true;
      return ortakAktorVar(haber, h);
    })
    .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
    .slice(0, 6);

  const etkiler = Array.isArray(haber.olasi_etkiler) ? haber.olasi_etkiler.slice(0, 4) : [];

  if (iliskili.length === 0 && etkiler.length === 0) return null;

  return (
    <div className="pt-2">
      <span className="text-2xs font-bold uppercase tracking-widest text-slate-400 block mb-2">
        BAĞLANTILI GELİŞMELER VE ETKİ ZİNCİRİ
      </span>
      {etkiler.length > 0 && (
        <ul className={`space-y-1.5 text-sm2 leading-relaxed mb-3 ${karanlik ? 'text-slate-200' : 'text-slate-800'}`}>
          {etkiler.map((e, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="text-slate-400 font-bold">→</span>
              <span>{e}</span>
            </li>
          ))}
        </ul>
      )}
      {iliskili.length > 0 && (
        <ul className="space-y-2">
          {iliskili.map((h) => (
            <li key={h.id} className={`text-sm2 leading-snug ${karanlik ? 'text-slate-300' : 'text-slate-700'}`}>
              <span className="font-semibold">{h.baslik}</span>
              <span className="text-2xs text-slate-400 ml-2">
                {h.kategori}
                {h.created_at ? ` · ${new Date(h.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}` : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}