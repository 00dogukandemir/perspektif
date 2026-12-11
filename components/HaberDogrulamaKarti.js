'use client';

import React from 'react';

export default function HaberDogrulamaKarti({ haber, haberler, karanlik }) {
  if (!haber) return null;

  const iliskiliSayi = (Array.isArray(haberler) ? haberler : []).filter((h) => {
    if (!h || String(h.id) === String(haber.id)) return false;
    if (haber.konu_ekseni && h.konu_ekseni === haber.konu_ekseni) return true;
    if (haber.kategori && h.kategori === haber.kategori) return true;
    const setA = new Set((haber.kilit_aktorler || []).map((x) => String(x).toLowerCase()));
    return (h.kilit_aktorler || []).some((x) => setA.has(String(x).toLowerCase()));
  }).length;

  const durum = iliskiliSayi >= 2 ? 'Çoklu kaynak' : iliskiliSayi === 1 ? 'Sınırlı doğrulama' : 'Tek kaynak';

  return (
    <div className="pt-2">
      <span className="text-2xs font-bold uppercase tracking-widest text-slate-400 block mb-2">
        HABER DOĞRULAMA KARTI
      </span>
      <div className={`rounded-xl border p-3 text-sm2 space-y-2 ${karanlik ? 'border-slate-700 bg-slate-800/60' : 'border-slate-200 bg-slate-50'}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold">Olayın doğrulanma durumu</span>
          <span className="text-2xs font-bold px-2 py-1 rounded bg-slate-200/70 dark:bg-slate-700">{durum}</span>
        </div>
        <div>
          <span className="text-2xs font-bold text-slate-400 block">İlgili gelişme sayısı</span>
          <span>{iliskiliSayi}</span>
        </div>
        {haber.kaynak_url && (
          <div>
            <span className="text-2xs font-bold text-slate-400 block">Kaynak</span>
            <a href={haber.kaynak_url} target="_blank" rel="noreferrer" className="text-blue-600 underline break-all">
              {haber.kaynak_url}
            </a>
          </div>
        )}
        <p className="text-2xs text-slate-500 leading-relaxed">
          Olayın doğrulanması ile analiz yorumu ayrı tutulmalıdır. Tek bir yüksek puan diğer eksiklikleri otomatik olarak kapatmaz.
        </p>
      </div>
    </div>
  );
}