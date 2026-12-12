'use client';

import React from 'react';

export default function HaberDogrulamaKarti({ haber, haberler, karanlik }) {
  if (!haber) return null;

  const liste = Array.isArray(haberler) ? haberler : [];
  const ayniOlay = liste.filter(
    (h) => h && String(h.id) !== String(haber.id) && haber.olay_id && String(h.olay_id) === String(haber.olay_id)
  );
  const iliskili = liste.filter((h) => {
    if (!h || String(h.id) === String(haber.id)) return false;
    if (haber.olay_id && h.olay_id) return false;
    if (haber.konu_ekseni && h.konu_ekseni === haber.konu_ekseni) return true;
    const setA = new Set((haber.kilit_aktorler || []).map((x) => String(x).toLowerCase()));
    return (h.kilit_aktorler || []).some((x) => setA.has(String(x).toLowerCase()));
  });

  const kaynaklar = Array.isArray(haber.kaynaklar) ? haber.kaynaklar : [];

  return (
    <div className="pt-2">
      <span className="text-2xs font-bold uppercase tracking-widest text-slate-400 block mb-2">
        KAYNAK VE DOĞRULAMA BİLGİSİ
      </span>
      <div className={`rounded-xl border p-3 text-sm2 space-y-2 ${karanlik ? 'border-slate-700 bg-slate-800/60' : 'border-slate-200 bg-slate-50'}`}>
        <div>
          <span className="text-2xs font-bold text-slate-400 block">Aynı olay kimliğindeki kayıtlar</span>
          <span>{ayniOlay.length}</span>
        </div>
        <div>
          <span className="text-2xs font-bold text-slate-400 block">İlişkili gelişmeler</span>
          <span>{iliskili.length}</span>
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
          Kaynak doğrulaması henüz yapılmadı. Bu kart yalnızca ham kaynak listesini, aynı olay kimliğindeki
          kayıtları ve ilişkili gelişmeleri gösterir. Doğrulama sonucu ayrı haber_kaynaklari tablosunda tutulur.
        </p>
      </div>
    </div>
  );
}
