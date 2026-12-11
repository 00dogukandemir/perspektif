'use client';

import React from 'react';
import Link from 'next/link';

function ortakAktorler(a, b) {
  const setA = new Set((a?.kilit_aktorler || []).map((x) => String(x).toLowerCase()));
  return (b?.kilit_aktorler || []).filter((x) => setA.has(String(x).toLowerCase()));
}

// Hangi alan üzerinden ilişkili olduğunu kısa bir etiketle söyler.
function iliskiEtiketi(haber, h) {
  if (haber.olay_id && h.olay_id && String(haber.olay_id) === String(h.olay_id)) return 'aynı olay';
  if (ortakAktorler(haber, h).length > 0) return 'ortak aktör';
  if (haber.konu_ekseni && h.konu_ekseni === haber.konu_ekseni) return 'aynı konu';
  if (haber.kategori && h.kategori === haber.kategori) return 'aynı kategori';
  return 'ilgili';
}

export default function OlayZamanCizelgesi({ haber, haberler, karanlik }) {
  if (!haber) return null;

  const iliskili = (Array.isArray(haberler) ? haberler : [])
    .filter((h) => h && String(h.id) !== String(haber.id))
    .filter((h) => {
      // Olay kimliği varsa yalnızca aynı olayın haberleri gösterilir.
      if (haber.olay_id && h.olay_id) {
        return String(h.olay_id) === String(haber.olay_id);
      }
      // Eski kayıtlar için geriye dönük eşleştirme.
      if (haber.konu_ekseni && h.konu_ekseni === haber.konu_ekseni) return true;
      if (haber.kategori && h.kategori === haber.kategori) return true;
      return ortakAktorler(haber, h).length > 0;
    })
    .sort((a, b) => new Date(a.created_at || 0) - new Date(b.created_at || 0))
    .slice(0, 8);

  if (iliskili.length === 0) return null;

  return (
    <div className="pt-2">
      <span className="text-2xs font-bold uppercase tracking-widest text-slate-400 block mb-2">
        OLAYIN GEÇMİŞİ
      </span>
      <ol className="relative border-l border-slate-300/60 ml-2 space-y-3">
        {iliskili.map((h) => (
          <li key={h.id} className="ml-4">
            <span className="absolute -left-1.5 mt-1.5 w-3 h-3 rounded-full bg-slate-400" />
            <time className={`block text-2xs font-bold ${karanlik ? 'text-slate-400' : 'text-slate-500'}`}>
              {h.created_at ? new Date(h.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}
            </time>
            <Link
              href={`/haber/${encodeURIComponent(h.id)}`}
              className={`block text-sm2 leading-snug underline-offset-4 hover:underline ${karanlik ? 'text-slate-200' : 'text-slate-800'}`}
            >
              {h.baslik}
            </Link>
            <span className={`mt-0.5 inline-block text-2xs ${karanlik ? 'text-slate-500' : 'text-slate-400'}`}>
              {iliskiEtiketi(haber, h)}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
