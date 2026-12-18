'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import { ArrowLeft, ArrowUpRight, Users, Sparkles, RefreshCw, UserRound, Calendar, LayoutList, Heart, MessageCircle, GraduationCap, Bookmark } from 'lucide-react';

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

function haberHref(id) {
  return id ? `/haber/${encodeURIComponent(id)}?from=%2Ftakip-akis` : '/takip-akis';
}

export default function TakipAkisiSayfasi() {
  const [tema, setTema] = useState('light');
  const [durum, setDurum] = useState('yukleniyor');
  const [hata, setHata] = useState('');
  const [akis, setAkis] = useState([]);
  const [kisiler, setKisiler] = useState([]);
  const [oneriler, setOneriler] = useState([]);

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
      setOneriler(json.oneriler || []);
      setDurum('hazir');
    } catch (err) {
      setHata(err.message || 'Bir sorun oluştu.');
      setDurum('hata');
    }
  }

  useEffect(() => {
    try { setTema(localStorage.getItem('perspektif_tema') === 'dark' ? 'dark' : 'light'); } catch {}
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
        setOneriler(json.oneriler || []);
        setDurum('hazir');
      } catch (err) {
        if (!aktif) return;
        setHata(err.message || 'Bir sorun oluştu.');
        setDurum('hata');
      }
    })();
    return () => { aktif = false; };
  }, []);

  const akisaYerlestir = [];
  let oneriIndex = 0;
  if (akis.length === 0) {
    oneriler.forEach((haber) => akisaYerlestir.push({ tip: 'oneri', haber, key: `oneri-${haber.id}` }));
  } else {
    akis.forEach((oge, index) => {
      akisaYerlestir.push({ tip: 'aktivite', oge, key: oge.id });
      if ((index + 1) % 3 === 0 && oneriIndex < oneriler.length) {
        const haber = oneriler[oneriIndex++];
        akisaYerlestir.push({ tip: 'oneri', haber, key: `oneri-${haber.id}` });
      }
    });
    while (oneriIndex < oneriler.length) {
      const haber = oneriler[oneriIndex++];
      akisaYerlestir.push({ tip: 'oneri', haber, key: `oneri-${haber.id}` });
    }
  }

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

      <div className="mx-auto max-w-4xl px-3 pt-5 sm:px-5 sm:pt-7">
        <section className="relative mb-6 overflow-hidden rounded-[28px] border border-[var(--p-line)] bg-[var(--p-surface)] p-5 shadow-sm backdrop-blur-xl sm:p-7">
          <div className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full bg-amber-400/12 blur-3xl" /><div className="pointer-events-none absolute -bottom-20 left-1/3 h-40 w-40 rounded-full bg-sky-400/[.06] blur-3xl" />
          <div className="relative flex items-start gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-amber-400/20 bg-amber-400/10 text-amber-500">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-[.18em] text-amber-500">Senin gündemin</p>
              <h2 className="mt-1 text-xl font-semibold tracking-tight sm:text-[26px]">Takip ettiklerin ve keşfetmen gerekenler.</h2>
              <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[var(--p-ink-soft)]">Uzman şerhleri, takip ettiğin kişilerin beğenileri ve yorumları; aralara da ilgi alanlarına göre seçilmiş haberler.</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[var(--p-ink-soft)]">
                <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" />{kisiler.length} kişi</span>
                <span className="opacity-40">·</span>
                <span>{akis.length} etkileşim</span>
                <span className="opacity-40">·</span>
                <span>{oneriler.length} keşif</span>
              </div>
            </div>
          </div>
        </section>

        {durum === 'yukleniyor' && (
          <div className="mt-5 space-y-3">
            {[0, 1, 2].map((n) => <div key={n} className="h-36 animate-pulse rounded-[24px] border border-[var(--p-line)] bg-[var(--p-surface)]/70" />)}
          </div>
        )}
        {durum === 'giris' && (
          <section className="rounded-[24px] border border-[var(--p-line)] bg-[var(--p-surface)] p-8 text-center">
            <UserRound className="mx-auto h-8 w-8 text-amber-500" />
            <h3 className="mt-3 font-semibold">Kişisel akışın seni bekliyor</h3>
            <p className="mt-1 text-sm text-[var(--p-ink-soft)]">Takip ettiklerinin etkileşimlerini ve sana özel haberleri görmek için giriş yapmalısın.</p>
            <Link href="/" className="mt-4 inline-flex rounded-full bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950">Ana sayfaya dön</Link>
          </section>
        )}
        {durum === 'hata' && <p role="alert" className="rounded-2xl border border-rose-400/30 bg-rose-400/10 p-4 text-sm text-rose-500">{hata}</p>}

        {durum === 'hazir' && kisiler.length === 0 && akis.length === 0 && oneriler.length === 0 && (
          <section className="rounded-[24px] border border-[var(--p-line)] bg-[var(--p-surface)] p-8 text-center">
            <Users className="mx-auto h-8 w-8 text-amber-500" />
            <h3 className="mt-3 font-semibold">Akışını birlikte oluşturalım</h3>
            <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-[var(--p-ink-soft)]">Henüz takip ettiğin kimse yok ve önerilecek haber bulunamadı. Kişiler bölümünden uzmanları ve yazarları takip ederek kendi gündemini oluşturabilirsin.</p>
            <Link href="/" className="mt-4 inline-flex items-center gap-2 rounded-full border border-[var(--p-line)] px-4 py-2 text-xs font-semibold transition hover:border-amber-400">Kişileri keşfet <ArrowUpRight className="h-3.5 w-3.5" /></Link>
          </section>
        )}

        {durum === 'hazir' && kisiler.length === 0 && oneriler.length > 0 && (
          <p className="mb-4 rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] px-4 py-3 text-xs text-[var(--p-ink-soft)]">Henüz takip ettiğin kimse yok. Aşağıdaki haberlerle gündemi keşfetmeye başlayabilirsin.</p>
        )}

        {durum === 'hazir' && akisaYerlestir.length > 0 && (
          <section className="p-personal-feed relative space-y-4 sm:pl-5">
            {akisaYerlestir.map((item) => item.tip === 'oneri' ? (
              <article key={item.key} className="overflow-hidden rounded-[24px] border border-amber-400/25 bg-[var(--p-surface)] shadow-sm transition hover:border-amber-400/50">
                <div className="flex items-center gap-2 px-4 pt-4">
                  <span className="grid h-7 w-7 place-items-center rounded-xl bg-amber-400/12 text-amber-500"><Sparkles className="h-3.5 w-3.5" /></span>
                  <span className="text-[10px] font-bold uppercase tracking-[.16em] text-amber-500">{item.haber.kisiselOneri ? 'Sizin için öneriliyor' : 'Gündemden seçtik'}</span>
                  <span className="ml-auto text-[10px] text-[var(--p-ink-soft)]">Keşfet</span>
                </div>
                <Link href={haberHref(item.haber.id)} className="group block px-4 pb-4 pt-2.5">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[10px] text-[var(--p-ink-soft)]">
                    <span>{item.haber.kategori || 'Gündem'}</span>
                    {item.haber.onem_puani >= 8 && <span className="rounded-full bg-amber-400 px-2 py-0.5 font-bold text-slate-950">Kritik</span>}
                  </div>
                  <h3 className="text-[15px] font-semibold leading-snug tracking-tight transition group-hover:text-amber-500 sm:text-base">{item.haber.baslik}</h3>
                  {item.haber.net_bilgi && <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[var(--p-ink-soft)]">{item.haber.net_bilgi}</p>}
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <p className="text-[10px] text-[var(--p-ink-soft)]">{(item.haber.nedenler || []).join(' · ')}</p>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-amber-500" />
                  </div>
                </Link>
              </article>
            ) : (
              <article key={item.key} className={`rounded-[24px] border bg-[var(--p-surface)] p-4 shadow-sm transition sm:p-5 ${item.oge.uzman ? 'border-amber-400/35 shadow-amber-500/5' : 'border-[var(--p-line)] hover:border-amber-400/30'}`}>
                <div className="flex items-center gap-2.5">
                  {item.oge.profil?.avatar_url ? (
                    <img src={item.oge.profil.avatar_url} alt="" className="h-9 w-9 rounded-full object-cover" />
                  ) : (
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-amber-400/12 text-xs font-bold text-amber-600">{(item.oge.profil?.ad_soyad || 'P').slice(0, 1).toLocaleUpperCase('tr-TR')}</span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{item.oge.user_id ? <Link href={`/?profil=${encodeURIComponent(item.oge.user_id)}`} className="rounded-sm transition hover:text-amber-500 hover:underline">{item.oge.profil?.ad_soyad || 'Takip ettiğin kişi'}</Link> : (item.oge.profil?.ad_soyad || 'Takip ettiğin kişi')} <span className="font-normal text-[var(--p-ink-soft)]">{item.oge.tip === 'serh' ? 'bir şerh yayınladı' : item.oge.tip === 'begeni' ? 'bu haberi beğendi' : 'haber üzerine yorum yaptı'}</span></p>
                    <p className="mt-0.5 text-[10px] text-[var(--p-ink-soft)]">{zaman(item.oge.created_at)}{item.oge.profil?.unvan ? ` · ${item.oge.profil.unvan}` : ''}</p>
                  </div>
                  {item.oge.uzman ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-400/12 px-2 py-1 text-[9px] font-bold text-amber-600"><GraduationCap className="h-3 w-3" />Uzman</span>
                  ) : item.oge.tip === 'begeni' ? (
                    <Heart className="h-4 w-4 shrink-0 text-rose-400" />
                  ) : item.oge.tip === 'yorum' ? (
                    <MessageCircle className="h-4 w-4 shrink-0 text-[var(--p-ink-soft)]" />
                  ) : <Bookmark className="h-4 w-4 shrink-0 text-amber-500" />}
                </div>
                <Link href={haberHref(item.oge.haberler?.id)} className="group mt-3 block rounded-2xl bg-[var(--p-surface-2)] px-3.5 py-3 transition hover:bg-amber-400/5">
                  <div className="mb-1 flex items-center gap-2 text-[10px] text-[var(--p-ink-soft)]">
                    <span>{item.oge.haberler?.kategori || 'Haber'}</span>
                    <span>·</span><span>{zaman(item.oge.haberler?.created_at)}</span>
                  </div>
                  <p className="text-sm font-semibold leading-snug transition group-hover:text-amber-500">{item.oge.haberler?.baslik || 'Haber başlığı'}</p>
                  {item.oge.haberler?.net_bilgi && <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--p-ink-soft)]">{item.oge.haberler.net_bilgi}</p>}
                  <div className="mt-2 flex justify-end"><ArrowUpRight className="h-4 w-4 text-amber-500" /></div>
                </Link>
                {item.oge.tip === 'yorum' && item.oge.yorum && <p className="mt-3 whitespace-pre-wrap text-xs leading-relaxed">{item.oge.yorum}</p>}
                {item.oge.tip === 'serh' && item.oge.kisisel_not && <p className="mt-3 whitespace-pre-wrap text-xs leading-relaxed">{item.oge.kisisel_not}</p>}
                {item.oge.tip === 'serh' && item.oge.alinti_metni && <blockquote className="mt-2 border-l-2 border-amber-400 pl-3 text-xs italic leading-relaxed text-[var(--p-ink-soft)]">“{item.oge.alinti_metni}”</blockquote>}
              </article>
            ))}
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
