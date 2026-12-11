'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import { KATEGORILER } from '../../lib/konular';

export default function AramaSayfasi() {
  const [q, setQ] = useState('');
  const [kategori, setKategori] = useState('');
  const [tarihBas, setTarihBas] = useState('');
  const [tarihBit, setTarihBit] = useState('');
  const [siralama, setSiralama] = useState('yeni');
  const [sonuclar, setSonuclar] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(false);

  async function ara(e) {
    if (e) e.preventDefault();
    setYukleniyor(true);
    let sorgu = supabase
      .from('haberler')
      .select('id, kategori, baslik, net_bilgi, created_at, onem_puani')
      .order('created_at', { ascending: siralama === 'eski' })
      .limit(60);

    if (kategori) sorgu = sorgu.eq('kategori', kategori);
    if (tarihBas) sorgu = sorgu.gte('created_at', `${tarihBas}T00:00:00`);
    if (tarihBit) sorgu = sorgu.lte('created_at', `${tarihBit}T23:59:59`);
    if (q.trim()) {
      const temiz = q.trim().replace(/[%_]/g, '');
      sorgu = sorgu.or(`baslik.ilike.%${temiz}%,net_bilgi.ilike.%${temiz}%`);
    }

    const { data } = await sorgu;
    setSonuclar(data || []);
    setYukleniyor(false);
  }

  useEffect(() => {
    ara();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="min-h-screen p-6 md:p-10 max-w-4xl mx-auto">
      <Link href="/" className="text-sm text-blue-600 underline">← Ana sayfa</Link>
      <h1 className="text-2xl font-bold mt-4 mb-4">Haber Arşivi ve Arama</h1>

      <form onSubmit={ara} className="flex flex-col md:flex-row gap-2 mb-6">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Başlık veya özet içinde ara"
          className="flex-1 border rounded px-3 py-2"
        />
        <select value={kategori} onChange={(e) => setKategori(e.target.value)} className="border rounded px-3 py-2">
          <option value="">Tüm kategoriler</option>
          {KATEGORILER.map((k) => (
            <option key={k.id} value={k.ad}>{k.ad}</option>
          ))}
        </select>
        <input type="date" value={tarihBas} onChange={(e) => setTarihBas(e.target.value)} className="border rounded px-3 py-2" />
        <input type="date" value={tarihBit} onChange={(e) => setTarihBit(e.target.value)} className="border rounded px-3 py-2" />
        <select value={siralama} onChange={(e) => setSiralama(e.target.value)} className="border rounded px-3 py-2">
          <option value="yeni">En yeni</option>
          <option value="eski">En eski</option>
        </select>
        <button type="submit" className="px-4 py-2 rounded bg-slate-900 text-white">Ara</button>
      </form>

      {yukleniyor && <p>Yükleniyor...</p>}

      {!yukleniyor && sonuclar.length === 0 && <p>Sonuç bulunamadı.</p>}

      {!yukleniyor && sonuclar.length > 0 && (
        <ul className="space-y-3">
          {sonuclar.map((h) => (
            <li key={h.id} className="border-b border-slate-200 pb-3">
              <div className="text-xs text-slate-400 mb-1">
                {h.kategori}
                {h.created_at ? ` · ${new Date(h.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}
              </div>
              <div className="font-semibold">{h.baslik}</div>
              {h.net_bilgi && <p className="text-sm text-slate-600 mt-1">{h.net_bilgi}</p>}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}