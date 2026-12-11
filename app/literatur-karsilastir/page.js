'use client';

import { useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import AltSayfaKabugu from '../../components/AltSayfaKabugu';

const KART = 'rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-4';
const BASLIK = 'text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]';

// Arama sunucu üzerinden yapılır; dış servis CORS hatası veremez.
async function makaleAra(sorgu) {
  const res = await fetch(`/api/makale-ara?q=${encodeURIComponent(sorgu)}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || 'Arama yapılamadı.');
  return Array.isArray(data?.makaleler) ? data.makaleler : [];
}

const DURAK = new Set([
  've', 'ile', 'bir', 'bu', 'da', 'de', 'the', 'of', 'and', 'in', 'for', 'on', 'to', 'a',
  'için', 'olan', 'olarak', 'göre', 'daha', 'yeni', 'son', 'üzerine', 'karşı', 'arasında',
  'into', 'with', 'from', 'that', 'this', 'its', 'their', 'has', 'have', 'was', 'were',
  'been', 'which', 'also', 'more', 'than', 'other', 'such', 'between', 'within', 'about',
  'after', 'over', 'under', 'not', 'but', 'are', 'these', 'those', 'they', 'them', 'how',
  'what', 'when', 'where', 'who', 'all', 'can', 'will', 'would', 'may', 'should', 'there',
  'here', 'very', 'much', 'many', 'some', 'any', 'our', 'your', 'his', 'her', 'one', 'two',
]);

function kelimeler(metin) {
  return String(metin || '')
    .toLowerCase()
    .replace(/[^\p{L}\s]/gu, ' ')
    .split(/\s+/)
    .filter((k) => k.length > 3 && !DURAK.has(k));
}

// İki makalenin özet ve başlık kelimelerine bakarak yerel bir karşılaştırma yapar.
function yerelKarsilastirma(a, b) {
  if (!a || !b) return null;
  const kumeA = new Set([...kelimeler(a.title), ...kelimeler(a.abstract)]);
  const kumeB = new Set([...kelimeler(b.title), ...kelimeler(b.abstract)]);
  const ortak = [...kumeA].filter((k) => kumeB.has(k));
  const birlesim = new Set([...kumeA, ...kumeB]);
  return {
    ortak: ortak.slice(0, 12),
    benzerlik: birlesim.size > 0 ? Math.round((ortak.length / birlesim.size) * 100) : 0,
    yilFarki: a.year && b.year ? Math.abs(a.year - b.year) : null,
  };
}

function MakaleListesi({ baslik, sonuclar, secilen, setSecilen, aramaYapildi }) {
  return (
    <section className={KART}>
      <h2 className={BASLIK}>{baslik}</h2>
      {!aramaYapildi && <p className="mt-2 text-sm text-[var(--p-ink-soft)]">Arama yapın.</p>}
      {aramaYapildi && sonuclar.length === 0 && (
        <p className="mt-2 text-sm text-[var(--p-ink-soft)]">Arama sonucu yok.</p>
      )}
      <ul className="mt-2 space-y-1.5">
        {sonuclar.map((m) => (
          <li key={m.id}>
            <button
              type="button"
              onClick={() => setSecilen(m)}
              className={`w-full rounded-xl border p-2.5 text-left transition ${
                secilen?.id === m.id
                  ? 'border-amber-400/70 bg-amber-400/10'
                  : 'border-[var(--p-line)] hover:bg-slate-500/10'
              }`}
            >
              <span className="block text-sm font-semibold leading-snug">{m.title}</span>
              <span className="mt-0.5 block text-2xs text-[var(--p-ink-soft)]">
                {m.year || 'Yıl yok'} · {m.citationCount} atıf
                {m.authors.length > 0 ? ` · ${m.authors.slice(0, 3).join(', ')}` : ''}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {secilen && (
        <div className="mt-3 rounded-xl border border-[var(--p-line)] bg-[var(--p-surface-2)] p-2.5 text-xs">
          <div className="font-bold">Seçilen: {secilen.title}</div>
          {secilen.abstract && (
            <p className="mt-1 leading-relaxed text-[var(--p-ink-soft)]">{secilen.abstract.slice(0, 300)}…</p>
          )}
          <div className="mt-2 flex gap-3 font-semibold">
            {secilen.url && (
              <a href={secilen.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                Sayfa
              </a>
            )}
            {secilen.pdf && (
              <a href={secilen.pdf} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                PDF
              </a>
            )}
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
  const [aramaA, setAramaA] = useState(false);
  const [aramaB, setAramaB] = useState(false);
  const [secilenA, setSecilenA] = useState(null);
  const [secilenB, setSecilenB] = useState(null);
  const [yukleniyor, setYukleniyor] = useState('');
  const [analizYukleniyor, setAnalizYukleniyor] = useState(false);
  const [analiz, setAnaliz] = useState(null);
  const [hata, setHata] = useState('');
  const [girisGerekli, setGirisGerekli] = useState(false);

  async function ara(hedef) {
    const sorgu = hedef === 'a' ? sorguA : sorguB;
    if (!sorgu.trim()) {
      setHata('Arama metni girin.');
      return;
    }
    setYukleniyor(hedef);
    setHata('');
    try {
      const sonuclar = await makaleAra(sorgu.trim());
      if (hedef === 'a') {
        setSonuclarA(sonuclar);
        setSecilenA(null);
        setAramaA(true);
      } else {
        setSonuclarB(sonuclar);
        setSecilenB(null);
        setAramaB(true);
      }
    } catch (err) {
      setHata(err.message || 'Arama yapılamadı.');
    }
    setYukleniyor('');
  }

  async function karsilastir() {
    if (!secilenA || !secilenB) {
      setHata('Önce iki makaleyi de seçin.');
      return;
    }
    setAnalizYukleniyor(true);
    setHata('');
    setGirisGerekli(false);
    setAnaliz(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const yetki = session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {};
      const res = await fetch('/api/literatur-karsilastir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...yetki },
        body: JSON.stringify({ a: secilenA, b: secilenB }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 401) {
          setGirisGerekli(true);
          throw new Error('Karşılaştırma için giriş yapmalısınız.');
        }
        throw new Error(data.error || 'Analiz yapılamadı.');
      }
      setAnaliz(data.analiz);
    } catch (err) {
      setHata(
        err.message === 'Failed to fetch'
          ? 'Sunucuya ulaşılamadı. Bağlantınızı kontrol edip yeniden deneyin.'
          : err.message
      );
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

  const girisAlani = (hedef, sorgu, setSorgu) => (
    <div className="flex gap-2">
      <input
        value={sorgu}
        onChange={(e) => setSorgu(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') ara(hedef); }}
        placeholder={hedef === 'a' ? 'Makale A ara' : 'Makale B ara'}
        className="flex-1 rounded-xl border border-[var(--p-line)] bg-[var(--p-surface)] px-3 py-2 text-sm outline-none placeholder:text-[var(--p-ink-soft)]"
      />
      <button
        type="button"
        onClick={() => ara(hedef)}
        disabled={Boolean(yukleniyor)}
        className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-700 disabled:opacity-50"
      >
        {yukleniyor === hedef ? 'Aranıyor…' : 'Ara'}
      </button>
    </div>
  );

  return (
    <AltSayfaKabugu
      baslik="Literatür Karşılaştırması"
      aciklama="İki akademik makaleyi arayın, seçin ve yapay zekâ ile karşılaştırın."
      genis
    >
      <div className="mb-3 grid gap-2 md:grid-cols-2">
        {girisAlani('a', sorguA, setSorguA)}
        {girisAlani('b', sorguB, setSorguB)}
      </div>

      {hata && (
        <p className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs">
          {hata}
          {girisGerekli && (
            <>
              {' '}
              <Link href="/" className="font-bold underline underline-offset-4">
                Giriş yapmak için bültene dön
              </Link>
            </>
          )}
        </p>
      )}

      <div className="mb-4 grid gap-4 md:grid-cols-2">
        <MakaleListesi
          baslik="Makale A sonuçları"
          sonuclar={sonuclarA}
          secilen={secilenA}
          setSecilen={setSecilenA}
          aramaYapildi={aramaA}
        />
        <MakaleListesi
          baslik="Makale B sonuçları"
          sonuclar={sonuclarB}
          secilen={secilenB}
          setSecilen={setSecilenB}
          aramaYapildi={aramaB}
        />
      </div>

      {secilenA && secilenB && (
        <section className={`${KART} mb-4`}>
          <h2 className={BASLIK}>Hızlı karşılaştırma</h2>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {[secilenA, secilenB].map((m, i) => (
              <div key={m.id} className="rounded-xl border border-[var(--p-line)] p-2.5">
                <div className="text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
                  Makale {i === 0 ? 'A' : 'B'}
                </div>
                <div className="mt-1 text-sm font-semibold leading-snug">{m.title}</div>
                <div className="mt-1 text-2xs text-[var(--p-ink-soft)]">
                  {m.year || 'Yıl yok'} · {m.citationCount} atıf
                  {m.authors?.length ? ` · ${m.authors.length} yazar` : ''}
                </div>
              </div>
            ))}
          </div>
          {(() => {
            const k = yerelKarsilastirma(secilenA, secilenB);
            if (!k) return null;
            return (
              <div className="mt-3 space-y-2 text-xs">
                <p>
                  <span className="font-bold">Kelime benzerliği:</span> %{k.benzerlik}
                  {k.yilFarki !== null && (
                    <span className="text-[var(--p-ink-soft)]"> · Yayın yılı farkı: {k.yilFarki}</span>
                  )}
                </p>
                {k.ortak.length > 0 && (
                  <p className="text-[var(--p-ink-soft)]">
                    <span className="font-bold text-[var(--p-ink)]">Ortak kelimeler:</span> {k.ortak.join(', ')}
                  </p>
                )}
              </div>
            );
          })()}
        </section>
      )}

      <button
        type="button"
        onClick={karsilastir}
        disabled={analizYukleniyor || !secilenA || !secilenB}
        className="mb-5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-700 disabled:opacity-50"
      >
        {analizYukleniyor ? 'Analiz ediliyor…' : 'Yapay zekâ ile karşılaştır'}
      </button>

      {analiz && (
        <section className={KART}>
          <h2 className={BASLIK}>Karşılaştırma analizi</h2>
          <div className="mt-3 space-y-4">
            {bolumler.map(([anahtar, etiket]) => {
              const liste = Array.isArray(analiz[anahtar]) ? analiz[anahtar] : [];
              if (liste.length === 0) return null;
              return (
                <div key={anahtar}>
                  <h3 className="mb-1 text-xs font-bold">{etiket}</h3>
                  <ul className="ml-4 list-disc text-sm leading-relaxed">
                    {liste.map((x, i) => <li key={i}>{x}</li>)}
                  </ul>
                </div>
              );
            })}
            {analiz.sentez && (
              <div>
                <h3 className="mb-1 text-xs font-bold">Sentez</h3>
                <p className="text-sm leading-relaxed">{analiz.sentez}</p>
              </div>
            )}
          </div>
        </section>
      )}
    </AltSayfaKabugu>
  );
}
