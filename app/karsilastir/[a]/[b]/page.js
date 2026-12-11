'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '../../../../lib/supabase';

function haberleriFiltrele(data, ad) {
  const aranan = ad.toLocaleLowerCase('tr-TR');
  return (data || []).filter((h) => {
    const metin = `${h.baslik || ''} ${h.net_bilgi || ''} ${(h.kilit_aktorler || []).join(' ')}`.toLocaleLowerCase('tr-TR');
    return metin.includes(aranan);
  });
}

function aktorleriCikar(haberler) {
  return Array.from(
    new Set(haberler.flatMap((h) => (h.kilit_aktorler || []).map((a) => String(a).split('(').at(0).trim())).filter(Boolean))
  ).slice(0, 8);
}

export default function UlkeKarsilastirmaSayfasi() {
  const params = useParams();
  const a = decodeURIComponent(String(params?.a || '')).trim();
  const b = decodeURIComponent(String(params?.b || '')).trim();

  const [tumHaberler, setTumHaberler] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(true);

  useEffect(() => {
    let aktif = true;
    async function yukle() {
      setYukleniyor(true);
      const { data } = await supabase
        .from('haberler')
        .select('id, kategori, baslik, net_bilgi, kilit_aktorler, onem_puani, created_at')
        .order('created_at', { ascending: false })
        .limit(400);
      if (!aktif) return;
      setTumHaberler(data || []);
      setYukleniyor(false);
    }
    yukle();
    return () => {
      aktif = false;
    };
  }, []);

  const haberlerA = haberleriFiltrele(tumHaberler, a);
  const haberlerB = haberleriFiltrele(tumHaberler, b);

  return (
    <main className="min-h-screen p-6 md:p-10 max-w-5xl mx-auto">
      <Link href="/" className="text-sm text-blue-600 underline">← Ana sayfa</Link>
      <h1 className="text-2xl font-bold mt-4 mb-6">{a} ve {b} Karşılaştırması</h1>

      {yukleniyor && <p>Yükleniyor...</p>}

      {!yukleniyor && (
        <div className="grid md:grid-cols-2 gap-6">
          {[{ ad: a, haberler: haberlerA }, { ad: b, haberler: haberlerB }].map((blok) => (
            <section key={blok.ad} className="border rounded p-4">
              <h2 className="text-xl font-semibold mb-2">{blok.ad}</h2>
              <p className="text-sm text-slate-500 mb-3">İlgili gelişme: {blok.haberler.length}</p>
              <h3 className="font-semibold mb-1">Öne çıkan aktörler</h3>
              <div className="flex flex-wrap gap-2 mb-4">
                {aktorleriCikar(blok.haberler).map((aktor) => (
                  <span key={aktor} className="text-xs px-2 py-1 rounded bg-slate-100">{aktor}</span>
                ))}
              </div>
              <h3 className="font-semibold mb-1">Son gelişmeler</h3>
              <ul className="space-y-2">
                {blok.haberler.slice(0, 10).map((h) => (
                  <li key={h.id} className="text-sm">
                    <div className="font-medium">{h.baslik}</div>
                    <div className="text-xs text-slate-400">{h.kategori}</div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}