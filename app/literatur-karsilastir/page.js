'use client';

import { useState } from 'react';
import Link from 'next/link';

const ALANLAR = 'title,abstract,authors,year,citationCount,url,openAccessPdf';

async function makaleAra(sorgu) {
  const url = `https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(sorgu)}&limit=1&fields=${ALANLAR}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Arama başarısız: HTTP ${res.status}`);
  const data = await res.json();
  const m = Array.isArray(data?.data) ? data.data[0] : null;
  if (!m) return null;
  return {
    title: m.title || sorgu,
    abstract: m.abstract || '',
    authors: Array.isArray(m.authors) ? m.authors.map((a) => a.name).filter(Boolean) : [],
    year: m.year || null,
    citationCount: m.citationCount || 0,
    url: m.url || '',
    pdf: m.openAccessPdf?.url || null,
  };
}

export default function LiteraturKarsilastirmaSayfasi() {
  const [sorguA, setSorguA] = useState('');
  const [sorguB, setSorguB] = useState('');
  const [makaleA, setMakaleA] = useState(null);
  const [makaleB, setMakaleB] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [hata, setHata] = useState('');

  async function karsilastir() {
    if (!sorguA.trim() || !sorguB.trim()) {
      setHata('İki makale başlığı veya anahtar kelime girin.');
      return;
    }
    setYukleniyor(true);
    setHata('');
    try {
      const [a, b] = await Promise.all([makaleAra(sorguA.trim()), makaleAra(sorguB.trim())]);
      setMakaleA(a);
      setMakaleB(b);
    } catch (err) {
      setHata(err.message || 'Karşılaştırma yapılamadı.');
    }
    setYukleniyor(false);
  }

  const bloklar = [
    { ad: 'A', sorgu: sorguA, setSorgu: setSorguA, makale: makaleA },
    { ad: 'B', sorgu: sorguB, setSorgu: setSorguB, makale: makaleB },
  ];

  return (
    <main className="min-h-screen p-6 md:p-10 max-w-5xl mx-auto">
      <Link href="/" className="text-sm text-blue-600 underline">← Ana sayfa</Link>
      <h1 className="text-2xl font-bold mt-4 mb-2">Literatür Karşılaştırması</h1>
      <p className="text-sm text-slate-500 mb-6">İki makaleyi başlık veya anahtar kelimeyle karşılaştırın.</p>

      <div className="grid md:grid-cols-2 gap-3 mb-4">
        {bloklar.map((blok) => (
          <input
            key={blok.ad}
            value={blok.sorgu}
            onChange={(e) => blok.setSorgu(e.target.value)}
            placeholder={`Makale ${blok.ad} başlığı veya anahtar kelime`}
            className="border rounded px-3 py-2"
          />
        ))}
      </div>

      <button
        type="button"
        onClick={karsilastir}
        disabled={yukleniyor}
        className="px-4 py-2 rounded bg-slate-900 text-white disabled:opacity-50 mb-6"
      >
        {yukleniyor ? 'Karşılaştırılıyor...' : 'Karşılaştır'}
      </button>

      {hata && <p className="text-rose-600 mb-4">{hata}</p>}

      <div className="grid md:grid-cols-2 gap-6">
        {bloklar.map((blok) => (
          <section key={blok.ad} className="border rounded p-4">
            <h2 className="text-lg font-semibold mb-2">Makale {blok.ad}</h2>
            {!blok.makale && <p>Bulunamadı.</p>}
            {blok.makale && (
              <>
                <h3 className="font-semibold mb-2">{blok.makale.title}</h3>
                <div className="text-xs text-slate-400 mb-3">
                  {blok.makale.year || 'Yıl yok'} · {blok.makale.citationCount} atıf
                </div>
                {blok.makale.authors.length > 0 && (
                  <p className="text-sm text-slate-500 mb-3">{blok.makale.authors.join(', ')}</p>
                )}
                {blok.makale.abstract && (
                  <p className="text-sm text-slate-600 mb-3">{blok.makale.abstract}</p>
                )}
                <div className="flex gap-3 text-sm">
                  {blok.makale.url && (
                    <a href={blok.makale.url} target="_blank" rel="noreferrer" className="text-blue-600 underline">
                      Sayfa
                    </a>
                  )}
                  {blok.makale.pdf && (
                    <a href={blok.makale.pdf} target="_blank" rel="noreferrer" className="text-blue-600 underline">
                      PDF
                    </a>
                  )}
                </div>
              </>
            )}
          </section>
        ))}
      </div>
    </main>
  );
}