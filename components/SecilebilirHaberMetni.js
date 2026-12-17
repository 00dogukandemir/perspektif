'use client';

import React, { useCallback, useState } from 'react';
import { supabase } from '../lib/supabase';

export default function SecilebilirHaberMetni({ haberId, haberBasligi, kaynakUrl, yayinTarihi, children }) {
  const [secim, setSecim] = useState(null);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [mesaj, setMesaj] = useState('');

  const secimiOku = useCallback(() => {
    const selection = window.getSelection?.();
    const metin = selection?.toString()?.trim() || '';
    if (!metin || metin.length < 12 || metin.length > 1200 || !selection?.rangeCount) {
      setSecim(null);
      return;
    }
    const root = document.getElementById('haber-metin-' + haberId);
    const range = selection.getRangeAt(0);
    if (!root || !root.contains(range.commonAncestorContainer)) {
      setSecim(null);
      return;
    }
    const rect = range.getBoundingClientRect();
    if (!rect || (!rect.width && !rect.height)) return;
    setSecim({ metin, top: Math.max(12, rect.top - 54), left: Math.max(12, Math.min(window.innerWidth - 220, rect.left + rect.width / 2 - 100)) });
    setMesaj('');
  }, [haberId]);

  const alintiyiKaydet = useCallback(async () => {
    if (!secim?.metin || kaydediliyor) return;
    setKaydediliyor(true);
    setMesaj('');
    try {
      const { data, error } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      if (error || !token) {
        setMesaj('Alıntıyı profiline eklemek için giriş yapmalısın.');
        return;
      }
      const response = await fetch('/api/kayitlarim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({
          haberId,
          action: 'quote',
          quote: {
            metin: secim.metin,
            haber_basligi: haberBasligi,
            kaynak_url: kaynakUrl || window.location.href,
            yayin_tarihi: yayinTarihi || new Date().toISOString(),
          },
        }),
      });
      const sonuc = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(sonuc.error || 'Alıntı kaydedilemedi.');
      setMesaj('Alıntı profilindeki Araştırma Dosyam bölümüne eklendi.');
      window.getSelection?.()?.removeAllRanges();
      setSecim(null);
    } catch (error) {
      setMesaj(error?.message || 'Alıntı kaydedilemedi.');
    } finally {
      setKaydediliyor(false);
    }
  }, [secim, kaydediliyor, haberId, haberBasligi, kaynakUrl, yayinTarihi]);

  return (
    <div id={'haber-metin-' + haberId} className="relative" onMouseUp={secimiOku} onTouchEnd={secimiOku}>
      {children}
      {secim && (
        <div className="fixed z-[100] flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950 px-2 py-1.5 text-white shadow-2xl" style={{ top: secim.top, left: secim.left }} onMouseDown={(event) => event.preventDefault()}>
          <button type="button" onClick={alintiyiKaydet} disabled={kaydediliyor} className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-60">{kaydediliyor ? 'Kaydediliyor…' : 'Alıntıyı profile ekle'}</button>
          <button type="button" aria-label="Alıntı araçlarını kapat" onClick={() => setSecim(null)} className="rounded-lg px-2 py-1.5 text-xs text-slate-300 hover:bg-slate-800">×</button>
        </div>
      )}
      {mesaj && <p role="status" className="mt-3 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-[var(--p-ink-soft)]">{mesaj}</p>}
      <p className="mt-4 text-[10px] text-[var(--p-ink-soft)]">Metinden bir bölümü seçerek kaynak gösterimli alıntı olarak profilindeki Araştırma Dosyam’a ekleyebilirsin.</p>
    </div>
  );
}
