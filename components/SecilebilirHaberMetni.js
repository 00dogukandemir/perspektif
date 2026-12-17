'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '../lib/supabase';

export default function SecilebilirHaberMetni({ haberId, haberBasligi, kaynakUrl, yayinTarihi, children }) {
  const [secim, setSecim] = useState(null);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [mesaj, setMesaj] = useState('');
  const [klasorler, setKlasorler] = useState([]);
  const [klasor, setKlasor] = useState('');
  const [profildeGoster, setProfildeGoster] = useState(false);
  const zamanlayici = useRef(null);
  const sonucZamanlayici = useRef(null);
  const toolbarEtkilesimi = useRef(false);
  const seciliMetin = useRef('');

  const secimiKontrolEt = useCallback(() => {
    if (toolbarEtkilesimi.current) return;
    if (zamanlayici.current) window.clearTimeout(zamanlayici.current);
    zamanlayici.current = window.setTimeout(() => {
      if (toolbarEtkilesimi.current) return;
      const selection = window.getSelection?.();
      const metin = selection?.toString()?.replace(/\\s+/g, ' ').trim() || '';
      if (!metin || metin.length < 12 || metin.length > 1200 || !selection?.rangeCount) {
        if (!metin) {
          window.setTimeout(() => {
            if (toolbarEtkilesimi.current) return;
            const current = window.getSelection?.()?.toString()?.trim() || '';
            if (!current) setSecim(null);
          }, 450);
        }
        return;
      }

      const root = document.getElementById('haber-metin-' + haberId);
      const range = selection.getRangeAt(0);
      if (!root || !root.contains(range.commonAncestorContainer)) return;
      const rect = range.getBoundingClientRect();
      if (!rect || (!rect.width && !rect.height)) return;

      seciliMetin.current = metin;
      const mobil = window.matchMedia('(max-width: 640px)').matches;
      const width = Math.min(320, window.innerWidth - 24);
      const left = mobil
        ? Math.max(12, (window.innerWidth - width) / 2)
        : Math.max(8, Math.min(window.innerWidth - width - 8, rect.left + rect.width / 2 - width / 2));
      const top = mobil
        ? Math.max(8, window.innerHeight - 220 - (window.visualViewport?.offsetTop || 0))
        : (rect.bottom + 210 < window.innerHeight ? rect.bottom + 8 : Math.max(8, rect.top - 190));
      setSecim({ metin, top, left, width, mobil });
      setMesaj('');
    }, 120);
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
      if (sonucZamanlayici.current) window.clearTimeout(sonucZamanlayici.current);
    };
  }, [secimiKontrolEt]);

  useEffect(() => {
    if (!secim) return;
    const konumGuncelle = () => {
      if (secim.mobil) {
        setSecim((onceki) => onceki ? {
          ...onceki,
          top: Math.max(8, window.innerHeight - 66 - (window.visualViewport?.offsetTop || 0)),
        } : onceki);
        return;
      }
      const selection = window.getSelection?.();
      if (!selection?.rangeCount || !selection.toString().trim()) return;
      const rect = selection.getRangeAt(0).getBoundingClientRect();
      if (!rect || (!rect.width && !rect.height)) return;
      setSecim((onceki) => onceki ? {
        ...onceki,
        left: Math.max(8, Math.min(window.innerWidth - onceki.width - 8, rect.left + rect.width / 2 - onceki.width / 2)),
        top: rect.bottom + 58 < window.innerHeight ? rect.bottom + 8 : Math.max(8, rect.top - 50),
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

  useEffect(() => {
    let iptal = false;
    (async () => {
      try {
        const { data } = await supabase.auth.getUser();
        if (!data?.user) return;
        const { data: liste } = await supabase.from('haber_klasorleri').select('id, ad').eq('user_id', data.user.id).order('ad');
        if (!iptal) setKlasorler(liste || []);
      } catch {}
    })();
    return () => { iptal = true; };
  }, []);

  const alintiyiKaydet = useCallback(async () => {
    const metin = secim?.metin || seciliMetin.current;
    if (!metin || kaydediliyor) return;
    setKaydediliyor(true);
    setMesaj('');
    try {
      const { data, error } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      if (error || !token) throw new Error('Alıntıyı kaydetmek için önce giriş yapmalısın.');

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
            klasor,
            profilde_goster: profildeGoster,
          },
        }),
      });
      const sonuc = await response.json().catch(() => ({}));
      if (!response.ok || !sonuc.ok) throw new Error(sonuc.error || 'Alıntı kaydedilemedi.');

      window.dispatchEvent(new CustomEvent('perspektif:alinti-kaydedildi', { detail: sonuc.alinti }));
      setMesaj('Kaydedildi');
      sonucZamanlayici.current = window.setTimeout(() => {
        setSecim(null);
        setMesaj('');
        window.getSelection?.()?.removeAllRanges();
      }, 1300);
    } catch (error) {
      setMesaj(error?.message || 'Alıntı kaydedilemedi.');
    } finally {
      setKaydediliyor(false);
      toolbarEtkilesimi.current = false;
    }
  }, [secim, kaydediliyor, haberId, haberBasligi, kaynakUrl, yayinTarihi, klasor, profildeGoster]);

  const toolbar = secim && typeof document !== 'undefined' ? createPortal(
    <div
      role="toolbar"
      aria-label="Alıntı işlemi"
      onPointerDown={(event) => {
        toolbarEtkilesimi.current = true;
        // Seçim metninin butona basılırken kaybolmasını önle; metin zaten state/ref içinde saklı.
        if (event.pointerType !== 'touch') event.preventDefault();
      }}
      onTouchStart={() => { toolbarEtkilesimi.current = true; }}
      className="fixed z-[2147483647] rounded-xl border border-slate-700 bg-slate-950 p-3 text-white shadow-xl"
      style={{
        top: secim.top,
        left: secim.left,
        width: Math.max(secim.width, 280),
        paddingBottom: secim.mobil ? 'calc(8px + env(safe-area-inset-bottom))' : undefined,
      }}
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Seçtiğin alıntı</p>
        <button
          type="button"
          aria-label="Kapat"
          onClick={() => { toolbarEtkilesimi.current = false; setSecim(null); setMesaj(''); }}
          className="text-sm leading-none text-slate-400 hover:text-white"
        >×</button>
      </div>
      <blockquote className="mb-3 max-h-20 overflow-hidden border-l-2 border-amber-400 pl-2.5 text-xs leading-relaxed text-slate-100">
        “{secim.metin}”
      </blockquote>
      <div className="space-y-2">
        <select
          value={klasor}
          onChange={(e) => setKlasor(e.target.value)}
          className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-200 outline-none focus:border-amber-400"
          aria-label="Alıntı klasörü"
        >
          <option value="">Klasörsüz</option>
          {klasorler.map((item) => <option key={item.id} value={item.ad}>{item.ad}</option>)}
        </select>
        <label className="flex cursor-pointer items-center gap-2 text-[11px] text-slate-300">
          <input type="checkbox" checked={profildeGoster} onChange={(e) => setProfildeGoster(e.target.checked)} className="accent-amber-400" />
          Profilimde sergile
        </label>
        <button
          type="button"
          onClick={alintiyiKaydet}
          disabled={kaydediliyor || mesaj === 'Kaydedildi'}
          className="w-full rounded-lg bg-amber-400 px-3 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-70"
        >
          {kaydediliyor ? 'Kaydediliyor…' : mesaj === 'Kaydedildi' ? 'Kaydedildi' : 'Alıntıyı kaydet'}
        </button>
      </div>
      {mesaj && mesaj !== 'Kaydedildi' && <p role="status" className="mt-2 text-[11px] text-rose-300">{mesaj}</p>}
    </div>,
    document.body
  ) : null;

  return (
    <div id={'haber-metin-' + haberId} className="relative min-w-0">
      {children}
      {toolbar}
    </div>
  );
}
