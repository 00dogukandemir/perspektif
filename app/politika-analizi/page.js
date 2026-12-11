'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';

const BOLUMLER = [
  ['sorun_tanimi', 'Sorunun tanımı'],
  ['hukuki_dayanak', 'Hukuki dayanak'],
  ['karar_vericiler', 'Karar vericiler'],
  ['alternatifler', 'Alternatif politika seçenekleri'],
  ['uygulama_mekanizmasi', 'Uygulama mekanizması'],
  ['beklenen_sonuclar', 'Beklenen sonuçlar'],
  ['gerceklesen_sonuclar', 'Gerçekleşen sonuçlar'],
  ['belirsizlikler', 'Belirsizlikler'],
  ['kaynaklar', 'Kaynaklar'],
];

function degerYaz(deger) {
  if (Array.isArray(deger)) {
    if (deger.length === 0) return null;
    return (
      <ul className="list-disc ml-5 text-sm">
        {deger.map((x, i) => <li key={i}>{String(x)}</li>)}
      </ul>
    );
  }
  if (!deger) return <p className="text-sm text-slate-500">Belirtilmemiş.</p>;
  return <p className="text-sm">{String(deger)}</p>;
}

export default function PolitikaAnaliziSayfasi() {
  const [haberler, setHaberler] = useState([]);
  const [secilen, setSecilen] = useState(null);
  const [analiz, setAnaliz] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [analizYukleniyor, setAnalizYukleniyor] = useState(false);
  const [hata, setHata] = useState('');

  useEffect(() => {
    let aktif = true;
    async function yukle() {
      setYukleniyor(true);
      const { data } = await supabase
        .from('haberler')
        .select('id, kategori, baslik, net_bilgi, kilit_aktorler, onem_puani, created_at')
        .in('kategori', ['Siyaset', 'Diplomasi'])
        .order('created_at', { ascending: false })
        .limit(60);
      if (!aktif) return;
      setHaberler(data || []);
      setYukleniyor(false);
    }
    yukle();
    return () => {
      aktif = false;
    };
  }, []);

  async function analizEt() {
    if (!secilen) return;
    setAnalizYukleniyor(true);
    setHata('');
    setAnaliz(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const yetki = session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {};
      const res = await fetch('/api/politika-analizi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...yetki },
        body: JSON.stringify({ haberId: secilen.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analiz yapılamadı.');
      setAnaliz(data.analiz);
    } catch (err) {
      setHata(err.message);
    }
    setAnalizYukleniyor(false);
  }

  return (
    <main className="min-h-screen p-6 md:p-10 max-w-5xl mx-auto">
      <Link href="/" className="text-sm text-blue-600 underline">← Ana sayfa</Link>
      <h1 className="text-2xl font-bold mt-4 mb-2">Politika ve Karar Analizi</h1>
      <p className="text-sm text-slate-500 mb-6">
        Bir karar haberi seçin; sorun tanımı, hukuki dayanak, alternatifler, uygulama ve sonuçlar birlikte analiz edilir.
      </p>

      {yukleniyor && <p>Yükleniyor...</p>}
      {hata && <p className="text-rose-600 mb-4">{hata}</p>}

      {!yukleniyor && (
        <div className="grid md:grid-cols-2 gap-6">
          <section>
            <h2 className="text-lg font-semibold mb-3">Analiz edilecek karar</h2>
            {haberler.length === 0 && <p className="text-sm text-slate-500">Haber bulunamadı.</p>}
            <ul className="space-y-2 max-h-[600px] overflow-y-auto pr-2">
              {haberler.map((h) => (
                <li key={h.id}>
                  <button
                    type="button"
                    onClick={() => { setSecilen(h); setAnaliz(null); }}
                    className={`w-full text-left border rounded p-2 ${secilen?.id === h.id ? 'border-blue-500 bg-blue-50' : 'border-slate-200'}`}
                  >
                    <div className="font-semibold text-sm">{h.baslik}</div>
                    <div className="text-xs text-slate-400">
                      {h.kategori}
                      {h.created_at ? ` · ${new Date(h.created_at).toLocaleDateString('tr-TR')}` : ''}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={analizEt}
              disabled={!secilen || analizYukleniyor}
              className="mt-4 px-4 py-2 rounded bg-slate-900 text-white disabled:opacity-50"
            >
              {analizYukleniyor ? 'Analiz ediliyor...' : 'Karar analizini üret'}
            </button>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-3">Karar analizi</h2>
            {!analiz && !analizYukleniyor && (
              <p className="text-sm text-slate-500">Bir haber seçin ve analizi çalıştırın.</p>
            )}
            {analiz && (
              <div className="space-y-4">
                {secilen && (
                  <div className="text-xs text-slate-500">
                    Analiz edilen: {secilen.baslik}
                  </div>
                )}
                {BOLUMLER.map(([anahtar, etiket]) => (
                  <div key={anahtar}>
                    <h3 className="font-semibold text-sm mb-1">{etiket}</h3>
                    {degerYaz(analiz[anahtar])}
                  </div>
                ))}
                <div>
                  <h3 className="font-semibold text-sm mb-1">Güven</h3>
                  <p className="text-sm">{analiz.guven || 'belirtilmemiş'} — {analiz.gerekce || ''}</p>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
        </main>
  );
}
