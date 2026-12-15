'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';

export default function HaberModalKapsayici({ children }) {
  const router = useRouter();

  useEffect(() => {
    const oncekiTas = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function klavye(e) {
      if (e.key === 'Escape') router.back();
    }
    window.addEventListener('keydown', klavye);
    return () => {
      document.body.style.overflow = oncekiTas;
      window.removeEventListener('keydown', klavye);
    };
  }, [router]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) router.back();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Haber ayrıntısı"
        className="relative flex h-[100dvh] max-h-[100dvh] w-full max-w-4xl flex-col overflow-hidden border border-[var(--p-line)] bg-[var(--p-bg)] shadow-2xl sm:h-auto sm:max-h-[92dvh] sm:rounded-3xl"
      >
        <div className="z-10 flex h-12 shrink-0 items-center justify-between border-b border-[var(--p-line)] bg-[var(--p-header)]/95 px-4 backdrop-blur-md">
          <span className="text-xs font-bold tracking-wide text-[var(--p-ink-soft)]">PERSPEKTİF365 · HABER</span>
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Haberi kapat"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--p-line)] text-[var(--p-ink)] transition hover:bg-slate-500/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {children}
        </div>
      </section>
    </div>
  );
}
