'use client';

import { useState } from 'react';

function apaTarihi(tarih) {
  const date = tarih ? new Date(tarih) : null;
  if (!date || Number.isNaN(date.getTime())) return 'n.d.';
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function siteAdi(url) {
  try {
    return new URL(url).hostname.replace(/^www\./i, '').replace(/^m\./i, '');
  } catch {
    return '';
  }
}

export default function Apa7KaynakcaKopyala({ baslik, url, tarih, yayin }) {
  const [durum, setDurum] = useState('');
  const kopyala = async () => {
    if (!url) return;
    const site = yayin || siteAdi(url);
    // Bireysel yazar bilgisi bulunmadığında APA 7 kurumsal/site adı yazarlığı.
    const kaynak = `${site}. (${apaTarihi(tarih)}). ${String(baslik || '').trim()}. ${url}`;
    try {
      await navigator.clipboard.writeText(kaynak);
      setDurum('APA 7 kaynakça kopyalandı');
    } catch {
      setDurum('Kopyalama başarısız. Tarayıcı izinlerini kontrol edin.');
    }
    window.setTimeout(() => setDurum(''), 2600);
  };

  return (
    <div className="mt-3 flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={kopyala}
        className="inline-flex items-center gap-2 rounded-lg border border-[var(--p-line)] bg-[var(--p-surface)] px-3 py-2 text-xs font-semibold text-[var(--p-ink)] transition hover:border-amber-400 hover:bg-amber-400/10"
      >
        <span aria-hidden="true">⧉</span>
        APA 7 kaynakçayı kopyala
      </button>
      {durum && <span role="status" className="text-xs text-[var(--p-ink-soft)]">{durum}</span>}
    </div>
  );
}
