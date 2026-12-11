'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import { KAVRAM_SOZLUGU } from '../../lib/kavramSozlugu';

const terimler = Object.keys(KAVRAM_SOZLUGU);

export default function KavramlarSayfasi() {
  const [q, setQ] = useState('');
  const [secili, setSecili] = useState(null);
  const [haberler, setHaberler] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(false);

  // Haber içindeki kavram bağlantısı bu sayfayı ?kavram=... ile açar.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const gelen = new URLSearchParams(window.location.search).get('kavram');
    if (!gelen) return;
    const eslesen = terimler.find(
      (t) => t.toLocaleLowerCase('tr-TR') === gelen.trim().toLocaleLowerCase('tr-TR')
    );
    if (eslesen) {
      setQ(eslesen);
      setSecili(eslesen);
    }
  }, []);

  const filtreli = useMemo(() => {
    const aranan = q.trim().toLocaleLowerCase('tr-TR');
    if (!aranan) return terimler;
    return terimler.filter((t) => t.toLocaleLowerCase('tr-TR').includes(aranan));
  }, [q]);

  useEffect(() => {
    let aktif = true;
    async function yukle() {
      setYukleniyor(true);
      const { data } = await supabase
        .from('haberler')
        .select('id, kategori, baslik, net_bilgi, created_at')
        .order('created_at', { ascending: false })
        .limit(300);
      if (!aktif) return;
      setHaberler(data || []);
      setYukleniyor(false);
    }
    yukle();
    return () => {
      aktif = false;
    };
  }, []);

  const ilgiliHaberler = useMemo(() => {
    if (!secili) return [];
    const aranan = secili.toLocaleLowerCase('tr-TR');
    return haberler
      .filter((h) => `${h.baslik || ''} ${h.net_bilgi || ''}`.toLocaleLowerCase('tr-TR').includes(aranan))
      .slice(0, 12);
  }, [secili, haberler]);

  return (
    <main className="min-h-screen p-6 md:p-10 max-w-5xl mx-auto">
      <Link href="/" className="text-sm text-blue-600 underline">← Ana sayfa</Link>
      <h1 className="text-2xl font-bold mt-4 mb-2">Kavram Öğrenme Sistemi</h1>
      <p className="text-sm text-slate-500 mb-6">Analiz kavramlarının açıklamaları ve ilgili haberler.</p>

      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Kavram ara"
        className="w-full border rounded px-3 py-2 mb-4"
      />

      <div className="grid md:grid-cols-3 gap-4">
        <div className="md:col-span-1 border rounded p-3 max-h-[70vh] overflow-auto">
          <ul className="space-y-1">
            {filtreli.map((t) => (
              <li key={t}>
                <button
                  type="button"
                  onClick={() => setSecili(t)}
                  className={`w-full text-left px-2 py-1 rounded text-sm ${secili === t ? 'bg-slate-900 text-white' : 'hover:bg-slate-100'}`}
                >
                  {t}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-2 border rounded p-4">
          {!secili && <p>Bir kavram seçin.</p>}
          {secili && (
            <>
              <h2 className="text-xl font-semibold mb-2">{secili}</h2>
              <p className="text-sm text-slate-600 mb-4">{KAVRAM_SOZLUGU[secili]}</p>
              <h3 className="font-semibold mb-2">İlgili haberler</h3>
              {yukleniyor && <p>Yükleniyor...</p>}
              {!yukleniyor && ilgiliHaberler.length === 0 && <p>İlgili haber bulunamadı.</p>}
              {!yukleniyor && ilgiliHaberler.length > 0 && (
                <ul className="space-y-2">
                  {ilgiliHaberler.map((h) => (
                    <li key={h.id} className="text-sm border-b border-slate-200 pb-2">
                      <Link href={`/haber/${h.id}`} className="font-medium hover:underline">
                        {h.baslik}
                      </Link>
                      <div className="text-xs text-slate-400">{h.kategori}</div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}