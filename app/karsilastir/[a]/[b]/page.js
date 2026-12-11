'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '../../../../lib/supabase';
import {
  ulkeGenelVerisi,
  ulkeEkonomiVerisi,
  ulkeGostergeleri,
  ulkeIttifaklari,
  sayiYaz,
  paraYaz,
} from '../../../../lib/ulkeVerisi';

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

function yuzde(v) {
  if (!v) return '—';
  return `${Number(v.deger).toFixed(1)}% (${v.yil})`;
}

function satir(etiket, aDeger, bDeger) {
  return (
    <tr className="border-b border-slate-200">
      <th className="text-left py-2 pr-3 font-medium text-slate-500 align-top">{etiket}</th>
      <td className="py-2 pr-3 align-top">{aDeger}</td>
      <td className="py-2 align-top">{bDeger}</td>
    </tr>
  );
}

export default function UlkeKarsilastirmaSayfasi() {
  const params = useParams();
  const a = decodeURIComponent(String(params?.a || '')).trim();
  const b = decodeURIComponent(String(params?.b || '')).trim();

  const [tumHaberler, setTumHaberler] = useState([]);
  const [genelA, setGenelA] = useState(null);
  const [genelB, setGenelB] = useState(null);
  const [ekonomiA, setEkonomiA] = useState(null);
  const [ekonomiB, setEkonomiB] = useState(null);
  const [gostergelerA, setGostergelerA] = useState(null);
  const [gostergelerB, setGostergelerB] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [veriHatasi, setVeriHatasi] = useState('');

  useEffect(() => {
    let aktif = true;
    async function yukle() {
      setYukleniyor(true);
      setVeriHatasi('');
      const { data } = await supabase
        .from('haberler')
        .select('id, kategori, baslik, net_bilgi, kilit_aktorler, onem_puani, created_at')
        .order('created_at', { ascending: false })
        .limit(400);
      if (!aktif) return;
      setTumHaberler(data || []);

      try {
        const [gA, gB] = await Promise.all([ulkeGenelVerisi(a), ulkeGenelVerisi(b)]);
        if (!aktif) return;
        setGenelA(gA);
        setGenelB(gB);

        const [eA, eB, sA, sB] = await Promise.all([
          gA?.cca3 ? ulkeEkonomiVerisi(gA.cca3) : null,
          gB?.cca3 ? ulkeEkonomiVerisi(gB.cca3) : null,
          gA?.cca3 ? ulkeGostergeleri(gA.cca3) : null,
          gB?.cca3 ? ulkeGostergeleri(gB.cca3) : null,
        ]);
        if (!aktif) return;
        setEkonomiA(eA);
        setEkonomiB(eB);
        setGostergelerA(sA);
        setGostergelerB(sB);
      } catch (err) {
        if (aktif) setVeriHatasi(err.message || 'Canlı veri alınamadı.');
      }

      if (aktif) setYukleniyor(false);
    }
    if (a && b) yukle();
    return () => {
      aktif = false;
    };
  }, [a, b]);

  const haberlerA = haberleriFiltrele(tumHaberler, a);
  const haberlerB = haberleriFiltrele(tumHaberler, b);

  const ortakHaber = tumHaberler.filter((h) => {
    const metin = `${h.baslik || ''} ${h.net_bilgi || ''}`.toLocaleLowerCase('tr-TR');
    return metin.includes(a.toLocaleLowerCase('tr-TR')) && metin.includes(b.toLocaleLowerCase('tr-TR'));
  });

  return (
    <main className="min-h-screen p-6 md:p-10 max-w-6xl mx-auto">
      <Link href="/" className="text-sm text-blue-600 underline">← Ana sayfa</Link>
      <h1 className="text-2xl font-bold mt-4 mb-2">{a} ve {b} Karşılaştırması</h1>
      <p className="text-sm text-slate-500 mb-6">
        Canlı ülke verileri, Dünya Bankası göstergeleri ve PERSPEKTİF arşivi birlikte gösterilir.
      </p>

      {yukleniyor && <p>Yükleniyor...</p>}
      {veriHatasi && <p className="text-sm text-rose-600 mb-4">{veriHatasi}</p>}

      {!yukleniyor && (
        <>
          <section className="mb-6 border rounded p-4 overflow-x-auto">
            <h2 className="text-lg font-semibold mb-3">Temel göstergeler</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-300">
                  <th className="text-left py-2 pr-3 text-slate-500">Alan</th>
                  <th className="text-left py-2 pr-3">{a}</th>
                  <th className="text-left py-2">{b}</th>
                </tr>
              </thead>
              <tbody>
                {satir('Başkent', genelA?.baskent || '—', genelB?.baskent || '—')}
                {satir('Nüfus', sayiYaz(genelA?.nufus), sayiYaz(genelB?.nufus))}
                {satir('Yönetim biçimi', genelA?.yonetim || '—', genelB?.yonetim || '—')}
                {satir('GSYH', ekonomiA?.gsyh ? `${paraYaz(ekonomiA.gsyh.deger)} (${ekonomiA.gsyh.yil})` : '—', ekonomiB?.gsyh ? `${paraYaz(ekonomiB.gsyh.deger)} (${ekonomiB.gsyh.yil})` : '—')}
                {satir('Enflasyon', yuzde(ekonomiA?.enflasyon), yuzde(ekonomiB?.enflasyon))}
                {satir('Askeri harcama (% GSYH)', yuzde(gostergelerA?.askeri), yuzde(gostergelerB?.askeri))}
                {satir('Dış ticaret (% GSYH)', yuzde(gostergelerA?.ticaret), yuzde(gostergelerB?.ticaret))}
                {satir('Enerji ithalatı (% enerji kullanımı)', yuzde(gostergelerA?.enerji), yuzde(gostergelerB?.enerji))}
                {satir('İttifaklar', ulkeIttifaklari(a).join(', ') || '—', ulkeIttifaklari(b).join(', ') || '—')}
                {satir('Arşivdeki gelişme sayısı', haberlerA.length, haberlerB.length)}
                {satir('Ortak haber sayısı', ortakHaber.length, ortakHaber.length)}
              </tbody>
            </table>
            <p className="text-xs text-slate-500 mt-3">
              Kaynaklar: REST Countries, Dünya Bankası. Her göstergenin yılı parantez içinde yazılır.
              İttifak bilgisi statik listeden gelir; güncel üyelik için resmî kaynakları doğrulayın.
            </p>
          </section>

          <section className="mb-6">
            <h2 className="text-lg font-semibold mb-3">Son dönem ilişkilerinin seyri</h2>
            {ortakHaber.length === 0 ? (
              <p className="text-sm text-slate-500">Arşivde iki ülkeyi birlikte anan haber bulunamadı.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {ortakHaber.slice(0, 8).map((h) => (
                  <li key={h.id} className="border-b border-slate-200 pb-2">
                    <div className="font-medium">{h.baslik}</div>
                    <div className="text-xs text-slate-400">
                      {h.kategori}
                      {h.created_at ? ` · ${new Date(h.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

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
        </>
      )}
    </main>
  );
}