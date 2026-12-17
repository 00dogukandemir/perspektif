'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import AltSayfaKabugu from '../../components/AltSayfaKabugu';

const BOLUMLER = [
  ['sorun_tanimi', 'Sorunun tanımı'],
  ['hukuki_dayanak', 'Hukuki dayanak'],
  ['karar_vericiler', 'Karar vericiler'],
  ['alternatifler', 'Alternatif politika seçenekleri'],
  ['uygulama_mekanizmasi', 'Uygulama mekanizması'],
  ['beklenen_sonuclar', 'Beklenen sonuçlar'],
  ['gerceklesen_sonuclar', 'Gerçekleşen sonuçlar'],
  ['belirsizlikler', 'Belirsizlikler'],
  ['kaynaklar', 'Kaynaklar'],
];

const KART = 'rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-4';
const BASLIK = 'text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]';

function degerYaz(deger) {
  if (Array.isArray(deger)) {
    if (deger.length === 0) return null;
    return (
      <ul className="ml-4 list-disc text-sm leading-relaxed">
        {deger.map((x, i) => <li key={i}>{String(x)}</li>)}
      </ul>
    );
  }
  if (!deger) return <p className="text-sm text-[var(--p-ink-soft)]">Belirtilmemiş.</p>;
  return <p className="text-sm leading-relaxed">{String(deger)}</p>;
}

export default function PolitikaAnaliziSayfasi() {
  const [haberler, setHaberler] = useState([]);
  const [secilen, setSecilen] = useState(null);
  const [analiz, setAnaliz] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [analizYukleniyor, setAnalizYukleniyor] = useState(false);
  const [hata, setHata] = useState('');
  const [girisGerekli, setGirisGerekli] = useState(false);
  const analizRef = useRef(null);

  useEffect(() => {
    if (analiz && analizRef.current) {
      analizRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [analiz]);

  // Haber sayfasındaki bağlantı bu sayfayı ?haber=<id> ile açar.
  // Gelen haber listede yoksa tek başına okunur ve seçili gelir.
  useEffect(() => {
    let aktif = true;
    async function yukle() {
      setYukleniyor(true);
      const gelenId = typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('haber')
        : '';

      const [{ data: sonHaberler }, gelen] = await Promise.all([
        supabase
          .from('haberler')
          .select('id, kategori, baslik, net_bilgi, kilit_aktorler, onem_puani, created_at')
          .gte('onem_puani', 7)
          .in('kategori', ['Siyaset', 'Diplomasi'])
          .order('created_at', { ascending: false })
          .limit(60),
        gelenId
          ? supabase
              .from('haberler')
              .select('id, kategori, baslik, net_bilgi, kilit_aktorler, onem_puani, created_at')
              .eq('id', gelenId)
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ]);

      if (!aktif) return;
      const liste = sonHaberler || [];
      const gelenHaber = gelen?.data || null;
      if (gelenHaber && !liste.some((h) => h.id === gelenHaber.id)) {
        liste.unshift(gelenHaber);
      }
      setHaberler(liste);
      if (gelenHaber) setSecilen(gelenHaber);
      setYukleniyor(false);
    }
    yukle();
    return () => {
      aktif = false;
    };
  }, []);

  async function analizEt() {
    if (!secilen) return;
    setAnalizYukleniyor(true);
    setHata('');
    setGirisGerekli(false);
    setAnaliz(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const yetki = session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {};
      const res = await fetch('/api/politika-analizi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...yetki },
        body: JSON.stringify({ haberId: secilen.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          setGirisGerekli(true);
          throw new Error('Politika analizi için giriş yapmalısınız.');
        }
        throw new Error(data.error || 'Analiz yapılamadı.');
      }
      setAnaliz(data.analiz);
    } catch (err) {
      setHata(
        err.message === 'Failed to fetch'
          ? 'Sunucuya ulaşılamadı. Bağlantınızı kontrol edip yeniden deneyin.'
          : err.message
      );
    }
    setAnalizYukleniyor(false);
  }

  return (
    <AltSayfaKabugu
      baslik="Politika ve Karar Analizi"
      aciklama="Bir karar haberi seçin; sorun tanımı, hukuki dayanak, alternatifler, uygulama ve sonuçlar birlikte analiz edilir."
      genis
    >
      {yukleniyor && <p className="text-sm text-[var(--p-ink-soft)]">Yükleniyor…</p>}

      {!yukleniyor && (
        <div className="grid gap-5 md:grid-cols-2">
          <section>
            <h2 className={BASLIK}>Analiz edilecek karar</h2>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={analizEt}
                disabled={!secilen || analizYukleniyor}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-700 disabled:opacity-50"
              >
                {analizYukleniyor ? 'Analiz ediliyor…' : 'Karar analizini üret'}
              </button>
              {secilen && (
                <Link
                  href={`/haber/${secilen.id}`}
                  className="text-2xs font-semibold underline underline-offset-4"
                >
                  Seçili haberi aç
                </Link>
              )}
            </div>
            {haberler.length === 0 && (
              <p className="mt-2 text-sm text-[var(--p-ink-soft)]">Haber bulunamadı.</p>
            )}
            <ul className="mt-2 max-h-[40vh] space-y-2 overflow-y-auto pr-1 md:max-h-[600px]">
              {haberler.map((h) => (
                <li key={h.id}>
                  <button
                    type="button"
                    onClick={() => { setSecilen(h); setAnaliz(null); setHata(''); setGirisGerekli(false); }}
                    className={`w-full rounded-xl border p-2.5 text-left transition ${
                      secilen?.id === h.id
                        ? 'border-amber-400/70 bg-amber-400/10'
                        : 'border-[var(--p-line)] bg-[var(--p-surface)] hover:bg-slate-500/10'
                    }`}
                  >
                    <span className="block text-sm font-semibold leading-snug">{h.baslik}</span>
                    <span className="mt-0.5 block text-2xs text-[var(--p-ink-soft)]">
                      {h.kategori}
                      {h.created_at ? ` · ${new Date(h.created_at).toLocaleDateString('tr-TR')}` : ''}
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            {hata && (
              <p className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs">
                {hata}
                {girisGerekli && (
                  <>
                    {' '}
                    <Link href="/" className="font-bold underline underline-offset-4">
                      Giriş yapmak için bültene dön
                    </Link>
                  </>
                )}
              </p>
            )}
          </section>

          <section ref={analizRef} className={`${KART} scroll-mt-20`}>
            <h2 className={BASLIK}>Karar analizi</h2>
            {!analiz && !analizYukleniyor && (
              <p className="mt-2 text-sm text-[var(--p-ink-soft)]">
                Bir haber seçin ve analizi çalıştırın. Aynı haber ikinci kez istendiğinde sonuç önbellekten gelir.
              </p>
            )}
            {analizYukleniyor && <p className="mt-2 text-sm text-[var(--p-ink-soft)]">Analiz ediliyor…</p>}
            {analiz && (
              <div className="mt-3 space-y-4">
                {secilen && (
                  <p className="text-2xs text-[var(--p-ink-soft)]">Analiz edilen: {secilen.baslik}</p>
                )}
                {BOLUMLER.map(([anahtar, etiket]) => (
                  <div key={anahtar}>
                    <h3 className="mb-1 text-xs font-bold">{etiket}</h3>
                    {degerYaz(analiz[anahtar])}
                  </div>
                ))}
                <div>
                  <h3 className="mb-1 text-xs font-bold">Güven</h3>
                  <p className="text-sm">
                    {analiz.guven || 'belirtilmemiş'} — {analiz.gerekce || ''}
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </AltSayfaKabugu>
  );
}
