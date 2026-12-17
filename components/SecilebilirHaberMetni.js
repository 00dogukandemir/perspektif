'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '../lib/supabase';

export default function SecilebilirHaberMetni({ haberId, haberBasligi, kaynakUrl, yayinTarihi, children }) {
  const [secim, setSecim] = useState(null);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [mesaj, setMesaj] = useState('');
  const zamanlayici = useRef(null);
  const sonMetin = useRef('');

  const secimiKontrolEt = useCallback(() => {
    if (zamanlayici.current) window.clearTimeout(zamanlayici.current);
    // selectionchange, masaüstü fare seçimi ve mobil uzun-basılı seçim için ortak tetikleyicidir.
    zamanlayici.current = window.setTimeout(() => {
      const selection = window.getSelection?.();
      const metin = selection?.toString()?.replace(/\s+/g, ' ').trim() || '';
      if (!metin || metin.length < 12 || metin.length > 1200 || !selection?.rangeCount) {
        // Tarayıcı menüsü açılırken seçim kısa süreli boşalabiliyor; mevcut araç çubuğunu hemen kapatma.
        if (!metin) {
          window.setTimeout(() => {
            const current = window.getSelection?.()?.toString()?.trim() || '';
            if (!current) setSecim(null);
          }, 500);
        }
        return;
      }

      const root = document.getElementById('haber-metin-' + haberId);
      const range = selection.getRangeAt(0);
      if (!root || !root.contains(range.commonAncestorContainer)) return;

      const rect = range.getBoundingClientRect();
      if (!rect || (!rect.width && !rect.height)) return;
      sonMetin.current = metin;

      const mobil = window.matchMedia('(max-width: 640px)').matches;
      const width = Math.min(300, window.innerWidth - 24);
      const left = mobil
        ? Math.max(12, (window.innerWidth - width) / 2)
        : Math.max(8, Math.min(window.innerWidth - width - 8, rect.left + rect.width / 2 - width / 2));
      const top = mobil
        ? Math.max(8, window.innerHeight - 76 - (window.visualViewport?.offsetTop || 0))
        : (rect.bottom + 70 < window.innerHeight ? rect.bottom + 10 : Math.max(8, rect.top - 62));
      setSecim({ metin, top, left, width, mobil });
      setMesaj('');
    }, 140);
  }, [haberId]);

  useEffect(() => {
    document.addEventListener('selectionchange', secimiKontrolEt);
    document.addEventListener('pointerup', secimiKontrolEt, true);
    document.addEventListener('touchend', secimiKontrolEt, { capture: true, passive: true });
    document.addEventListener('mouseup', secimiKontrolEt, true);
    return () => {
      document.removeEventListener('selectionchange', secimiKontrolEt);
      document.removeEventListener('pointerup', secimiKontrolEt, true);
      document.removeEventListener('touchend', secimiKontrolEt, true);
      document.removeEventListener('mouseup', secimiKontrolEt, true);
      if (zamanlayici.current) window.clearTimeout(zamanlayici.current);
    };
  }, [secimiKontrolEt]);

  useEffect(() => {
    if (!secim) return;
    const konumGuncelle = () => {
      if (secim.mobil) {
        setSecim((onceki) => onceki ? { ...onceki, top: Math.max(8, window.innerHeight - 76 - (window.visualViewport?.offsetTop || 0)) } : onceki);
        return;
      }
      const selection = window.getSelection?.();
      if (!selection?.rangeCount || !selection.toString().trim()) return;
      const rect = selection.getRangeAt(0).getBoundingClientRect();
      if (!rect || (!rect.width && !rect.height)) return;
      setSecim((onceki) => onceki ? {
        ...onceki,
        left: Math.max(8, Math.min(window.innerWidth - onceki.width - 8, rect.left + rect.width / 2 - onceki.width / 2)),
        top: rect.bottom + 70 < window.innerHeight ? rect.bottom + 10 : Math.max(8, rect.top - 62),
      } : onceki);
    };
    window.addEventListener('resize', konumGuncelle);
    window.addEventListener('scroll', konumGuncelle, true);
    window.visualViewport?.addEventListener('resize', konumGuncelle);
    return () => {
      window.removeEventListener('resize', konumGuncelle);
      window.removeEventListener('scroll', konumGuncelle, true);
      window.visualViewport?.removeEventListener('resize', konumGuncelle);
    };
  }, [secim]);

  const alintiyiKaydet = useCallback(async () => {
    const metin = secim?.metin || sonMetin.current;
    if (!metin || kaydediliyor) return;
    setKaydediliyor(true);
    setMesaj('');
    try {
      const { data, error } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      if (error || !token) {
        setMesaj('Alıntıyı kaydetmek için önce giriş yapmalısın.');
        return;
      }
      const response = await fetch('/api/kayitlarim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({
          haberId,
          action: 'quote',
          quote: {
            metin,
            haber_basligi: haberBasligi,
            kaynak_url: kaynakUrl || window.location.href,
            yayin_tarihi: yayinTarihi || null,
          },
        }),
      });
      const sonuc = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(sonuc.error || 'Alıntı kaydedilemedi.');
      setMesaj('Alıntı profilindeki Araştırma Dosyam bölümüne eklendi.');
      setSecim(null);
      window.getSelection?.()?.removeAllRanges();
    } catch (error) {
      setMesaj(error?.message || 'Alıntı kaydedilemedi.');
    } finally {
      setKaydediliyor(false);
    }
  }, [secim, kaydediliyor, haberId, haberBasligi, kaynakUrl, yayinTarihi]);

  const aracCubugu = secim && typeof document !== 'undefined' ? createPortal(
    <div
      role="toolbar"
      aria-label="Seçili metin alıntı işlemleri"
      className="fixed flex items-center gap-2 rounded-2xl border border-slate-700 bg-slate-950 px-2.5 py-2.5 text-white shadow-2xl"
      style={{
        top: secim.top,
        left: secim.left,
        width: secim.width,
        zIndex: 2147483647,
        paddingBottom: secim.mobil ? 'calc(10px + env(safe-area-inset-bottom))' : undefined,
      }}
    >
      <button
        type="button"
        onClick={alintiyiKaydet}
        disabled={kaydediliyor}
        className="flex-1 rounded-xl bg-amber-400 px-3 py-2.5 text-center text-xs font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-60"
      >
        {kaydediliyor ? 'Kaydediliyor…' : 'Alıntıyı profile ekle'}
      </button>
      <button
        type="button"
        aria-label="Alıntı araçlarını kapat"
        onClick={() => setSecim(null)}
        className="rounded-lg px-2.5 py-2 text-lg leading-none text-slate-300 hover:bg-slate-800"
      >×</button>
    </div>,
    document.body
  ) : null;

  return (
    <div id={'haber-metin-' + haberId} className="relative min-w-0">
      {children}
      {aracCubugu}
      {mesaj && <p role="status" className="mt-3 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-[var(--p-ink-soft)]">{mesaj}</p>}
    </div>
  );
}
