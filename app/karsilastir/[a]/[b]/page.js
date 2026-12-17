'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '../../../../lib/supabase';
import AltSayfaKabugu from '../../../../components/AltSayfaKabugu';
import {
  ulkeGenelVerisi,
  ulkeEkonomiVerisi,
  ulkeGostergeleri,
  ulkeIttifaklari,
  sayiYaz,
  paraYaz,
} from '../../../../lib/ulkeVerisi';

const KART = 'rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-4';
const BASLIK = 'text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]';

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

// İttifak listesi önce canlı Wikidata verisinden okunur. Canlı veri yoksa
// sabit yedek liste kullanılır ve bu durum açıkça yazılır.
function ittifakYaz(genel, ad) {
  const canli = Array.isArray(genel?.ittifaklar) ? genel.ittifaklar.filter(Boolean) : [];
  if (canli.length > 0) return canli.join(', ');
  const sabit = ulkeIttifaklari(ad);
  return sabit.length > 0 ? `${sabit.join(', ')} (sabit yedek)` : '—';
}

function yuzde(v) {
  if (!v) return '—';
  return `${Number(v.deger).toFixed(1)}% (${v.yil})`;
}

function satir(etiket, aDeger, bDeger) {
  return (
    <tr className="border-b border-[var(--p-line)] last:border-b-0">
      <th className="py-2 pr-3 text-left align-top font-medium text-[var(--p-ink-soft)]">{etiket}</th>
      <td className="py-2 pr-3 align-top">{aDeger}</td>
      <td className="py-2 align-top">{bDeger}</td>
    </tr>
  );
}

// Arşivdeki başlıklar tıklanabilir; haber eksik sayfaya gidilmez.
function HaberSatiri({ haber }) {
  return (
    <li className="border-b border-[var(--p-line)] last:border-b-0">
      <Link href={`/haber/${haber.id}`} className="block py-2 transition hover:opacity-80">
        <span className="block text-sm font-semibold leading-snug">{haber.baslik}</span>
        <span className="mt-0.5 block text-2xs text-[var(--p-ink-soft)]">
          {haber.kategori || 'Arşiv'}
          {haber.created_at ? ` · ${new Date(haber.created_at).toLocaleDateString('tr-TR')}` : ''}
        </span>
      </Link>
    </li>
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
        .gte('onem_puani', 7)
        .order('created_at', { ascending: false })
        .limit(400);
      if (!aktif) return;
      setTumHaberler(data || []);

      const [gA, gB] = await Promise.allSettled([ulkeGenelVerisi(a), ulkeGenelVerisi(b)]);
      if (!aktif) return;
      const veriA = gA.status === 'fulfilled' ? gA.value : null;
      const veriB = gB.status === 'fulfilled' ? gB.value : null;
      setGenelA(veriA);
      setGenelB(veriB);
      if (!veriA && !veriB) setVeriHatasi('Canlı ülke verisi şu an alınamadı. Arşiv karşılaştırması aşağıda.');

      const [eA, eB, sA, sB] = await Promise.all([
        veriA?.cca3 ? ulkeEkonomiVerisi(veriA.cca3).catch(() => null) : null,
        veriB?.cca3 ? ulkeEkonomiVerisi(veriB.cca3).catch(() => null) : null,
        veriA?.cca3 ? ulkeGostergeleri(veriA.cca3).catch(() => null) : null,
        veriB?.cca3 ? ulkeGostergeleri(veriB.cca3).catch(() => null) : null,
      ]);
      if (!aktif) return;
      setEkonomiA(eA);
      setEkonomiB(eB);
      setGostergelerA(sA);
      setGostergelerB(sB);
      setYukleniyor(false);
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
    <AltSayfaKabugu
      baslik={`${a} ve ${b} Karşılaştırması`}
      aciklama="Canlı ülke verileri, Dünya Bankası göstergeleri ve PERSPEKTİF arşivi birlikte gösterilir."
      genis
    >
      {yukleniyor && <p className="text-sm text-[var(--p-ink-soft)]">Yükleniyor…</p>}
      {veriHatasi && (
        <p className="mb-4 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs">{veriHatasi}</p>
      )}

      {!yukleniyor && (
        <div className="space-y-5">
          <section className={`${KART} overflow-x-auto`}>
            <h2 className={BASLIK}>Temel göstergeler</h2>
            <table className="mt-3 w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--p-line)]">
                  <th className="py-2 pr-3 text-left font-medium text-[var(--p-ink-soft)]">Alan</th>
                  <th className="py-2 pr-3 text-left">{a}</th>
                  <th className="py-2 text-left">{b}</th>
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
                {satir('İttifaklar', ittifakYaz(genelA, a), ittifakYaz(genelB, b))}
                {satir('Arşivdeki gelişme sayısı', haberlerA.length, haberlerB.length)}
                {satir('Ortak haber sayısı', ortakHaber.length, ortakHaber.length)}
              </tbody>
            </table>
            <p className="mt-3 text-2xs text-[var(--p-ink-soft)]">
              Kaynaklar: Wikidata, Dünya Bankası. Her göstergenin yılı parantez içinde yazılır.
              İttifak bilgisi Wikidata'dan canlı okunur; canlı veri yoksa sabit yedek liste kullanılır ve
              bu durum listede belirtilir. Güncel üyelik için resmî kaynakları doğrulayın.
            </p>
          </section>

          <section className={KART}>
            <h2 className={BASLIK}>Son dönem ilişkilerinin seyri</h2>
            {ortakHaber.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--p-ink-soft)]">Arşivde iki ülkeyi birlikte anan haber bulunamadı.</p>
            ) : (
              <ul className="mt-1">
                {ortakHaber.slice(0, 8).map((h) => (
                  <HaberSatiri key={h.id} haber={h} />
                ))}
              </ul>
            )}
          </section>

          <div className="grid gap-4 md:grid-cols-2">
            {[{ ad: a, haberler: haberlerA }, { ad: b, haberler: haberlerB }].map((blok) => (
              <section key={blok.ad} className={KART}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-bold">{blok.ad}</h2>
                  <Link
                    href={`/ulke/${encodeURIComponent(blok.ad)}`}
                    className="text-2xs font-semibold underline underline-offset-4"
                  >
                    Profili aç
                  </Link>
                </div>
                <p className="mt-1 text-2xs text-[var(--p-ink-soft)]">İlgili gelişme: {blok.haberler.length}</p>

                <h3 className={`mt-3 ${BASLIK}`}>Öne çıkan aktörler</h3>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {aktorleriCikar(blok.haberler).map((aktor) => (
                    <span key={aktor} className="rounded-full border border-[var(--p-line)] px-2 py-0.5 text-2xs font-semibold">
                      {aktor}
                    </span>
                  ))}
                </div>

                <h3 className={`mt-3 ${BASLIK}`}>Son gelişmeler</h3>
                <ul className="mt-1">
                  {blok.haberler.slice(0, 10).map((h) => (
                    <HaberSatiri key={h.id} haber={h} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      )}
    </AltSayfaKabugu>
  );
}
