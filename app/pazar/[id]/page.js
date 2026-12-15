import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

const SERIF = { fontFamily: 'Georgia, "Times New Roman", Times, serif' };

function istemci() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const key = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  if (!/^https?:\/\//i.test(url) || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function dosyaGetir(id) {
  const sb = istemci();
  if (!sb) return null;
  const { data } = await sb.from('haftalik_analiz').select('*').eq('id', id).maybeSingle();
  return data || null;
}

function tarihYaz(deger) {
  if (!deger) return '';
  const d = new Date(deger);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Istanbul',
  });
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const dosya = await dosyaGetir(id);
  if (!dosya) return { title: 'Pazar Dosyası bulunamadı — PERSPEKTİF' };
  return {
    title: `${dosya.hafta_basligi} — PERSPEKTİF Pazar Dosyası`,
    description: dosya.ozet || undefined,
    alternates: { canonical: `/pazar/${dosya.id}` },
    openGraph: {
      title: dosya.hafta_basligi,
      description: dosya.ozet || undefined,
      type: 'article',
    },
  };
}

function riskRengi(risk) {
  const metin = String(risk || '').toLocaleLowerCase('tr-TR');
  if (metin.startsWith('yüksek') || metin.startsWith('yuksek')) return 'bg-rose-50 text-rose-800';
  if (metin.startsWith('orta')) return 'bg-amber-50 text-amber-900';
  return 'bg-emerald-50 text-emerald-900';
}

