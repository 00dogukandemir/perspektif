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

async function haberiGetir(id) {
  const sb = istemci();
  if (!sb) return null;
  const { data } = await sb.from('haberler').select('*').eq('id', id).maybeSingle();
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

function aktorAdi(aktor) {
  if (!aktor) return '';
  if (typeof aktor === 'string') return aktor;
  return aktor.isim || aktor.ad || '';
}

export async function generateMetadata({ params }) {
  const haber = await haberiGetir(params.id);
  if (!haber) return { title: 'Haber bulunamadı — PERSPEKTİF' };
  return {
    title: `${haber.baslik} — PERSPEKTİF`,
    description: haber.net_bilgi || undefined,
    openGraph: {
      title: haber.baslik,
      description: haber.net_bilgi || undefined,
      type: 'article',
    },
  };
}

export default async function HaberSayfasi({ params }) {
  const haber = await haberiGetir(params.id);
  if (!haber) notFound();

  const etkiler = Array.isArray(haber.olasi_etkiler) ? haber.olasi_etkiler : [];
  const aktorler = Array.isArray(haber.kilit_aktorler) ? haber.kilit_aktorler : [];
  const paragraflar = String(haber.arka_plan || '')
    .split('\n\n')
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-[var(--p-bg)] text-[var(--p-ink)] font-sans antialiased">
      <header className="sticky top-0 z-30 border-b border-[var(--p-line)] bg-[var(--p-header)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 px-4">
          <Link href="/" style={SERIF} className="text-base font-bold tracking-tight">
            PERSPEKTİF
          </Link>
          <Link
            href="/"
            className="rounded-xl border border-[var(--p-line)] px-3 py-1.5 text-xs font-bold text-[var(--p-ink)] transition hover:bg-slate-500/10"
          >
            Bültene Dön
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8">
        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--p-ink-soft)]">
          {haber.kategori && (
            <span className="rounded-md border border-[var(--p-line)] bg-[var(--p-surface)] px-2 py-0.5">
              {haber.kategori}
            </span>
          )}
          {tarihYaz(haber.created_at) && <span>{tarihYaz(haber.created_at)}</span>}
          {(haber.onem_puani || 0) >= 8 && (
            <span className="rounded-md bg-amber-400 px-2 py-0.5 font-bold text-slate-950">Kritik</span>
          )}
        </div>

        <h1 style={SERIF} className="mb-4 text-2xl font-bold leading-snug sm:text-3xl">
          {haber.baslik}
        </h1>

        {haber.net_bilgi && (
          <p
            style={SERIF}
            className="mb-6 border-l-2 border-[var(--p-line)] pl-4 text-[15px] italic leading-relaxed"
          >
            {haber.net_bilgi}
          </p>
        )}

        {paragraflar.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
              Analiz & Jeopolitik Arka Plan
            </h2>
            {paragraflar.map((p, i) => (
              <p key={i} className="text-[15px] leading-[1.8]">
                {p}
              </p>
            ))}
          </section>
        )}

        {etkiler.length > 0 && (
          <section className="mt-8 space-y-2">
            <h2 className="text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
              Stratejik Yansımalar
            </h2>
            <ul className="space-y-1.5 text-sm2 leading-relaxed">
              {etkiler.map((e, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="font-bold text-[var(--p-ink-soft)]">—</span>
                  <span>{e}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {aktorler.length > 0 && (
          <section className="mt-8 space-y-2">
            <h2 className="text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
              Kilit Aktörler
            </h2>
            <div className="flex flex-wrap gap-2">
              {aktorler.map((a, i) => {
                const ad = aktorAdi(a);
                if (!ad) return null;
                return (
                  <span
                    key={i}
                    className="rounded-full border border-[var(--p-line)] bg-[var(--p-surface)] px-2.5 py-1 text-xs font-semibold"
                  >
                    {ad}
                  </span>
                );
              })}
            </div>
          </section>
        )}

        {haber.kaynak_url && (
          <div className="mt-8 border-t border-[var(--p-line)] pt-4">
            <a
              href={haber.kaynak_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold underline underline-offset-4"
            >
              Orijinal Kaynak
            </a>
          </div>
        )}

        <p className="mt-10 text-xs text-[var(--p-ink-soft)]">
          Bu dosya PERSPEKTİF bülteninde yayınlandı.
        </p>
      </main>
    </div>
  );
}
