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
  const [yeniKlasorAcik, setYeniKlasorAcik] = useState(false);
  const [yeniKlasorAdi, setYeniKlasorAdi] = useState('');
  const [klasorHatasi, setKlasorHatasi] = useState('');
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
      role="toolbar"
      aria-label="Alıntı işlemi"
      onPointerDown={(event) => {
        toolbarEtkilesimi.current = true;
        // Metin seçimi state/ref içinde saklı; varsayılan pointer davranışını engelleme.
        // Aksi halde native select açılır menüsü masaüstünde tıklanamaz.
      }}
      onTouchStart={() => { toolbarEtkilesimi.current = true; }}
      className="fixed z-[2147483647] rounded-2xl border border-white/10 bg-slate-950/95 p-3 text-white shadow-[0_12px_40px_rgba(0,0,0,0.24)] backdrop-blur-xl"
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
      <blockquote className="mb-3 max-h-20 overflow-hidden border-l border-amber-400/70 pl-3 text-xs leading-relaxed text-slate-200">
        “{secim.metin}”
      </blockquote>
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <label className="min-w-0 flex-1 text-xs text-slate-400">
            <span className="sr-only">Alıntı klasörü</span>
            <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-slate-400">Klasör seçimi</span>
            <select value={klasor} onChange={(e) => setKlasor(e.target.value)} className="w-full cursor-pointer rounded-lg border border-white/20 bg-slate-900 px-3 py-2.5 text-sm font-semibold text-white outline-none transition hover:border-white/30 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20" aria-label="Alıntı klasörü">
              <option className="bg-slate-900 text-white" value="">Klasörsüz</option>
              {klasorler.map((item) => <option className="bg-slate-900 text-white" key={item.id} value={item.ad}>{item.ad}</option>)}
            </select>
          </label>
          <button type="button" aria-label="Yeni klasör oluştur" title="Yeni klasör oluştur" onClick={() => { setYeniKlasorAcik((v) => !v); setKlasorHatasi(""); }} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-base text-slate-300 transition hover:bg-white/10 hover:text-amber-300">+</button>
        </div>
        {yeniKlasorAcik && (
          <form onSubmit={(e) => { e.preventDefault(); klasorOlustur(); }} className="flex items-center gap-2">
            <input autoFocus value={yeniKlasorAdi} onChange={(e) => setYeniKlasorAdi(e.target.value)} maxLength={48} placeholder="Klasör adı" className="min-w-0 flex-1 border-b border-white/20 bg-transparent py-2 text-xs text-white outline-none focus:border-amber-400" />
            <button type="submit" disabled={!yeniKlasorAdi.trim()} className="text-xs font-medium text-amber-300 disabled:opacity-40">Oluştur</button>
          </form>
        )}
        {klasorHatasi && <p className="text-[10px] text-rose-400">{klasorHatasi}</p>}
        <button
          type="button"
          role="switch"
          aria-checked={profildeGoster}
          onClick={() => setProfildeGoster((onceki) => !onceki)}
          className="flex w-full items-center justify-between gap-3 py-1 text-xs text-slate-300"
        >
          <span>Profilimde sergile</span>
          <span className={`relative h-5 w-9 shrink-0 overflow-hidden rounded-full transition-colors ${profildeGoster ? 'bg-amber-400' : 'bg-slate-700'}`}>
            <span className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${profildeGoster ? 'translate-x-4' : 'translate-x-0'}`} />
          </span>
        </button>
        <button
          type="button"
          onClick={alintiyiKaydet}
          disabled={kaydediliyor || mesaj === 'Kaydedildi'}
          className="w-full rounded-xl bg-amber-400 px-3 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-70"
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
