'use client';

import { useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';

const ALANLAR = 'title,abstract,authors,year,citationCount,url,openAccessPdf';

async function makaleAra(sorgu) {
  const url = `https://api.semanticscholar.org/graph/v1/paper/search?query=${encodeURIComponent(sorgu)}&limit=5&fields=${ALANLAR}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`Arama başarısız: HTTP ${res.status}`);
  const data = await res.json();
  return (Array.isArray(data?.data) ? data.data : []).map((m) => ({
    id: m.paperId || m.url || m.title,
    title: m.title || '',
    abstract: m.abstract || '',
    authors: Array.isArray(m.authors) ? m.authors.map((a) => a.name).filter(Boolean) : [],
    year: m.year || null,
    citationCount: m.citationCount || 0,
    url: m.url || '',
    pdf: m.openAccessPdf?.url || null,
  }));
}

function MakaleListesi({ baslik, sonuclar, secilen, setSecilen }) {
  return (
    <section className="border rounded p-4">
      <h2 className="text-lg font-semibold mb-2">{baslik}</h2>
      {sonuclar.length === 0 && <p className="text-sm text-slate-500">Arama sonucu yok.</p>}
      <ul className="space-y-2">
        {sonuclar.map((m) => (
          <li key={m.id} className={`border rounded p-2 ${secilen?.id === m.id ? 'border-blue-500 bg-blue-50' : 'border-slate-200'}`}>
            <button type="button" onClick={() => setSecilen(m)} className="text-left w-full">
              <div className="font-semibold text-sm">{m.title}</div>
              <div className="text-xs text-slate-500">
                {m.year || 'Yıl yok'} · {m.citationCount} atıf
                {m.authors.length > 0 ? ` · ${m.authors.slice(0, 3).join(', ')}` : ''}
              </div>
            </button>
          </li>
        ))}
      </ul>
      {secilen && (
        <div className="mt-3 text-xs text-slate-600">
          <div className="font-bold">Seçilen: {secilen.title}</div>
          {secilen.abstract && <p className="mt-1">{secilen.abstract.slice(0, 300)}...</p>}
          <div className="flex gap-3 mt-2">
            {secilen.url && <a href={secilen.url} target="_blank" rel="noreferrer" className="text-blue-600 underline">Sayfa</a>}
            {secilen.pdf && <a href={secilen.pdf} target="_blank" rel="noreferrer" className="text-blue-600 underline">PDF</a>}
          </div>
        </div>
      )}
    </section>
  );
}

export default function LiteraturKarsilastirmaSayfasi() {
  const [sorguA, setSorguA] = useState('');
  const [sorguB, setSorguB] = useState('');
  const [sonuclarA, setSonuclarA] = useState([]);
  const [sonuclarB, setSonuclarB] = useState([]);
  const [secilenA, setSecilenA] = useState(null);
  const [secilenB, setSecilenB] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [analizYukleniyor, setAnalizYukleniyor] = useState(false);
  const [analiz, setAnaliz] = useState(null);
  const [hata, setHata] = useState('');

  async function ara(hedef) {
    const sorgu = hedef === 'a' ? sorguA : sorguB;
    if (!sorgu.trim()) {
      setHata('Arama metni girin.');
      return;
    }
    setYukleniyor(true);
    setHata('');
    try {
      const sonuclar = await makaleAra(sorgu.trim());
      if (hedef === 'a') {
        setSonuclarA(sonuclar);
        setSecilenA(null);
      } else {
        setSonuclarB(sonuclar);
        setSecilenB(null);
      }
    } catch (err) {
      setHata(err.message || 'Arama yapılamadı.');
    }
    setYukleniyor(false);
  }

  async function karsilastir() {
    if (!secilenA || !secilenB) {
      setHata('Önce iki makaleyi de seçin.');
      return;
    }
    setAnalizYukleniyor(true);
    setHata('');
    setAnaliz(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const yetki = session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {};
      const res = await fetch('/api/literatur-karsilastir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...yetki },
        body: JSON.stringify({ a: secilenA, b: secilenB }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analiz yapılamadı.');
      setAnaliz(data.analiz);
    } catch (err) {
      setHata(err.message);
    }
    setAnalizYukleniyor(false);
  }

  const bolumler = [
    ['ortak_noktalar', 'Ortak noktalar'],
    ['yontem_farklari', 'Yöntem farkları'],
    ['bulgu_farklari', 'Bulgu farkları'],
    ['varsayimlar', 'Varsayımlar'],
    ['sinirliliklar', 'Sınırlılıklar'],
    ['gorus_ayriliklari', 'Görüş ayrılıkları'],
  ];

  return (
    <main className="min-h-screen p-6 md:p-10 max-w-5xl mx-auto">
      <Link href="/" className="text-sm text-blue-600 underline">← Ana sayfa</Link>
      <h1 className="text-2xl font-bold mt-4 mb-2">Literatür Karşılaştırması</h1>
      <p className="text-sm text-slate-500 mb-6">Önce doğru makaleleri seçin, sonra yapay zekâ analizini çalıştırın.</p>

      <div className="grid md:grid-cols-2 gap-3 mb-4">
        <div className="flex gap-2">
          <input value={sorguA} onChange={(e) => setSorguA(e.target.value)} placeholder="Makale A ara" className="border rounded px-3 py-2 flex-1" />
          <button type="button" onClick={() => ara('a')} disabled={yukleniyor} className="px-3 py-2 rounded bg-slate-900 text-white disabled:opacity-50">Ara</button>
        </div>
        <div className="flex gap-2">
          <input value={sorguB} onChange={(e) => setSorguB(e.target.value)} placeholder="Makale B ara" className="border rounded px-3 py-2 flex-1" />
          <button type="button" onClick={() => ara('b')} disabled={yukleniyor} className="px-3 py-2 rounded bg-slate-900 text-white disabled:opacity-50">Ara</button>
        </div>
      </div>

      {hata && <p className="text-rose-600 mb-4">{hata}</p>}

      <div className="grid md:grid-cols-2 gap-6 mb-6">
        <MakaleListesi baslik="Makale A sonuçları" sonuclar={sonuclarA} secilen={secilenA} setSecilen={setSecilenA} />
        <MakaleListesi baslik="Makale B sonuçları" sonuclar={sonuclarB} secilen={secilenB} setSecilen={setSecilenB} />
      </div>

      <button
        type="button"
        onClick={karsilastir}
        disabled={analizYukleniyor || !secilenA || !secilenB}
        className="px-4 py-2 rounded bg-slate-900 text-white disabled:opacity-50 mb-6"
      >
        {analizYukleniyor ? 'Analiz ediliyor...' : 'Yapay zekâ ile karşılaştır'}
      </button>

      {analiz && (
        <section className="border rounded p-4 space-y-4">
          <h2 className="text-lg font-semibold">Karşılaştırma analizi</h2>
          {bolumler.map(([anahtar, etiket]) => {
            const liste = Array.isArray(analiz[anahtar]) ? analiz[anahtar] : [];
            if (liste.length === 0) return null;
            return (
              <div key={anahtar}>
                <h3 className="font-semibold text-sm">{etiket}</h3>
                <ul className="list-disc ml-5 text-sm">
                  {liste.map((x, i) => <li key={i}>{x}</li>)}
                </ul>
              </div>
            );
          })}
          {analiz.sentez && (
            <div>
              <h3 className="font-semibold text-sm">Sentez</h3>
              <p className="text-sm">{analiz.sentez}</p>
            </div>
          )}
        </section>
      )}
    </main>
  );
}