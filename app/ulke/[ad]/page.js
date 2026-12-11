'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '../../../lib/supabase';
import {
  ulkeGenelVerisi,
  ulkeEkonomiVerisi,
  ulkeYonetimVerisi,
  sayiYaz,
  paraYaz,
} from '../../../lib/ulkeVerisi';

function kaynakBaglantisi(href, etiket) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="text-xs text-blue-600 underline">
      {etiket}
    </a>
  );
}

export default function UlkeProfiliSayfasi() {
  const params = useParams();
  const ad = decodeURIComponent(String(params?.ad || '')).trim();

  const [haberler, setHaberler] = useState([]);
  const [genel, setGenel] = useState(null);
  const [ekonomi, setEkonomi] = useState(null);
  const [yonetim, setYonetim] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [veriHatasi, setVeriHatasi] = useState('');

  useEffect(() => {
    let aktif = true;
    async function yukle() {
      setYukleniyor(true);
      setVeriHatasi('');

      const { data } = await supabase
        .from('haberler')
        .select('id, kategori, konu_ekseni, baslik, net_bilgi, kilit_aktorler, onem_puani, created_at, kaynak_url')
        .order('created_at', { ascending: false })
        .limit(400);

      if (!aktif) return;
      const filtreli = (data || []).filter((h) => {
        const metin = `${h.baslik || ''} ${h.net_bilgi || ''} ${(h.kilit_aktorler || []).join(' ')}`.toLocaleLowerCase('tr-TR');
        return metin.includes(ad.toLocaleLowerCase('tr-TR'));
      });
      setHaberler(filtreli);

      try {
        const [g, y] = await Promise.all([ulkeGenelVerisi(ad), ulkeYonetimVerisi(ad)]);
        if (!aktif) return;
        setGenel(g);
        setYonetim(y);
        if (g?.cca3) {
          const e = await ulkeEkonomiVerisi(g.cca3);
          if (aktif) setEkonomi(e);
        }
      } catch (err) {
        if (aktif) setVeriHatasi(err.message || 'Canlı ülke verisi alınamadı.');
      }

      if (aktif) setYukleniyor(false);
    }
    if (ad) yukle();
    return () => {
      aktif = false;
    };
  }, [ad]);

  const aktorler = Array.from(
    new Set(haberler.flatMap((h) => (h.kilit_aktorler || []).map((a) => String(a).split('(').at(0).trim())).filter(Boolean))
  ).slice(0, 12);

  const kategoriSayilari = Object.entries(
    haberler.reduce((acc, h) => {
      const k = h.kategori || 'Diğer';
      acc[k] = (acc[k] || 0) + 1;
      return acc;
    }, {})
  ).sort((a, b) => b[1] - a[1]).slice(0, 6);

  const guvenlikHaberleri = haberler.filter(
    (h) => h.kategori === 'Savunma' || h.kategori === 'Güvenlik' || ['savunma', 'guvenlik'].includes(h.konu_ekseni)
  );

  const turkiyeHaberleri = haberler.filter((h) =>
    `${h.baslik || ''} ${h.net_bilgi || ''}`.toLocaleLowerCase('tr-TR').includes('türkiye')
  );

  const stratejik = [...haberler].sort((a, b) => (b.onem_puani || 0) - (a.onem_puani || 0)).slice(0, 5);

  return (
    <main className="min-h-screen p-6 md:p-10 max-w-4xl mx-auto">
      <Link href="/" className="text-sm text-blue-600 underline">← Ana sayfa</Link>

      <div className="flex items-center gap-4 mt-4 mb-2">
        {genel?.bayrak && <img src={genel.bayrak} alt="" className="w-10 h-7 object-cover border" />}
        <h1 className="text-2xl font-bold">{ad} Profili</h1>
      </div>
      <p className="text-sm text-slate-500 mb-6">
        Canlı ülke verisi ve PERSPEKTİF arşivindeki gelişmeler birlikte gösterilir.
      </p>

      {yukleniyor && <p>Yükleniyor...</p>}
      {veriHatasi && <p className="text-sm text-rose-600 mb-4">{veriHatasi}</p>}

      {!yukleniyor && (
        <>
          <section className="mb-6 border rounded p-4">
            <h2 className="text-lg font-semibold mb-3">Genel bilgiler</h2>
            {!genel && <p className="text-sm text-slate-500">Canlı ülke verisi bulunamadı.</p>}
            {genel && (
              <dl className="grid grid-cols-2 gap-2 text-sm">
                <dt className="text-slate-500">Başkent</dt><dd>{genel.baskent || '—'}</dd>
                <dt className="text-slate-500">Nüfus</dt><dd>{sayiYaz(genel.nufus)}</dd>
                <dt className="text-slate-500">Bölge</dt><dd>{genel.bolge}{genel.altBolge ? ` / ${genel.altBolge}` : ''}</dd>
                <dt className="text-slate-500">Para birimi</dt><dd>{genel.paraBirimi || '—'}</dd>
                <dt className="text-slate-500">Diller</dt><dd>{genel.diller.join(', ') || '—'}</dd>
                <dt className="text-slate-500">Kaynak</dt><dd>{kaynakBaglantisi(genel.kaynak, 'REST Countries')}</dd>
              </dl>
            )}
          </section>

          <section className="mb-6 border rounded p-4">
            <h2 className="text-lg font-semibold mb-3">Siyasi yapı ve temel kurumlar</h2>
            <dl className="grid grid-cols-2 gap-2 text-sm">
              <dt className="text-slate-500">Yönetim biçimi</dt>
              <dd>{genel?.yonetim || '—'}</dd>
              <dt className="text-slate-500">Devlet başkanı</dt>
              <dd>{yonetim?.devletBaskani || '—'}</dd>
              <dt className="text-slate-500">Hükümet başkanı</dt>
              <dd>{yonetim?.hukumetBaskani || '—'}</dd>
              <dt className="text-slate-500">Yasama organı</dt>
              <dd>{yonetim?.yasama || '—'}</dd>
              <dt className="text-slate-500">Merkez bankası</dt>
              <dd>{yonetim?.merkezBankasi || '—'}</dd>
              <dt className="text-slate-500">Kaynak</dt>
              <dd>{yonetim?.kaynak ? kaynakBaglantisi(yonetim.kaynak, 'Wikidata') : '—'}</dd>
            </dl>
            <p className="text-xs text-slate-500 mt-2">
              Bu alanlar Wikidata üzerinden canlı okunur. Görev değişikliklerinde kaynak bağlantısından doğrulayın.
            </p>
          </section>

          <section className="mb-6 border rounded p-4">
            <h2 className="text-lg font-semibold mb-3">Ekonomi</h2>
            {!ekonomi && <p className="text-sm text-slate-500">Ekonomi verisi bulunamadı.</p>}
            {ekonomi && (
              <>
                <dl className="grid grid-cols-2 gap-2 text-sm">
                  <dt className="text-slate-500">GSYH</dt>
                  <dd>{ekonomi.gsyh ? `${paraYaz(ekonomi.gsyh.deger)} (${ekonomi.gsyh.yil})` : '—'}</dd>
                  <dt className="text-slate-500">Enflasyon</dt>
                  <dd>{ekonomi.enflasyon ? `${ekonomi.enflasyon.deger.toFixed(1)}% (${ekonomi.enflasyon.yil})` : '—'}</dd>
                  <dt className="text-slate-500">Kaynak</dt><dd>{kaynakBaglantisi(ekonomi.kaynak, 'Dünya Bankası')}</dd>
                </dl>
              </>
            )}
          </section>

          <section className="mb-6 border rounded p-4">
            <h2 className="text-lg font-semibold mb-3">Dış politika ve güvenlik</h2>
            <p className="text-sm mb-2">Arşivde öne çıkan konular:</p>
            <div className="flex flex-wrap gap-2 mb-3">
              {kategoriSayilari.map(([k, s]) => (
                <span key={k} className="px-2 py-1 text-xs rounded bg-slate-100 dark:bg-slate-800">{k} · {s}</span>
              ))}
              {kategoriSayilari.length === 0 && <span className="text-sm text-slate-500">Veri yok.</span>}
            </div>
            <p className="text-sm">Savunma ve güvenlik haberi: {guvenlikHaberleri.length}</p>
            {guvenlikHaberleri.slice(0, 3).map((h) => (
              <p key={h.id} className="text-sm text-slate-600 mt-1">• {h.baslik}</p>
            ))}
          </section>

          <section className="mb-6 border rounded p-4">
            <h2 className="text-lg font-semibold mb-3">Türkiye ilişkileri</h2>
            {turkiyeHaberleri.length === 0 ? (
              <p className="text-sm text-slate-500">Arşivde Türkiye bağlantılı gelişme bulunamadı.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {turkiyeHaberleri.slice(0, 5).map((h) => (
                  <li key={h.id}>• {h.baslik}</li>
                ))}
              </ul>
            )}
          </section>

          <section className="mb-6 border rounded p-4">
            <h2 className="text-lg font-semibold mb-3">Öne çıkan aktörler</h2>
            <div className="flex flex-wrap gap-2">
              {aktorler.map((a) => (
                <span key={a} className="px-2 py-1 text-xs rounded bg-slate-100 dark:bg-slate-800">{a}</span>
              ))}
              {aktorler.length === 0 && <span className="text-sm text-slate-500">Veri yok.</span>}
            </div>
          </section>

          <section className="mb-6 border rounded p-4">
            <h2 className="text-lg font-semibold mb-3">Stratejik görünüm</h2>
            {stratejik.length === 0 ? (
              <p className="text-sm text-slate-500">Veri yok.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {stratejik.map((h) => (
                  <li key={h.id}>
                    <span className="font-semibold">{h.baslik}</span>
                    <span className="text-xs text-slate-400 ml-2">önem: {h.onem_puani || 0}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="text-xs text-slate-500 mt-2">Bu bölüm arşivdeki en yüksek önem puanlı gelişmelerden üretilir.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-2">Güncel gündem</h2>
            {haberler.length === 0 && <p className="text-sm">Bu ülke için arşivde henüz gelişme bulunamadı.</p>}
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