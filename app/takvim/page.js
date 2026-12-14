'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import AltSayfaKabugu from '../../components/AltSayfaKabugu';

const HATIRLATMA_ANAHTARI = 'perspektif_takvim_hatirlatmalari';

function olayAnahtari(t, i) {
  return `${t.gun || ''}|${t.olay || ''}|${i}`;
}

export default function TakvimSayfasi() {
  const [takvim, setTakvim] = useState([]);
  const [baslik, setBaslik] = useState('');
  const [yukleniyor, setYukleniyor] = useState(true);
  const [hatirlatmalar, setHatirlatmalar] = useState([]);

  useEffect(() => {
    try {
      const kayit = JSON.parse(localStorage.getItem(HATIRLATMA_ANAHTARI) || '[]');
      if (Array.isArray(kayit)) setHatirlatmalar(kayit);
    } catch {}
  }, []);

  useEffect(() => {
    let aktif = true;
    async function yukle() {
      setYukleniyor(true);
      const { data } = await supabase
        .from('haftalik_analiz')
        .select('hafta_basligi, takvim, created_at')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!aktif) return;
      setBaslik(data?.hafta_basligi || '');
      setTakvim(Array.isArray(data?.takvim) ? data.takvim : []);
      setYukleniyor(false);
    }
    yukle();
    return () => {
      aktif = false;
    };
  }, []);

  function hatirlatDegistir(anahtar) {
    setHatirlatmalar((onceki) => {
      const yeni = onceki.includes(anahtar)
        ? onceki.filter((x) => x !== anahtar)
        : [...onceki, anahtar];
      try {
        localStorage.setItem(HATIRLATMA_ANAHTARI, JSON.stringify(yeni));
      } catch {}
      return yeni;
    });
  }

  const resmi = takvim.filter((t) => t.tur === 'resmi');
  const tahmini = takvim.filter((t) => t.tur !== 'resmi');

  function olayKarti(t, i, resmiMi) {
    const anahtar = olayAnahtari(t, i);
    const hatirlatiyor = hatirlatmalar.includes(anahtar);
    return (
      <li key={anahtar} className="rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-3.5">
        <div className="flex items-center gap-2">
          <span className="text-2xs font-bold text-[var(--p-ink-soft)]">{t.gun}</span>
          <span
            className={`rounded-full px-2 py-0.5 text-2xs font-bold ${
              resmiMi ? 'bg-amber-100 text-amber-700' : 'bg-amber-100 text-amber-800'
            }`}
          >
            {resmiMi ? 'Resmî' : 'Tahmini'}
          </span>
        </div>
        <div className="mt-1 text-sm font-semibold leading-snug">{t.olay}</div>
        {t.kaynak && <div className="mt-1 text-2xs text-[var(--p-ink-soft)]">Kaynak: {t.kaynak}</div>}
        <button
          type="button"
          onClick={() => hatirlatDegistir(anahtar)}
          className={`mt-2 rounded-lg border border-[var(--p-line)] px-2 py-1 text-2xs font-semibold transition hover:bg-slate-500/10 ${
            hatirlatiyor ? 'text-amber-700' : ''
          }`}
        >
          {hatirlatiyor ? 'Hatırlatmayı kaldır' : 'Hatırlat'}
        </button>
      </li>
    );
  }

  return (
    <AltSayfaKabugu
      baslik="Gündem Takvimi"
      aciklama="Resmî etkinlikler ile yapay zekâ tahminleri ayrı etiketlenir. Hatırlatmalar bu cihazda saklanır."
    >
      {baslik && <p className="mb-3 text-sm font-semibold text-[var(--p-ink-soft)]">{baslik}</p>}
      {yukleniyor && <p className="text-sm text-[var(--p-ink-soft)]">Yükleniyor…</p>}
      {!yukleniyor && takvim.length === 0 && (
        <p className="text-sm text-[var(--p-ink-soft)]">Bu hafta için takvim verisi bulunamadı.</p>
      )}

      {!yukleniyor && takvim.length > 0 && (
        <div className="space-y-6">
          {resmi.length > 0 && (
            <section>
              <h2 className="mb-2 text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
                Resmî etkinlikler
              </h2>
              <ul className="space-y-2">{resmi.map((t, i) => olayKarti(t, i, true))}</ul>
            </section>
          )}

          {tahmini.length > 0 && (
            <section>
              <h2 className="mb-2 text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
                Tahmini etkinlikler
              </h2>
              <ul className="space-y-2">{tahmini.map((t, i) => olayKarti(t, i + resmi.length, false))}</ul>
            </section>
          )}
        </div>
      )}
    </AltSayfaKabugu>
  );
}
