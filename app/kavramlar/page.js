'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import AltSayfaKabugu from '../../components/AltSayfaKabugu';
import { KAVRAM_SOZLUGU } from '../../lib/kavramSozlugu';

const terimler = Object.keys(KAVRAM_SOZLUGU);

export default function KavramlarSayfasi() {
  const [q, setQ] = useState('');
  const [secili, setSecili] = useState(null);
  const [haberler, setHaberler] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(false);
  const detayRef = useRef(null);

  useEffect(() => {
    if (secili && detayRef.current) {
      detayRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [secili]);

  // Haber içindeki kavram bağlantısı bu sayfayı ?kavram=... ile açar.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const gelen = new URLSearchParams(window.location.search).get('kavram');
    if (!gelen) return;
    const eslesen = terimler.find(
      (t) => t.toLocaleLowerCase('tr-TR') === gelen.trim().toLocaleLowerCase('tr-TR')
    );
    if (eslesen) {
      setQ(eslesen);
      setSecili(eslesen);
    }
  }, []);

  const filtreli = useMemo(() => {
    const aranan = q.trim().toLocaleLowerCase('tr-TR');
    if (!aranan) return terimler;
    return terimler.filter((t) => t.toLocaleLowerCase('tr-TR').includes(aranan));
  }, [q]);

  useEffect(() => {
    let aktif = true;
    async function yukle() {
      setYukleniyor(true);
      const { data } = await supabase
        .from('haberler')
        .select('id, kategori, baslik, net_bilgi, created_at, onem_puani')
        .gte('onem_puani', 7)
        .order('created_at', { ascending: false })
        .limit(300);
      if (!aktif) return;
      setHaberler(data || []);
      setYukleniyor(false);
    }
    yukle();
    return () => {
      aktif = false;
    };
  }, []);

  const ilgiliHaberler = useMemo(() => {
    if (!secili) return [];
    const aranan = secili.toLocaleLowerCase('tr-TR');
    return haberler
      .filter((h) => `${h.baslik || ''} ${h.net_bilgi || ''}`.toLocaleLowerCase('tr-TR').includes(aranan))
      .slice(0, 12);
  }, [secili, haberler]);

  return (
    <AltSayfaKabugu
      baslik="Kavram Sözlüğü"
      aciklama="Analiz kavramlarının açıklamaları ve ilgili haberler. Bir terim seçin; haber başlıkları açılır."
      genis
    >
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Kavram ara"
        className="mb-4 w-full rounded-xl border border-[var(--p-line)] bg-[var(--p-surface)] px-3 py-2 text-sm outline-none placeholder:text-[var(--p-ink-soft)]"
      />

      <div className="grid gap-4 md:grid-cols-3">
        <div className="order-2 max-h-[40vh] overflow-auto rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-2 md:order-1 md:col-span-1 md:max-h-[70vh]">
          <ul className="space-y-0.5">
            {filtreli.map((t) => (
              <li key={t}>
                <button
                  type="button"
                  onClick={() => setSecili(t)}
                  className={`w-full rounded-xl px-2.5 py-1.5 text-left text-sm font-medium transition ${
                    secili === t
                      ? 'bg-[var(--p-secili-bg)] text-[var(--p-secili-ink)]'
                      : 'hover:bg-slate-500/10'
                  }`}
                >
                  {t}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div ref={detayRef} className="order-1 rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-4 md:order-2 md:col-span-2 scroll-mt-20">
          {!secili && <p className="text-sm text-[var(--p-ink-soft)]">Soldan bir kavram seçin.</p>}
          {secili && (
            <>
              <h2 className="text-xl font-bold">{secili}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--p-ink-soft)]">{KAVRAM_SOZLUGU[secili]}</p>
              <h3 className="mt-5 text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
                İlgili haberler
              </h3>
              {yukleniyor && <p className="mt-2 text-sm text-[var(--p-ink-soft)]">Yükleniyor…</p>}
              {!yukleniyor && ilgiliHaberler.length === 0 && (
                <p className="mt-2 text-sm text-[var(--p-ink-soft)]">İlgili haber bulunamadı.</p>
              )}
              <ul className="mt-1">
                {ilgiliHaberler.map((h) => (
                  <li key={h.id} className="border-b border-[var(--p-line)] last:border-b-0">
                    <Link href={`/haber/${h.id}`} className="block py-2 transition hover:opacity-80">
                      <span className="block text-sm font-semibold leading-snug">{h.baslik}</span>
                      <span className="mt-0.5 block text-2xs text-[var(--p-ink-soft)]">{h.kategori || 'Arşiv'}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </AltSayfaKabugu>
  );
}
