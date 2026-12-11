'use client';

import { useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';

export default function OneriSayfasi() {
  const [kaynakUrl, setKaynakUrl] = useState('');
  const [kaynakAd, setKaynakAd] = useState('');
  const [kaynakKategori, setKaynakKategori] = useState('');
  const [kaynakMesaj, setKaynakMesaj] = useState('');

  const [haberId, setHaberId] = useState('');
  const [alan, setAlan] = useState('baslik');
  const [onerilenMetin, setOnerilenMetin] = useState('');
  const [duzeltmeMesaj, setDuzeltmeMesaj] = useState('');

  async function kaynakOner(e) {
    e.preventDefault();
    setKaynakMesaj('');
    const { error } = await supabase.from('kaynak_onerileri').insert({
      url: kaynakUrl.trim(),
      ad: kaynakAd.trim() || null,
      kategori: kaynakKategori.trim() || null,
      aciklama: null,
    });
    if (error) {
      setKaynakMesaj('Gönderilemedi: ' + error.message);
      return;
    }
    setKaynakUrl('');
    setKaynakAd('');
    setKaynakKategori('');
    setKaynakMesaj('Kaynak öneriniz alındı. Teşekkürler.');
  }

  async function duzeltmeOner(e) {
    e.preventDefault();
    setDuzeltmeMesaj('');
    const { error } = await supabase.from('haber_duzeltme_onerileri').insert({
      haber_id: haberId.trim() || null,
      alan,
      onerilen_metin: onerilenMetin.trim(),
      aciklama: null,
    });
    if (error) {
      setDuzeltmeMesaj('Gönderilemedi: ' + error.message);
      return;
    }
    setHaberId('');
    setOnerilenMetin('');
    setDuzeltmeMesaj('Düzeltme öneriniz alındı. Teşekkürler.');
  }

  return (
    <main className="min-h-screen p-6 md:p-10 max-w-3xl mx-auto">
      <Link href="/" className="text-sm text-blue-600 underline">← Ana sayfa</Link>
      <h1 className="text-2xl font-bold mt-4 mb-6">Katkı ve Düzeltme Önerileri</h1>

      <section className="mb-8 border rounded p-4">
        <h2 className="text-lg font-semibold mb-3">Kaynak önerisi</h2>
        <form onSubmit={kaynakOner} className="space-y-3">
          <input
            value={kaynakUrl}
            onChange={(e) => setKaynakUrl(e.target.value)}
            placeholder="Kaynak URL"
            required
            className="w-full border rounded px-3 py-2"
          />
          <input
            value={kaynakAd}
            onChange={(e) => setKaynakAd(e.target.value)}
            placeholder="Kaynak adı (isteğe bağlı)"
            className="w-full border rounded px-3 py-2"
          />
          <input
            value={kaynakKategori}
            onChange={(e) => setKaynakKategori(e.target.value)}
            placeholder="Kategori (isteğe bağlı)"
            className="w-full border rounded px-3 py-2"
          />
          <button type="submit" className="px-4 py-2 rounded bg-slate-900 text-white">Öner</button>
          {kaynakMesaj && <p className="text-sm text-slate-600">{kaynakMesaj}</p>}
        </form>
      </section>

      <section className="border rounded p-4">
        <h2 className="text-lg font-semibold mb-3">Haber düzeltme önerisi</h2>
        <form onSubmit={duzeltmeOner} className="space-y-3">
          <input
            value={haberId}
            onChange={(e) => setHaberId(e.target.value)}
            placeholder="Haber kimliği (isteğe bağlı)"
            className="w-full border rounded px-3 py-2"
          />
          <select value={alan} onChange={(e) => setAlan(e.target.value)} className="w-full border rounded px-3 py-2">
            <option value="baslik">Başlık</option>
            <option value="net_bilgi">Özet</option>
            <option value="icerik">İçerik</option>
          </select>
          <textarea
            value={onerilenMetin}
            onChange={(e) => setOnerilenMetin(e.target.value)}
            placeholder="Önerilen metin"
            required
            rows={4}
            className="w-full border rounded px-3 py-2"
          />
          <button type="submit" className="px-4 py-2 rounded bg-slate-900 text-white">Öner</button>
          {duzeltmeMesaj && <p className="text-sm text-slate-600">{duzeltmeMesaj}</p>}
        </form>
      </section>
    </main>
  );
}