export default async function PazarDosyasıSayfasi({ params }) {
  const { id } = await params;
  const dosya = await dosyaGetir(id);
  if (!dosya) notFound();

  const nabiz = dosya.nabiz || {};
  const temalar = Array.isArray(dosya.temalar) ? dosya.temalar : [];
  const aktorler = Array.isArray(dosya.aktorler) ? dosya.aktorler : [];
  const senaryolar = Array.isArray(dosya.senaryolar) ? dosya.senaryolar : [];
  const takvim = Array.isArray(dosya.takvim) ? dosya.takvim : [];
  const oneCikanAktor = nabiz.one_cikan_aktorler?.[0];
  const oneCikanAktorAdi = typeof oneCikanAktor === 'string' ? oneCikanAktor : oneCikanAktor?.isim || oneCikanAktor?.ad || '—';

  return (
    <div className="min-h-screen bg-[var(--p-bg)] text-[var(--p-ink)] font-sans antialiased">
      <header className="sticky top-0 z-30 border-b border-[var(--p-line)] bg-[var(--p-header)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-12 max-w-3xl items-center justify-between gap-3 px-3 sm:px-4">
          <Link href="/" style={SERIF} className="text-[15px] font-bold tracking-tight sm:text-base">
            PERSPEKTİF<span className="text-amber-500">365</span>
          </Link>
          <Link
            href="/?sekme=haftalik"
            className="rounded-xl border border-[var(--p-line)] px-3 py-1.5 text-xs font-bold text-[var(--p-ink)] transition hover:bg-slate-500/10"
          >
            Bültene Dön
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--p-ink-soft)]">
          <span className="rounded-md border border-[var(--p-line)] bg-[var(--p-surface)] px-2 py-0.5">
            Pazar Dosyası
          </span>
          {tarihYaz(dosya.created_at) && <span>{tarihYaz(dosya.created_at)}</span>}
        </div>

        <h1 style={SERIF} className="mb-4 text-2xl font-bold leading-snug sm:text-3xl">
          {dosya.hafta_basligi}
        </h1>

        {dosya.ozet && (
          <p
            style={SERIF}
            className="mb-6 border-l-2 border-[var(--p-line)] pl-4 text-[15px] italic leading-relaxed"
          >
            {dosya.ozet}
          </p>
        )}

        {typeof nabiz.toplam === 'number' && (
          <div className="mb-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[var(--p-line)] bg-[var(--p-line)] sm:grid-cols-4">
            {[
              { ad: 'GELİŞME', deger: nabiz.toplam },
              { ad: 'KRİTİK EŞİK', deger: nabiz.kritik ?? '—' },
              {
                ad: 'ÖNCEKİ HAFTAYA GÖRE',
                deger:
                  typeof nabiz.degisim === 'number'
                    ? `${nabiz.degisim > 0 ? '+' : ''}${nabiz.degisim}%`
                    : '—',
              },
              { ad: 'ÖNE ÇIKAN AKTÖR', deger: oneCikanAktorAdi },
            ].map((kutu) => (
              <div key={kutu.ad} className="bg-[var(--p-surface)] px-4 py-3">
                <span className="block text-2xs font-bold uppercase tracking-wider text-slate-400">
                  {kutu.ad}
                </span>
                <span style={SERIF} className="mt-0.5 block truncate text-base font-bold">
                  {kutu.deger}
                </span>
              </div>
            ))}
          </div>
        )}

        {temalar.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
              Haftanın Ana Eksenleri
            </h2>
            {temalar.map((t, i) => (
              <article key={i} className="rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-4">
                <div className="mb-1.5 flex items-start justify-between gap-2">
                  <h3 style={SERIF} className="text-base font-bold">
                    {t.baslik}
                  </h3>
                  {t.risk && (
                    <span className={`shrink-0 rounded-md px-2 py-0.5 text-2xs font-bold ${riskRengi(t.risk)}`}>
                      {t.risk} risk
                    </span>
                  )}
                </div>
                <p className="text-sm2 leading-relaxed text-[var(--p-ink-soft)]">{t.detay}</p>
              </article>
            ))}
          </section>
        )}

        {aktorler.length > 0 && (
          <section className="mt-8 rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-4">
            <h2 className="mb-2 text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
              Aktör Hamleleri
            </h2>
            <div className="divide-y divide-[var(--p-line)]">
              {aktorler.map((a, i) => (
                <div key={i} className="flex items-start gap-3 py-2 first:pt-0 last:pb-0">
                  <span className="w-32 shrink-0 truncate text-xs font-bold">{a.isim}</span>
                  <p className="min-w-0 flex-1 text-xs leading-relaxed text-[var(--p-ink-soft)]">{a.hamle}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {senaryolar.length > 0 && (
          <section className="mt-8 space-y-3">
            <h2 className="text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
              Gelecek 30 Gün — Senaryolar
            </h2>
            {senaryolar.map((s, i) => {
              const olasilik = Math.max(0, Math.min(100, Number(s.olasilik) || 0));
              return (
                <div key={i} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold">
                    <span className="min-w-0 truncate">{s.baslik}</span>
                    <span className="shrink-0 text-2xs text-[var(--p-ink-soft)]">%{olasilik}</span>
                  </div>
                  <span className="block h-1.5 overflow-hidden rounded-full bg-[var(--p-line)]">
                    <span className="block h-full rounded-full bg-blue-700" style={{ width: `${olasilik}%` }} />
                  </span>
                  <p className="text-xs leading-relaxed text-[var(--p-ink-soft)]">{s.sonuc}</p>
                </div>
              );
            })}
          </section>
        )}

        {takvim.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-2 text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
              Takvim
            </h2>
            <ul className="space-y-1.5 text-sm2 leading-relaxed">
              {takvim.map((t, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="w-24 shrink-0 font-bold text-[var(--p-ink-soft)]">{t.gun}</span>
                  <span>{t.olay}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {dosya.gelecek_hafta && (
          <section className="mt-8 rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-4">
            <h2 className="mb-1.5 text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
              Gelecek Hafta İzlenecekler
            </h2>
            <p className="text-sm2 leading-relaxed">{dosya.gelecek_hafta}</p>
          </section>
        )}

        <p className="mt-10 text-xs text-[var(--p-ink-soft)]">
          Bu dosya PERSPEKTİF bülteninde yayınlandı.
        </p>
      </main>
    </div>
  );
}
