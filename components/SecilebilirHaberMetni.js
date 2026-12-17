'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '../lib/supabase';

export default function SecilebilirHaberMetni({ haberId, haberBasligi, kaynakUrl, yayinTarihi, children }) {
  const [secim, setSecim] = useState(null);
  const [panelKapanis, setPanelKapanis] = useState(false);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [mesaj, setMesaj] = useState('');
  const [klasorler, setKlasorler] = useState([]);
  const [klasor, setKlasor] = useState('');
  const [klasorListesiAcik, setKlasorListesiAcik] = useState(false);
  const [yeniKlasorAcik, setYeniKlasorAcik] = useState(false);
  const [yeniKlasorAdi, setYeniKlasorAdi] = useState('');
  const [klasorHatasi, setKlasorHatasi] = useState('');
  const [profildeGoster, setProfildeGoster] = useState(false);
  const zamanlayici = useRef(null);
  const sonucZamanlayici = useRef(null);
  const kapanisZamanlayici = useRef(null);
  const toolbarEtkilesimi = useRef(false);
  const seciliMetin = useRef('');

  const paneliKapat = useCallback(() => {
    if (!secim) return;
    setPanelKapanis(true);
    if (kapanisZamanlayici.current) window.clearTimeout(kapanisZamanlayici.current);
    kapanisZamanlayici.current = window.setTimeout(() => {
      setSecim(null);
      setPanelKapanis(false);
      setMesaj('');
      setKlasorListesiAcik(false);
      setYeniKlasorAcik(false);
    }, 190);
  }, [secim]);

  const secimiKontrolEt = useCallback(() => {
    if (toolbarEtkilesimi.current) return;
    if (zamanlayici.current) window.clearTimeout(zamanlayici.current);
    zamanlayici.current = window.setTimeout(() => {
      if (toolbarEtkilesimi.current) return;
      const selection = window.getSelection?.();
      const metin = selection?.toString()?.replace(/\s+/g, ' ').trim() || '';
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
  }, [haberId, paneliKapat]);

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
      if (kapanisZamanlayici.current) window.clearTimeout(kapanisZamanlayici.current);
    };
  }, [secimiKontrolEt]);

  useEffect(() => {
    if (!secim) return;
    const konumGuncelle = () => {
      if (secim.mobil) {
        setSecim((onceki) => onceki ? {
          ...onceki,
          top: Math.max(12, Math.min(72, window.innerHeight * 0.12)),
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

  const klasorOlustur = useCallback(async () => {
    const ad = yeniKlasorAdi.trim().slice(0, 48);
    if (!ad) return;
    try {
      const { data: oturum } = await supabase.auth.getUser();
      const userId = oturum?.user?.id;
      if (!userId) throw new Error('Oturum doğrulanamadı.');
      const { data: yeni, error } = await supabase.from('haber_klasorleri').insert({ user_id: userId, ad }).select('id, ad').single();
      if (error) throw error;
      setKlasorler((onceki) => [...onceki.filter((x) => x.id !== yeni.id), yeni].sort((x, y) => x.ad.localeCompare(y.ad, 'tr')));
      setKlasor(yeni.ad); setYeniKlasorAdi(''); setYeniKlasorAcik(false); setKlasorHatasi('');
    } catch (error) { setKlasorHatasi(error?.message || 'Klasör oluşturulamadı.'); }
  }, [yeniKlasorAdi]);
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
      role="dialog"
      aria-label="Alıntıyı kaydet"
      onPointerDown={() => { toolbarEtkilesimi.current = true; }}
      onTouchStart={() => { toolbarEtkilesimi.current = true; }}
      className={`quote-save-panel ${panelKapanis ? 'quote-save-panel-exit' : 'quote-save-panel-enter'} fixed z-[2147483647] rounded-2xl border p-3.5 sm:p-4 shadow-2xl backdrop-blur-2xl`}
      style={{
        top: secim.mobil ? 'max(12px, env(safe-area-inset-top))' : secim.top,
        left: secim.mobil ? 12 : secim.left,
        width: secim.mobil ? 'calc(100vw - 24px)' : Math.max(secim.width, 300),
        maxHeight: secim.mobil ? 'min(72dvh, 560px)' : 'min(78vh, 560px)',
        overflowY: 'auto',
        overscrollBehavior: 'contain',
        WebkitOverflowScrolling: 'touch',
        touchAction: 'pan-y',
      }}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold quote-panel-title">Alıntını kaydet</p>
          <p className="mt-0.5 text-[11px] quote-panel-muted">Metnini kişisel arşivine ekle</p>
        </div>
        <button type="button" aria-label="Kapat" onClick={() => { toolbarEtkilesimi.current = false; setSecim(null); setMesaj(''); }} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full quote-panel-close">×</button>
      </div>
      <blockquote className="mb-4 max-h-24 overflow-y-auto rounded-xl border-l-[3px] border-amber-400 px-3 py-2.5 text-xs leading-relaxed quote-panel-quote">
        “{secim.metin}”
      </blockquote>
      <div className="space-y-3">
        <div>
          <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider quote-panel-muted">Klasör</span>
          <div className="flex items-center gap-2">
            <button type="button" aria-expanded={klasorListesiAcik} onClick={() => setKlasorListesiAcik((v) => !v)} className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-xl border px-3 text-left text-sm font-semibold quote-folder-trigger">
              <span className="truncate">{klasor || 'Klasörsüz'}</span>
              <span className="shrink-0 text-xs quote-panel-muted">{klasorListesiAcik ? 'Kapat' : 'Değiştir'}⌄</span>
            </button>
            <button type="button" aria-label="Yeni klasör oluştur" title="Yeni klasör oluştur" onClick={() => { setYeniKlasorAcik((v) => !v); setKlasorHatasi(''); setKlasorListesiAcik(false); }} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border quote-folder-add">+</button>
          </div>
          {klasorListesiAcik && (
            <div className="quote-folder-list mt-2 max-h-36 overflow-y-auto rounded-xl border p-1">
              <button type="button" onClick={() => { setKlasor(''); setKlasorListesiAcik(false); }} className={`w-full rounded-lg px-3 py-2.5 text-left text-sm transition ${klasor === '' ? 'quote-folder-selected' : 'quote-folder-option'}`}>Klasörsüz</button>
              {klasorler.map((item) => (
                <button key={item.id} type="button" onClick={() => { setKlasor(item.ad); setKlasorListesiAcik(false); }} className={`w-full rounded-lg px-3 py-2.5 text-left text-sm transition ${klasor === item.ad ? 'quote-folder-selected' : 'quote-folder-option'}`}>{item.ad}</button>
              ))}
              {klasorler.length === 0 && <p className="px-3 py-2 text-xs quote-panel-muted">Henüz klasörün yok. + ile oluşturabilirsin.</p>}
            </div>
          )}
        </div>
        {yeniKlasorAcik && (
          <form onSubmit={(e) => { e.preventDefault(); klasorOlustur(); }} className="flex items-center gap-2">
            <input autoFocus value={yeniKlasorAdi} onChange={(e) => setYeniKlasorAdi(e.target.value)} maxLength={48} placeholder="Yeni klasör adı" className="quote-folder-input min-h-10 min-w-0 flex-1 rounded-lg border px-3 text-sm outline-none focus:border-amber-400" />
            <button type="submit" disabled={!yeniKlasorAdi.trim()} className="rounded-lg bg-amber-400 px-3 py-2.5 text-xs font-semibold text-slate-950 disabled:opacity-40">Oluştur</button>
          </form>
        )}
        {klasorHatasi && <p className="text-[11px] text-rose-500">{klasorHatasi}</p>}
        <button type="button" role="switch" aria-checked={profildeGoster} onClick={() => setProfildeGoster((onceki) => !onceki)} className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-1 text-sm quote-panel-title">
          <span>Profilimde sergile</span>
          <span className={`relative h-6 w-11 shrink-0 overflow-hidden rounded-full transition-colors ${profildeGoster ? 'bg-amber-400' : 'quote-switch-off'}`}>
            <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${profildeGoster ? 'translate-x-5' : 'translate-x-0'}`} />
          </span>
        </button>
        <button type="button" onClick={alintiyiKaydet} disabled={kaydediliyor || mesaj === 'Kaydedildi'} className="w-full rounded-xl bg-amber-400 px-4 py-3 text-sm font-bold text-slate-950 shadow-sm transition hover:bg-amber-300 disabled:opacity-70">
          {kaydediliyor ? 'Kaydediliyor…' : mesaj === 'Kaydedildi' ? 'Kaydedildi' : 'Alıntıyı kaydet'}
        </button>
      </div>
      {mesaj && mesaj !== 'Kaydedildi' && <p role="status" className="mt-2 text-[11px] text-rose-500">{mesaj}</p>}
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
