'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';

export default function TakipAkisiSayfasi() {
  const [durum, setDurum] = useState('yukleniyor');
  const [hata, setHata] = useState('');
  const [akis, setAkis] = useState([]);
  const [kisiler, setKisiler] = useState([]);

  useEffect(() => {
    let aktif = true;
    async function yukle() {
      setDurum('yukleniyor');
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) {
        setDurum('giris');
        return;
      }
      try {
        const res = await fetch('/api/takip/akis', {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || 'Takip akışı okunamadı.');
        if (!aktif) return;
        setKisiler(json.kisiler || []);
        setAkis(json.akis || []);
        setDurum('hazir');
      } catch (err) {
        if (!aktif) return;
        setHata(err.message);
        setDurum('hata');
      }
    }
    yukle();
    return () => {
      aktif = false;
    };
  }, []);

  return (
    <main className="min-h-screen p-6 md:p-10 max-w-4xl mx-auto">
      <Link href="/" className="text-sm text-blue-600 underline">← Ana sayfa</Link>
      <h1 className="text-2xl font-bold mt-4 mb-2">Takip Akışı</h1>
      <p className="text-sm text-slate-500 mb-6">Takip ettiğiniz uzmanların yayınlanmış şerhleri.</p>

      {durum === 'yukleniyor' && <p>Yükleniyor...</p>}
      {durum === 'giris' && <p>Bu sayfayı görmek için giriş yapın.</p>}
      {durum === 'hata' && <p className="text-rose-600">{hata}</p>}

      {durum === 'hazir' && kisiler.length === 0 && (
        <p>Henüz takip ettiğiniz kimse yok.</p>
      )}

      {durum === 'hazir' && kisiler.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          {kisiler.map((k) => (
            <span key={k.id} className="text-xs px-2 py-1 rounded bg-slate-100">
              {k.ad_soyad || 'Uzman'}
            </span>
          ))}
        </div>
      )}

      {durum === 'hazir' && akis.length > 0 && (
        <ul className="space-y-4">
          {akis.map((s) => (
            <li key={s.id} className="border rounded p-4">
              <div className="text-xs text-slate-400 mb-1">
                {s.yazar_adi || 'Uzman'}
                {s.updated_at ? ` · ${new Date(s.updated_at).toLocaleDateString('tr-TR')}` : ''}
              </div>
              {s.haberler?.baslik && (
                <div className="font-semibold mb-2">{s.haberler.baslik}</div>
              )}
              <p className="text-sm text-slate-600 whitespace-pre-wrap">{s.alinti_metni}</p>
            </li>
          ))}
        </ul>
      )}

      {durum === 'hazir' && akis.length === 0 && kisiler.length > 0 && (
        <p>Takip ettiğiniz uzmanların henüz yayınlanmış şerhi yok.</p>
      )}
    </main>
  );
}