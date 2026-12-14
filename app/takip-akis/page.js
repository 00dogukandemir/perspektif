'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import { ArrowLeft, ArrowUpRight, Users, Sparkles, RefreshCw, UserRound, Calendar, LayoutList } from 'lucide-react';

function zaman(deger) {
  if (!deger) return '';
  const tarih = new Date(deger);
  if (Number.isNaN(tarih.getTime())) return '';
  const dakika = Math.max(0, Math.floor((Date.now() - tarih.getTime()) / 60000));
  if (dakika < 1) return 'Şimdi';
  if (dakika < 60) return `${dakika} dk önce`;
  if (dakika < 1440) return `${Math.floor(dakika / 60)} sa önce`;
  return tarih.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

export default function TakipAkisiSayfasi() {
  const [tema, setTema] = useState('dark');
  const [durum, setDurum] = useState('yukleniyor');
  const [hata, setHata] = useState('');
  const [akis, setAkis] = useState([]);
  const [kisiler, setKisiler] = useState([]);

  async function yukle() {
    setDurum('yukleniyor');
    setHata('');
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) {
      setDurum('giris');
      return;
    }
    try {
      const res = await fetch('/api/takip/akis', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Kişisel akış yüklenemedi.');
      setKisiler(json.kisiler || []);
      setAkis(json.akis || []);
      setDurum('hazir');
    } catch (err) {
      setHata(err.message || 'Bir sorun oluştu.');
      setDurum('hata');
    }
  }

  useEffect(() => {
    try { setTema(localStorage.getItem('perspektif_tema') || 'dark'); } catch {}
  }, []);

  useEffect(() => {
    let aktif = true;
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!aktif) return;
      const token = session?.access_token;
      if (!token) { setDurum('giris'); return; }
      try {
        const res = await fetch('/api/takip/akis', {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || 'Kişisel akış yüklenemedi.');
        if (!aktif) return;
        setKisiler(json.kisiler || []);
        setAkis(json.akis || []);
        setDurum('hazir');
      } catch (err) {
        if (!aktif) return;
        setHata(err.message || 'Bir sorun oluştu.');
        setDurum('hata');
      }
    })();
    return () => { aktif = false; };
  }, []);

  return (
    <main data-tema={tema === 'light' ? 'aydinlik' : 'karanlik'} className="min-h-screen bg-[var(--p-bg)] text-[var(--p-ink)] pb-24">
      <header className="sticky top-0 z-20 border-b border-[var(--p-line)] bg-[var(--p-header)]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center gap-3 px-3 py-2.5">
          <Link href="/" aria-label="Ana akışa dön" className="grid h-9 w-9 place-items-center rounded-full border border-[var(--p-line)] text-[var(--p-ink-soft)] transition hover:text-[var(--p-ink)]">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-amber-500">PERSPEKTİF365</p>
            <h1 className="text-base font-bold tracking-tight">Kişisel Akış</h1>
          </div>
          <button type="button" onClick={yukle} aria-label="Akışı yenile" className="grid h-9 w-9 place-items-center rounded-full border border-[var(--p-line)] text-[var(--p-ink-soft)] transition hover:text-amber-500">
            <RefreshCw className={`h-4 w-4 ${durum === 'yukleniyor' ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-4 pt-7">
        <section className="relative overflow-hidden rounded-[28px] border border-[var(--p-line)] bg-[var(--p-surface)] p-5 sm:p-7">
          <div className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-amber-400/10 blur-3xl" />
          <div className="relative flex items-start gap-4">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-amber-400/12 text-amber-500">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-[.18em] text-amber-500">Takip ettiklerin</p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl">Uzmanların yeni notları, tek akışta.</h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--p-ink-soft)]">Takip ettiğin kişilerin yayınladığı uzman şerhlerini ve bağlı oldukları haberleri burada görebilirsin.</p>
              <div className="mt-4 flex items-center gap-2 text-xs text-[var(--p-ink-soft)]">
                <Users className="h-3.5 w-3.5" />
                <span>{kisiler.length} kişiyi takip ediyorsun</span>
                <span className="opacity-40">·</span>
                <span>{akis.length} yayınlanmış şerh</span>
              </div>
            </div>
          </div>
        </section>

        {durum === 'yukleniyor' && (
          <div className="mt-6 space-y-3">
            {[0, 1, 2].map((n) => <div key={n} className="h-32 animate-pulse rounded-3xl border border-[var(--p-line)] bg-[var(--p-surface)]/70" />)}
          </div>
        )}
        {durum === 'giris' && (
          <section className="mt-6 rounded-3xl border border-[var(--p-line)] bg-[var(--p-surface)] p-8 text-center">
            <UserRound className="mx-auto h-8 w-8 text-amber-500" />
            <h3 className="mt-3 font-semibold">Kişisel akışın seni bekliyor</h3>
            <p className="mt-1 text-sm text-[var(--p-ink-soft)]">Takip ettiğin uzmanların paylaşımlarını görmek için giriş yapmalısın.</p>
            <Link href="/" className="mt-4 inline-flex rounded-full bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950">Ana sayfaya dön</Link>
          </section>
        )}
        {durum === 'hata' && <p role="alert" className="mt-6 rounded-2xl border border-rose-400/30 bg-rose-400/10 p-4 text-sm text-rose-500">{hata}</p>}
        {durum === 'hazir' && kisiler.length === 0 && (
          <section className="mt-6 rounded-3xl border border-[var(--p-line)] bg-[var(--p-surface)] p-8 text-center">
            <Users className="mx-auto h-8 w-8 text-amber-500" />
            <h3 className="mt-3 font-semibold">Akışını birlikte oluşturalım</h3>
            <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-[var(--p-ink-soft)]">Henüz takip ettiğin kimse yok. Kişiler bölümünden uzmanları ve yazarları takip ederek burada kendi gündemini oluşturabilirsin.</p>
            <Link href="/" className="mt-4 inline-flex items-center gap-2 rounded-full border border-[var(--p-line)] px-4 py-2 text-xs font-semibold transition hover:border-amber-400">Kişileri keşfet <ArrowUpRight className="h-3.5 w-3.5" /></Link>
          </section>
        )}
        {durum === 'hazir' && kisiler.length > 0 && akis.length === 0 && (
          <p className="mt-6 rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-5 text-sm text-[var(--p-ink-soft)]">Takip ettiğin kişiler henüz yeni bir uzman şerhi yayınlamadı. Yeni paylaşımlar burada otomatik görünecek.</p>
        )}
        {durum === 'hazir' && akis.length > 0 && (
          <section className="mt-7">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-[.16em] text-[var(--p-ink-soft)]">Son yayınlananlar</h3>
              <span className="text-[11px] text-[var(--p-ink-soft)]">En yeni önce</span>
            </div>
            <div className="space-y-3">
              {akis.map((oge) => (
                <article key={oge.id} className="rounded-[24px] border border-[var(--p-line)] bg-[var(--p-surface)] p-4 transition hover:border-amber-400/40 sm:p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{oge.yazar_adi || 'Uzman'}{oge.yazar_unvan ? <span className="font-normal text-[var(--p-ink-soft)]"> · {oge.yazar_unvan}</span> : null}</p>
                      <p className="mt-0.5 text-[11px] text-[var(--p-ink-soft)]">{zaman(oge.updated_at)}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-amber-400/10 px-2.5 py-1 text-[10px] font-bold text-amber-500">Uzman şerhi</span>
                  </div>
                  {oge.haberler?.baslik && (
                    <Link href={oge.haberler?.id ? `/?haber=${encodeURIComponent(oge.haberler.id)}` : '/'} className="mt-3 flex items-start justify-between gap-3 rounded-2xl bg-[var(--p-surface-2)] px-3.5 py-3 text-sm font-semibold leading-snug transition hover:text-amber-500">
                      <span>{oge.haberler.baslik}</span><ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 opacity-50" />
                    </Link>
                  )}
                  {oge.alinti_metni && <blockquote className="mt-3 border-l-2 border-amber-400 pl-3 text-sm italic leading-relaxed text-[var(--p-ink-soft)]">“{oge.alinti_metni}”</blockquote>}
                  {oge.kisisel_not && <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{oge.kisisel_not}</p>}
                </article>
              ))}
            </div>
          </section>
        )}
      </div>

      <nav aria-label="Ana gezinme" className="fixed inset-x-0 bottom-0 z-30 flex h-14 items-center justify-around border-t border-[var(--p-glass-edge)] bg-[var(--p-glass-fill)] px-2 backdrop-blur-xl lg:hidden">
        <Link href="/" className="flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-semibold text-[var(--p-ink-soft)]"><LayoutList className="h-4 w-4" />Akış</Link>
        <span className="flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-bold text-amber-500"><Users className="h-4 w-4" />Kişisel</span>
        <Link href="/?sekme=haftalik" className="flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-semibold text-[var(--p-ink-soft)]"><Calendar className="h-4 w-4" />Haftalık</Link>
        <Link href="/?sekme=kisiler" className="flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-semibold text-[var(--p-ink-soft)]"><Users className="h-4 w-4" />Kişiler</Link>
        <Link href="/?sekme=analiz-araclari" className="flex flex-col items-center gap-0.5 px-2 py-1 text-[10px] font-semibold text-[var(--p-ink-soft)]"><Sparkles className="h-4 w-4" />Analiz</Link>
      </nav>
    </main>
  );
}
