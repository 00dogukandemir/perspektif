'use client';

import React from 'react';
import Link from 'next/link';

function ortakAktorler(a, b) {
  const setA = new Set((a?.kilit_aktorler || []).map((x) => String(x).toLowerCase()));
  return (b?.kilit_aktorler || []).filter((x) => setA.has(String(x).toLowerCase()));
}

function iliskiBilgisi(haber, h) {
  if (haber.olay_id && h.olay_id && String(haber.olay_id) === String(h.olay_id)) {
    return { etiket: 'aynı olay', kanit: 'Aynı olay kimliği paylaşılıyor.' };
  }
  const ortak = ortakAktorler(haber, h);
  if (ortak.length > 0) {
    return { etiket: 'ortak aktör', kanit: `Ortak aktörler: ${ortak.slice(0, 3).join(', ')}.` };
  }
  if (haber.konu_ekseni && h.konu_ekseni === haber.konu_ekseni) {
    return { etiket: 'konu benzerliği', kanit: 'Aynı konu ekseni.' };
  }
  if (haber.kategori && h.kategori === haber.kategori) {
    return { etiket: 'aynı kategori', kanit: `Aynı kategori: ${haber.kategori}.` };
  }
  return { etiket: 'ilgili', kanit: 'Genel konu yakınlığı.' };
}

const ETIKET_RENK = {
  'aynı olay': 'bg-blue-100 text-blue-700',
  'ortak aktör': 'bg-violet-100 text-violet-700',
  'konu benzerliği': 'bg-emerald-100 text-emerald-700',
  'aynı kategori': 'bg-slate-100 text-slate-700',
  'ilgili': 'bg-amber-100 text-amber-700',
};

export default function HaberBaglantilari({ haber, haberler, karanlik }) {
  if (!haber) return null;

  const iliskili = (Array.isArray(haberler) ? haberler : [])
    .filter((h) => h && String(h.id) !== String(haber.id))
    .filter((h) => {
      if (haber.olay_id && h.olay_id && String(haber.olay_id) === String(h.olay_id)) return true;
      if (haber.konu_ekseni && h.konu_ekseni === haber.konu_ekseni) return true;
      if (haber.kategori && h.kategori === haber.kategori) return true;
      return ortakAktorler(haber, h).length > 0;
    })
    .map((h) => ({ ...h, iliski: iliskiBilgisi(haber, h) }))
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
              <div className="flex items-start gap-2 flex-wrap">
                <span className={`text-2xs px-2 py-0.5 rounded-full font-bold ${ETIKET_RENK[h.iliski.etiket] || 'bg-slate-100 text-slate-700'}`}>
                  {h.iliski.etiket}
                </span>
                <Link
                  href={`/haber/${encodeURIComponent(h.id)}`}
                  className="font-semibold underline-offset-4 hover:underline"
                >
                  {h.baslik}
                </Link>
              </div>
              <div className="text-2xs text-slate-400 ml-1 mt-0.5">
                {h.iliski.kanit}
                {h.kategori ? ` · ${h.kategori}` : ''}
                {h.created_at ? ` · ${new Date(h.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}` : ''}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}