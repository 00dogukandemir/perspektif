'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';
import AltSayfaKabugu from '../../components/AltSayfaKabugu';

const KART = 'rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-4';
const BASLIK = 'text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]';

// Makale (haber) karşılaştırması: iki yazı burada elle seçilir.
// Haber sayfasından gelen ?a= ve ?b= değerleri hazır seçili açılır.
export default function HaberSecimSayfasi() {
  const router = useRouter();
  const [haberler, setHaberler] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [q, setQ] = useState('');
  const [a, setA] = useState(null);
  const [b, setB] = useState(null);
  const [slot, setSlot] = useState('a');

  useEffect(() => {
    let aktif = true;
    async function yukle() {
      setYukleniyor(true);
      const { data } = await supabase
        .from('haberler')
        .select('id, baslik, kategori, created_at, onem_puani')
        .gte('onem_puani', 7)
        .order('created_at', { ascending: false })
        .limit(200);
      if (!aktif) return;
      const liste = data || [];
      setHaberler(liste);

      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const aId = params.get('a');
        const bId = params.get('b');
        if (aId) setA(liste.find((h) => h.id === aId) || null);
        if (bId) setB(liste.find((h) => h.id === bId) || null);
        if (!bId) setSlot(bId ? 'a' : 'b');
      }
      setYukleniyor(false);
    }
    yukle();
    return () => {
      aktif = false;
    };
  }, []);

  const filtreli = useMemo(() => {
    const aranan = q.trim().toLocaleLowerCase('tr-TR');
    const temel = aranan
      ? haberler.filter((h) => `${h.baslik || ''} ${h.kategori || ''}`.toLocaleLowerCase('tr-TR').includes(aranan))
      : haberler;
    return temel.slice(0, 60);
  }, [q, haberler]);

  function sec(haber) {
    if (slot === 'a') {
      setA(haber);
      setSlot('b');
    } else {
      setB(haber);
    }
  }

  const hazir = a && b && a.id !== b.id;

  return (
    <AltSayfaKabugu
      baslik="Makale Karşılaştırması"
      aciklama="İki haberi kendiniz seçin. Soldaki slota dokunup listeden makale seçin, sonra ikinci makaleyi seçin."
      genis
    >
      <div className="mb-4 grid gap-3 md:grid-cols-2">
        {[
          { anahtar: 'a', haber: a, etiket: 'Makale A' },
          { anahtar: 'b', haber: b, etiket: 'Makale B' },
        ].map((kutu) => (
          <button
            key={kutu.anahtar}
            type="button"
            onClick={() => setSlot(kutu.anahtar)}
            className={`${KART} text-left transition ${
              slot === kutu.anahtar ? 'border-amber-400/70 bg-amber-400/10' : 'hover:bg-slate-500/10'
            }`}
          >
            <span className={BASLIK}>{kutu.etiket}</span>
            <span className="mt-1.5 block text-sm font-semibold leading-snug">
              {kutu.haber ? kutu.haber.baslik : 'Seçilmedi — listeden seçin'}
            </span>
            {kutu.haber && (
              <span className="mt-1 block text-2xs text-[var(--p-ink-soft)]">
                {kutu.haber.kategori || 'Arşiv'} · {kutu.haber.id.slice(0, 8)}
              </span>
            )}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => router.push(`/karsilastir-haber/${a.id}/${b.id}`)}
        disabled={!hazir}
        className="mb-5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-700 disabled:opacity-50"
      >
        {hazir ? 'Seçilen iki makaleyi karşılaştır' : 'İki farklı makale seçin'}
      </button>

      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Arşivde makale ara"
        className="mb-3 w-full rounded-xl border border-[var(--p-line)] bg-[var(--p-surface)] px-3 py-2 text-sm outline-none placeholder:text-[var(--p-ink-soft)]"
      />

      {yukleniyor && <p className="text-sm text-[var(--p-ink-soft)]">Yükleniyor…</p>}
      {!yukleniyor && filtreli.length === 0 && (
        <p className="text-sm text-[var(--p-ink-soft)]">Eşleşen makale bulunamadı.</p>
      )}

      <ul className="divide-y divide-[var(--p-line)] rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)]">
        {filtreli.map((h) => {
          const secili = a?.id === h.id || b?.id === h.id;
          return (
            <li key={h.id}>
              <button
                type="button"
                onClick={() => sec(h)}
                className={`flex w-full items-start justify-between gap-3 px-3.5 py-2.5 text-left transition hover:bg-slate-500/10 ${
                  secili ? 'bg-amber-400/10' : ''
                }`}
              >
                <span className="min-w-0">
                  <span className="block text-sm font-semibold leading-snug">{h.baslik}</span>
                  <span className="mt-0.5 block text-2xs text-[var(--p-ink-soft)]">
                    {h.kategori || 'Arşiv'}
                    {h.created_at ? ` · ${new Date(h.created_at).toLocaleDateString('tr-TR')}` : ''}
                  </span>
                </span>
                <span className="shrink-0 text-2xs font-bold text-[var(--p-ink-soft)]">
                  {a?.id === h.id ? 'A' : b?.id === h.id ? 'B' : 'Seç'}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </AltSayfaKabugu>
  );
}
