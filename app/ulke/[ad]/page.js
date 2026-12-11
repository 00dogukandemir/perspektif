'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '../../../lib/supabase';

export default function UlkeProfiliSayfasi() {
  const params = useParams();
  const ad = decodeURIComponent(String(params?.ad || '')).trim();

  const [haberler, setHaberler] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(true);

  useEffect(() => {
    let aktif = true;
    async function yukle() {
      setYukleniyor(true);
      const { data } = await supabase
        .from('haberler')
        .select('id, kategori, baslik, net_bilgi, kilit_aktorler, onem_puani, created_at, kaynak_url')
        .order('created_at', { ascending: false })
        .limit(400);

      if (!aktif) return;
      const filtreli = (data || []).filter((h) => {
        const metin = `${h.baslik || ''} ${h.net_bilgi || ''} ${(h.kilit_aktorler || []).join(' ')}`.toLocaleLowerCase('tr-TR');
        return metin.includes(ad.toLocaleLowerCase('tr-TR'));
      });
      setHaberler(filtreli);
      setYukleniyor(false);
    }
    if (ad) yukle();
    return () => {
      aktif = false;
    };
  }, [ad]);

  const aktorler = Array.from(
    new Set(haberler.flatMap((h) => (h.kilit_aktorler || []).map((a) => String(a).split('(').at(0).trim())).filter(Boolean))
  ).slice(0, 12);

  return (
    <main className="min-h-screen p-6 md:p-10 max-w-4xl mx-auto">
      <Link href="/" className="text-sm text-blue-600 underline">← Ana sayfa</Link>
      <h1 className="text-2xl font-bold mt-4 mb-2">{ad} Profili</h1>
      <p className="text-sm text-slate-500 mb-6">
        Bu sayfa PERSPEKTİF arşivindeki {ad} ile ilgili gelişmelerden oluşturulur.
      </p>

      {yukleniyor && <p>Yükleniyor...</p>}

      {!yukleniyor && haberler.length === 0 && (
        <p>Bu ülke için arşivde henüz gelişme bulunamadı.</p>
      )}

      {!yukleniyor && haberler.length > 0 && (
        <>
          <section className="mb-6">
            <h2 className="text-lg font-semibold mb-2">Öne çıkan aktörler</h2>
            <div className="flex flex-wrap gap-2">
              {aktorler.map((a) => (
                <span key={a} className="px-2 py-1 text-xs rounded bg-slate-100 dark:bg-slate-800">{a}</span>
              ))}
            </div>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-2">Son gelişmeler</h2>
            <ul className="space-y-3">
              {haberler.slice(0, 25).map((h) => (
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
          </section>
        </>
      )}
    </main>
  );
}