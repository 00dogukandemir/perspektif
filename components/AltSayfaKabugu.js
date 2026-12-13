'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Sparkles, ChevronDown, Sun, Moon, ArrowLeft } from 'lucide-react';

const SERIF = { fontFamily: 'Georgia, "Times New Roman", Times, serif' };

// Üst menüdeki "Analiz Araçları" listesi ana sayfayla aynıdır.
const ARACLAR = [
  { ad: 'Ülke Profilleri', aciklama: 'Canlı ülke verisi ve arşiv', href: '/ulke' },
  { ad: 'Kavram Sözlüğü', aciklama: 'Terimler ve ilgili haberler', href: '/kavramlar' },
  { ad: 'Gündem Takvimi', aciklama: 'Resmî ve tahmini tarihler', href: '/takvim' },
];

// Analiz sayfalarının ortak kabuğu: ana sayfayla aynı başlık, tema ve menü.
export default function AltSayfaKabugu({ baslik, aciklama, children, genis = false }) {
  const [karanlik, setKaranlik] = useState(true);
  const [menuAcik, setMenuAcik] = useState(false);

  useEffect(() => {
    try {
      const tema = localStorage.getItem('perspektif_tema');
      setKaranlik(tema !== 'light');
    } catch {}
  }, []);

  function temaDegistir() {
    const yeni = !karanlik;
    setKaranlik(yeni);
    try {
      localStorage.setItem('perspektif_tema', yeni ? 'dark' : 'light');
    } catch {}
  }

  return (
    <div
      data-tema={karanlik ? 'karanlik' : 'aydinlik'}
      className="min-h-screen bg-[var(--p-bg)] font-sans text-[var(--p-ink)] antialiased"
    >
      <header className="sticky top-0 z-30 border-b border-[var(--p-line)] bg-[var(--p-header)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4">
          <Link href="/" style={SERIF} className="text-lg font-bold tracking-tight sm:text-2xl">
            PERSPEKTİF
          </Link>

          <div className="flex items-center gap-1.5">
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuAcik((acik) => !acik)}
                aria-haspopup="menu"
                aria-expanded={menuAcik}
                className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                  karanlik
                    ? 'border-slate-700 bg-slate-800/90 text-slate-200 hover:bg-slate-800'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                <Sparkles className={`h-3.5 w-3.5 shrink-0 ${karanlik ? 'text-amber-300' : 'text-blue-700'}`} />
                <span className="hidden sm:inline">Analiz Araçları</span>
                <ChevronDown className={`h-3 w-3 shrink-0 transition-transform ${menuAcik ? 'rotate-180' : ''}`} />
              </button>

              {menuAcik && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setMenuAcik(false)}
                    aria-hidden="true"
                  />
                  <div
                    role="menu"
                    className={`fixed left-3 right-3 top-14 z-50 max-h-[70vh] overflow-y-auto rounded-2xl border shadow-2xl sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-72 ${
                      karanlik
                        ? 'border-slate-800 bg-[#161A22] text-slate-100'
                        : 'border-slate-200 bg-white text-slate-900'
                    }`}
                  >
                    {ARACLAR.map((arac) => (
                      <Link
                        key={arac.href}
                        href={arac.href}
                        role="menuitem"
                        onClick={() => setMenuAcik(false)}
                        className={`block border-b px-3.5 py-2.5 transition last:border-b-0 ${
                          karanlik
                            ? 'border-slate-800 hover:bg-slate-800/60'
                            : 'border-slate-100 hover:bg-slate-50'
                        }`}
                      >
                        <span className="block text-xs font-bold">{arac.ad}</span>
                        <span className="block text-2xs text-[var(--p-ink-soft)]">{arac.aciklama}</span>
                      </Link>
                    ))}
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={temaDegistir}
              title={karanlik ? 'Aydınlık moda geç' : 'Karanlık moda geç'}
              aria-label={karanlik ? 'Aydınlık moda geç' : 'Karanlık moda geç'}
              className={`rounded-xl p-2 transition ${
                karanlik ? 'bg-slate-800/90 text-amber-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {karanlik ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className={`mx-auto px-4 py-8 ${genis ? 'max-w-6xl' : 'max-w-4xl'}`}>
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--p-ink-soft)] transition hover:text-[var(--p-ink)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Bültene dön
        </Link>
        <h1 style={SERIF} className="mt-3 text-2xl font-bold leading-tight sm:text-3xl">
          {baslik}
        </h1>
        {aciklama && (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--p-ink-soft)]">{aciklama}</p>
        )}
        <div className="mt-6">{children}</div>
      </main>
      <footer className="border-t border-[var(--p-line)] px-4 py-5 text-center text-xs text-[var(--p-ink-soft)]">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          <Link href="/kvkk" className="underline underline-offset-2 hover:text-[var(--p-ink)]">KVKK Aydınlatma Metni</Link>
          <Link href="/gizlilik" className="underline underline-offset-2 hover:text-[var(--p-ink)]">Gizlilik Politikası</Link>
          <Link href="/kullanim-kosullari" className="underline underline-offset-2 hover:text-[var(--p-ink)]">Kullanım Koşulları</Link>
        </div>
      </footer>
    </div>
  );
}
