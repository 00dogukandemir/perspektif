'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '../../../lib/supabase';
import AltSayfaKabugu from '../../../components/AltSayfaKabugu';
import {
  ulkeGenelVerisi,
  ulkeEkonomiVerisi,
  ulkeYonetimVerisi,
  sayiYaz,
  paraYaz,
} from '../../../lib/ulkeVerisi';

const KART = 'rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-4';
const BASLIK = 'text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]';
const ROW = 'border-b border-[var(--p-line)] last:border-b-0';

function kaynakBaglantisi(href, etiket) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="text-xs font-semibold underline underline-offset-4"
    >
      {etiket}
    </a>
  );
}

// Arşivdeki her haber tıklanabilir; ülke profilinden habere geçilir.
function HaberSatiri({ haber, onem }) {
  return (
    <li className={ROW}>
      <Link
        href={`/haber/${haber.id}`}
        className="group flex items-start justify-between gap-3 py-2.5 transition hover:opacity-80"
      >
        <span className="min-w-0">
          <span className="block text-sm font-semibold leading-snug">{haber.baslik}</span>
          <span className="mt-0.5 block text-2xs text-[var(--p-ink-soft)]">
            {haber.kategori || 'Arşiv'}
            {haber.created_at
              ? ` · ${new Date(haber.created_at).toLocaleDateString('tr-TR', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}`
              : ''}
          </span>
        </span>
        {onem && (
          <span className="shrink-0 rounded-md bg-amber-400 px-1.5 py-0.5 text-2xs font-bold text-slate-950">
            {haber.onem_puani || 0}
          </span>
        )}
      </Link>
    </li>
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
        .gte('onem_puani', 7)
        .order('created_at', { ascending: false })
        .limit(400);

      if (!aktif) return;
      const filtreli = (data || []).filter((h) => {
        const metin = `${h.baslik || ''} ${h.net_bilgi || ''} ${(h.kilit_aktorler || []).join(' ')}`.toLocaleLowerCase('tr-TR');
        return metin.includes(ad.toLocaleLowerCase('tr-TR'));
      });
      setHaberler(filtreli);

      const [g, y] = await Promise.allSettled([ulkeGenelVerisi(ad), ulkeYonetimVerisi(ad)]);
      if (!aktif) return;
      const genelVeri = g.status === 'fulfilled' ? g.value : null;
      setGenel(genelVeri);
      setYonetim(y.status === 'fulfilled' ? y.value : null);
      if (g.status === 'rejected' && y.status !== 'fulfilled') {
        setVeriHatasi('Canlı ülke verisi şu an alınamadı. Arşivdeki gelişmeler aşağıda listelenir.');
      }

      if (genelVeri?.cca3) {
        const e = await ulkeEkonomiVerisi(genelVeri.cca3).catch(() => null);
        if (aktif) setEkonomi(e);
      } else if (aktif) {
        setEkonomi(null);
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
    <AltSayfaKabugu
      baslik={`${ad} Profili`}
      aciklama="Canlı ülke verisi ve PERSPEKTİF arşivindeki gelişmeler birlikte gösterilir. Başlıklara dokununca haber açılır."
    >
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {genel?.bayrak && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={genel.bayrak} alt="" className="h-7 w-10 rounded border border-[var(--p-line)] object-cover" />
        )}
        <Link
          href={`/karsilastir/${encodeURIComponent(ad)}/${encodeURIComponent('Türkiye')}`}
          className="rounded-xl border border-[var(--p-line)] px-3 py-1.5 text-xs font-semibold transition hover:bg-slate-500/10"
        >
          Türkiye ile karşılaştır
        </Link>
        <Link
          href={`/politika-analizi`}
          className="rounded-xl border border-[var(--p-line)] px-3 py-1.5 text-xs font-semibold transition hover:bg-slate-500/10"
        >
          Politika analizi
        </Link>
      </div>

      {yukleniyor && <p className="text-sm text-[var(--p-ink-soft)]">Yükleniyor…</p>}
      {veriHatasi && (
        <p className="mb-4 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-[var(--p-ink)]">
          {veriHatasi}
        </p>
      )}

      {!yukleniyor && (
        <div className="space-y-5">
          <section className={KART}>
            <h2 className={BASLIK}>Genel bilgiler</h2>
            {!genel && <p className="mt-2 text-sm text-[var(--p-ink-soft)]">Canlı ülke verisi bulunamadı.</p>}
            {genel && (
              <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
                <dt className="text-[var(--p-ink-soft)]">Başkent</dt><dd>{genel.baskent || '—'}</dd>
                <dt className="text-[var(--p-ink-soft)]">Nüfus</dt><dd>{sayiYaz(genel.nufus)}</dd>
                <dt className="text-[var(--p-ink-soft)]">Bölge</dt><dd>{genel.bolge}{genel.altBolge ? ` / ${genel.altBolge}` : ''}</dd>
                <dt className="text-[var(--p-ink-soft)]">Para birimi</dt><dd>{genel.paraBirimi || '—'}</dd>
                <dt className="text-[var(--p-ink-soft)]">Diller</dt><dd>{genel.diller.join(', ') || '—'}</dd>
                <dt className="text-[var(--p-ink-soft)]">İttifaklar / üyelikler</dt>
                <dd>{(genel.ittifaklar || []).join(', ') || '—'}</dd>
                <dt className="text-[var(--p-ink-soft)]">Kaynak</dt><dd>{kaynakBaglantisi(genel.kaynak, 'Wikidata')}</dd>
              </dl>
            )}
          </section>

          <section className={KART}>
            <h2 className={BASLIK}>Siyasi yapı ve temel kurumlar</h2>
            <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
              <dt className="text-[var(--p-ink-soft)]">Yönetim biçimi</dt>
              <dd>{genel?.yonetim || '—'}</dd>
              <dt className="text-[var(--p-ink-soft)]">Devlet başkanı</dt>
              <dd>{yonetim?.devletBaskani || '—'}</dd>
              <dt className="text-[var(--p-ink-soft)]">Hükümet başkanı</dt>
              <dd>{yonetim?.hukumetBaskani || '—'}</dd>
              <dt className="text-[var(--p-ink-soft)]">Yasama organı</dt>
              <dd>{yonetim?.yasama || '—'}</dd>
              <dt className="text-[var(--p-ink-soft)]">Merkez bankası</dt>
              <dd>{yonetim?.merkezBankasi || '—'}</dd>
              <dt className="text-[var(--p-ink-soft)]">Kaynak</dt>
              <dd>{yonetim?.kaynak ? kaynakBaglantisi(yonetim.kaynak, 'Wikidata') : '—'}</dd>
            </dl>
            <p className="mt-3 text-2xs text-[var(--p-ink-soft)]">
              Bu alanlar ve ittifak/üyelik listesi Wikidata üzerinden canlı okunur. Görev ve üyelik değişikliklerinde kaynak bağlantısından doğrulayın.
            </p>
          </section>

          <section className={KART}>
            <h2 className={BASLIK}>Ekonomi</h2>
            {!ekonomi && <p className="mt-2 text-sm text-[var(--p-ink-soft)]">Ekonomi verisi bulunamadı.</p>}
            {ekonomi && (
              <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
                <dt className="text-[var(--p-ink-soft)]">GSYH</dt>
                <dd>{ekonomi.gsyh ? `${paraYaz(ekonomi.gsyh.deger)} (${ekonomi.gsyh.yil})` : '—'}</dd>
                <dt className="text-[var(--p-ink-soft)]">Enflasyon</dt>
                <dd>{ekonomi.enflasyon ? `${ekonomi.enflasyon.deger.toFixed(1)}% (${ekonomi.enflasyon.yil})` : '—'}</dd>
                <dt className="text-[var(--p-ink-soft)]">Kaynak</dt>
                <dd>{kaynakBaglantisi(ekonomi.kaynak, 'Dünya Bankası')}</dd>
              </dl>
            )}
          </section>

          <section className={KART}>
            <h2 className={BASLIK}>Dış politika ve güvenlik</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {kategoriSayilari.map(([k, s]) => (
                <span key={k} className="rounded-full border border-[var(--p-line)] px-2.5 py-1 text-2xs font-semibold">
                  {k} · {s}
                </span>
              ))}
              {kategoriSayilari.length === 0 && <span className="text-sm text-[var(--p-ink-soft)]">Veri yok.</span>}
            </div>
            <p className="mt-3 text-sm">Savunma ve güvenlik haberi: {guvenlikHaberleri.length}</p>
            <ul className="mt-1">
              {guvenlikHaberleri.slice(0, 3).map((h) => (
                <HaberSatiri key={h.id} haber={h} />
              ))}
            </ul>
          </section>

          <section className={KART}>
            <h2 className={BASLIK}>Türkiye ilişkileri</h2>
            {turkiyeHaberleri.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--p-ink-soft)]">Arşivde Türkiye bağlantılı gelişme bulunamadı.</p>
            ) : (
              <ul className="mt-1">
                {turkiyeHaberleri.slice(0, 5).map((h) => (
                  <HaberSatiri key={h.id} haber={h} />
                ))}
              </ul>
            )}
          </section>

          <section className={KART}>
            <h2 className={BASLIK}>Öne çıkan aktörler</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {aktorler.map((a) => (
                <span key={a} className="rounded-full border border-[var(--p-line)] px-2.5 py-1 text-2xs font-semibold">
                  {a}
                </span>
              ))}
              {aktorler.length === 0 && <span className="text-sm text-[var(--p-ink-soft)]">Veri yok.</span>}
            </div>
          </section>

          <section className={KART}>
            <h2 className={BASLIK}>Stratejik görünüm</h2>
            {stratejik.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--p-ink-soft)]">Veri yok.</p>
            ) : (
              <ul className="mt-1">
                {stratejik.map((h) => (
                  <HaberSatiri key={h.id} haber={h} onem />
                ))}
              </ul>
            )}
            <p className="mt-3 text-2xs text-[var(--p-ink-soft)]">
              Bu bölüm arşivdeki en yüksek önem puanlı gelişmelerden üretilir.
            </p>
          </section>

          <section className={KART}>
            <h2 className={BASLIK}>Güncel gündem</h2>
            {haberler.length === 0 && (
              <p className="mt-2 text-sm text-[var(--p-ink-soft)]">Bu ülke için arşivde henüz gelişme bulunamadı.</p>
            )}
            <ul className="mt-1">
              {haberler.slice(0, 25).map((h) => (
                <HaberSatiri key={h.id} haber={h} />
              ))}
            </ul>
          </section>
        </div>
      )}
    </AltSayfaKabugu>
  );
}
