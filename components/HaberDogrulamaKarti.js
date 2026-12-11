'use client';

import React from 'react';

export default function HaberDogrulamaKarti({ haber, haberler, karanlik }) {
  if (!haber) return null;

  const iliskiliSayi = (Array.isArray(haberler) ? haberler : []).filter((h) => {
    if (!h || String(h.id) === String(haber.id)) return false;
    if (haber.olay_id && h.olay_id && String(haber.olay_id) === String(h.olay_id)) return true;
    if (haber.konu_ekseni && h.konu_ekseni === haber.konu_ekseni) return true;
    if (haber.kategori && h.kategori === haber.kategori) return true;
    const setA = new Set((haber.kilit_aktorler || []).map((x) => String(x).toLowerCase()));
    return (h.kilit_aktorler || []).some((x) => setA.has(String(x).toLowerCase()));
  }).length;

  const kaynaklar = Array.isArray(haber.kaynaklar) ? haber.kaynaklar : [];

  return (
    <div className="pt-2">
      <span className="text-2xs font-bold uppercase tracking-widest text-slate-400 block mb-2">
        İLİŞKİLİ GELİŞMELER VE KAYNAK BİLGİSİ
      </span>
      <div className={`rounded-xl border p-3 text-sm2 space-y-2 ${karanlik ? 'border-slate-700 bg-slate-800/60' : 'border-slate-200 bg-slate-50'}`}>
        <div>
          <span className="text-2xs font-bold text-slate-400 block">Arşivdeki benzer gelişmeler</span>
          <span>{iliskiliSayi}</span>
        </div>
        <div>
          <span className="text-2xs font-bold text-slate-400 block">Ham haber kaynak sayısı</span>
          <span>{haber.kaynak_sayisi || 1}</span>
        </div>
        {kaynaklar.length > 0 && (
          <div>
            <span className="text-2xs font-bold text-slate-400 block">Ham haber kaynakları</span>
            <ul className="list-disc ml-4 text-xs">
              {kaynaklar.slice(0, 6).map((k, i) => (
                <li key={i}>{String(k)}</li>
              ))}
            </ul>
          </div>
        )}
        {haber.kaynak_url && (
          <div>
            <span className="text-2xs font-bold text-slate-400 block">Kaynak</span>
            <a href={haber.kaynak_url} target="_blank" rel="noreferrer" className="text-blue-600 underline break-all">
              {haber.kaynak_url}
            </a>
          </div>
        )}
        <p className="text-2xs text-slate-500 leading-relaxed">
          Kaynak doğrulaması henüz yapılmadı. Bu kart yalnızca arşivdeki benzer gelişmeleri ve ham haber kaynak listesini gösterir.
        </p>
      </div>
    </div>
  );
}