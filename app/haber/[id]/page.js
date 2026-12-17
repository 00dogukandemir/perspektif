import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import { konuEtiketi } from '../../../lib/konular';
import { KAVRAM_SOZLUGU } from '../../../lib/kavramSozlugu';
import { ULKE_ADLARI } from '../../../lib/ulkeVerisi';
import SecilebilirHaberMetni from '../../../components/SecilebilirHaberMetni';
import Apa7KaynakcaKopyala from '../../../components/ApA7KaynakcaKopyala';

export const dynamic = 'force-dynamic';

const SERIF = { fontFamily: 'Georgia, "Times New Roman", Times, serif' };

function istemci() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  const key = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  if (!/^https?:\/\//i.test(url) || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function haberiGetir(id) {
  const sb = istemci();
  if (!sb) return null;
  const { data } = await sb.from('haberler').select('*').eq('id', id).maybeSingle();
  return data || null;
}

function tarihYaz(deger) {
  if (!deger) return '';
  const d = new Date(deger);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Istanbul',
  });
}

function aktorAdi(aktor) {
  if (!aktor) return '';
  if (typeof aktor === 'string') return aktor;
  return aktor.isim || aktor.ad || '';
}

// Metinde geçen kavramları bulur; uzun terimler önce gelir.
// Noktalama boşluğa çevrilir, böylece kelime sınırı güvenle aranır.
function metindekiKavramlar(metin) {
  const kucuk = ` ${String(metin || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')} `;
  return Object.keys(KAVRAM_SOZLUGU)
    .filter((terim) => kucuk.includes(` ${terim.toLocaleLowerCase('tr-TR')} `))
    .sort((a, b) => b.length - a.length)
    .slice(0, 10);
}

// Aynı kategorideki haberlerden aktörü ortak olanı karşılaştırma için seçer.
async function benzerHaberGetir(haber) {
  const sb = istemci();
  if (!sb || !haber?.kategori) return null;
  const { data } = await sb
    .from('haberler')
    .select('id, baslik, kilit_aktorler')
    .eq('kategori', haber.kategori)
    .neq('id', haber.id)
    .order('created_at', { ascending: false })
    .limit(12);

  const hedefAktorler = new Set(
    (haber.kilit_aktorler || [])
      .map((a) => aktorAdi(a).toLocaleLowerCase('tr-TR').trim())
      .filter(Boolean)
  );
  if (hedefAktorler.size === 0) return (data || [])[0] || null;

  let enIyi = null;
  let enIyiPuan = 0;
  for (const satir of data || []) {
    const puan = (satir.kilit_aktorler || []).reduce((toplam, a) => {
      const ad = String(a).split('(').at(0).trim().toLocaleLowerCase('tr-TR');
      return toplam + (hedefAktorler.has(ad) ? 1 : 0);
    }, 0);
    if (puan > enIyiPuan) {
      enIyi = satir;
      enIyiPuan = puan;
    }
  }
  return enIyi;
}

function aktorlerMetni(haber) {
  return (haber.kilit_aktorler || []).map((a) => aktorAdi(a)).join(' ');
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const haber = await haberiGetir(id);
  if (!haber) return { title: 'Haber bulunamadı — PERSPEKTİF' };
  return {
    title: `${haber.baslik} — PERSPEKTİF`,
    description: haber.net_bilgi || undefined,
    alternates: { canonical: `/haber/${haber.id}` },
    openGraph: {
      title: haber.baslik,
      description: haber.net_bilgi || undefined,
      type: 'article',
    },
  };
}

export default async function HaberSayfasi({ params, searchParams, modal = false }) {
  const [{ id }, aramaParametreleri] = await Promise.all([
    Promise.resolve(params || {}),
    Promise.resolve(searchParams || {}),
  ]);
  const kaynakSayfa = typeof aramaParametreleri.from === 'string' ? aramaParametreleri.from : '';
  const geriDonHref = kaynakSayfa.startsWith('/') && !kaynakSayfa.startsWith('//') ? kaynakSayfa : '/';
  const haber = await haberiGetir(id);
  if (!haber) notFound();

  const etkiler = Array.isArray(haber.olasi_etkiler) ? haber.olasi_etkiler.filter((x) => x && String(x).trim().length >= 25 && !/^(yok|belirtilmemiş|etkisi olabilir)$/i.test(String(x).trim())) : [];
  const aktorler = Array.isArray(haber.kilit_aktorler) ? haber.kilit_aktorler : [];
  const ulkeler = ULKE_ADLARI.filter((ad) =>
    `${haber.baslik || ''} ${haber.net_bilgi || ''} ${haber.arka_plan || ''} ${aktorlerMetni(haber)}`
      .toLocaleLowerCase('tr-TR')
      .includes(ad.toLocaleLowerCase('tr-TR'))
  );
  const kavramlar = metindekiKavramlar(
    `${haber.baslik || ''} ${haber.net_bilgi || ''} ${haber.arka_plan || ''}`
  );
  const karsilastirilacak = await benzerHaberGetir(haber);
  const tezler = haber.karsit_tezler || {};
  const tezListesi = [
    { ad: 'Batı Okuması', metin: tezler.bati_okumasi },
    { ad: 'Bölgesel Okuma', metin: tezler.bolgesel_okuma },
    { ad: 'Kör Nokta', metin: tezler.kor_nokta },
  ].filter((t) => t.metin);
  const bosEtkiMi = (v) => !v || /^(yok|belirtilmemiş|belirtilmedi|somut etki bulunmuyor|doğrudan etki yok)$/i.test(String(v).trim());
  const etki = {
    ...(bosEtkiMi(haber.somut_etki?.turkiye_etkisi) ? {} : { turkiye_etkisi: haber.somut_etki.turkiye_etkisi }),
    ...(bosEtkiMi(haber.somut_etki?.cuzdan_etkisi) ? {} : { cuzdan_etkisi: haber.somut_etki.cuzdan_etkisi }),
    kazananlar: Array.isArray(haber.somut_etki?.kazananlar) ? haber.somut_etki.kazananlar.filter((x) => !bosEtkiMi(x)) : [],
    kaybedenler: Array.isArray(haber.somut_etki?.kaybedenler) ? haber.somut_etki.kaybedenler.filter((x) => !bosEtkiMi(x)) : [],
  };
  const kazananlar = etki.kazananlar;
  const kaybedenler = etki.kaybedenler;
  const ongoru = haber.ongoruler || {};
  const uzmanGorusleri = Array.isArray(haber.uzman_gorusleri) ? haber.uzman_gorusleri : [];
  const cokluPerspektif = Array.isArray(haber.coklu_perspektif) ? haber.coklu_perspektif : [];
  const paragraflar = String(haber.arka_plan || '')
    .split('\n\n')
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className={`${modal ? "min-h-0" : "min-h-screen"} bg-[var(--p-bg)] text-[var(--p-ink)] font-sans antialiased`}>
      {!modal && (
        <header className="sticky top-0 z-30 border-b border-[var(--p-line)] bg-[var(--p-header)]/95 backdrop-blur-md">
          <div className="mx-auto flex h-12 max-w-3xl items-center justify-between gap-3 px-3 sm:px-4">
            <Link href="/" style={SERIF} className="text-[15px] font-bold tracking-tight sm:text-base">
              PERSPEKTİF<span className="text-amber-500">365</span>
            </Link>
            <Link
              href={geriDonHref}
              className="rounded-xl border border-[var(--p-line)] px-3 py-1.5 text-xs font-bold text-[var(--p-ink)] transition hover:bg-slate-500/10"
            >
              {kaynakSayfa === '/takip-akis' ? 'Kişisel Akışa Dön' : 'Bültene Dön'}
            </Link>
          </div>
        </header>
  
      )}

      <SecilebilirHaberMetni haberId={haber.id} haberBasligi={haber.baslik} kaynakUrl={haber.kaynak_url} yayinTarihi={haber.created_at}>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--p-ink-soft)]">
          {haber.kategori && (
            <span className="rounded-md border border-[var(--p-line)] bg-[var(--p-surface)] px-2 py-0.5">
              {konuEtiketi(haber)}
            </span>
          )}
          {tarihYaz(haber.created_at) && <span>{tarihYaz(haber.created_at)}</span>}
          {(haber.onem_puani || 0) >= 9 && <span className="rounded-md bg-amber-400 px-2 py-0.5 font-bold text-slate-950">Kritik</span>}
          {cokluPerspektif.length > 1 && <span className="rounded-md border border-[var(--p-line)] px-2 py-0.5">Çoklu Perspektif</span>}
        </div>

        <h1 style={SERIF} className="mb-4 text-2xl font-bold leading-snug sm:text-3xl">
          {haber.baslik}
        </h1>

        {(haber.net_bilgi || paragraflar.length > 0) && (
          <div>
            {haber.net_bilgi && <p style={SERIF} className="mb-6 border-l-2 border-[var(--p-line)] pl-4 text-[15px] italic leading-relaxed">{haber.net_bilgi}</p>}
            {paragraflar.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">Analiz & Jeopolitik Arka Plan</h2>
                {paragraflar.map((p, i) => <p key={i} className="text-[15px] leading-[1.8]">{p}</p>)}
              </section>
            )}
          </div>
        )}

        {uzmanGorusleri.length > 0 && (
          <section className="mt-8 space-y-3">
            <h2 className="text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">Uzman Görüşleri</h2>
            {uzmanGorusleri.map((g, i) => (
              <article key={g.kaynak_url || i} className="rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-4">
                <div className="flex flex-wrap items-center gap-2"><strong className="text-sm">{g.uzman_adi}</strong>{g.unvan && <span className="text-xs text-[var(--p-ink-soft)]">{g.unvan}</span>}</div>
                {(g.kurum || g.uzmanlik_alani) && <p className="mt-1 text-xs text-[var(--p-ink-soft)]">{[g.kurum, g.uzmanlik_alani].filter(Boolean).join(' · ')}</p>}
                <p className="mt-3 text-sm2 leading-relaxed">{g.degerlendirme}</p>
                {g.dogrudan_alinti && <blockquote className="mt-3 border-l-2 border-amber-400 pl-3 text-sm italic leading-relaxed">“{g.dogrudan_alinti}”</blockquote>}
                <a href={g.kaynak_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex text-xs font-semibold text-amber-600 hover:underline">{g.kaynak_adi || 'Uzman açıklamasının kaynağı'} ↗</a>
              </article>
            ))}
          </section>
        )}

        {cokluPerspektif.length > 1 && (
          <section className="mt-8 space-y-3">
            <h2 className="text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">Çoklu Perspektif</h2>
            <p className="text-xs leading-relaxed text-[var(--p-ink-soft)]">Aynı gelişmeyi farklı bağımsız yayın organlarının nasıl çerçevelediği.</p>
            {cokluPerspektif.map((p, i) => (
              <article key={p.kaynak_url || i} className="rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-4">
                <strong className="text-xs">{p.kaynak_adi}</strong>
                <p className="mt-2 text-sm2 leading-relaxed">{p.yaklasim}</p>
                {p.öne_cikardigi_nokta && <p className="mt-2 text-xs leading-relaxed text-[var(--p-ink-soft)]"><strong>Öne çıkardığı nokta:</strong> {p.öne_cikardigi_nokta}</p>}
                <a href={p.kaynak_url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex text-xs font-semibold text-amber-600 hover:underline">Haberi incele ↗</a>
              </article>
            ))}
          </section>
        )}

        {tezListesi.length > 0 && (
          <section className="mt-8 space-y-3">
            <h2 className="text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
              Analitik Okumalar
            </h2>
            {tezListesi.map((t) => (
              <div
                key={t.ad}
                className="rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-4"
              >
                <span className="block text-2xs font-bold uppercase tracking-wider text-[var(--p-ink-soft)]">
                  {t.ad}
                </span>
                <p className="mt-1 text-sm2 leading-relaxed">{t.metin}</p>
              </div>
            ))}
          </section>
        )}

        {(etki.turkiye_etkisi || etki.cuzdan_etkisi || kazananlar.length > 0 || kaybedenler.length > 0) && (
          <section className="mt-8 space-y-2">
            <h2 className="text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
              Somut Etki
            </h2>
            {etki.turkiye_etkisi && (
              <p className="text-sm2 leading-relaxed">
                <strong>Türkiye etkisi:</strong> {etki.turkiye_etkisi}
              </p>
            )}
            {etki.cuzdan_etkisi && (
              <p className="text-sm2 leading-relaxed">
                <strong>Cüzdan etkisi:</strong> {etki.cuzdan_etkisi}
              </p>
            )}
            {(kazananlar.length > 0 || kaybedenler.length > 0) && (
              <div className="grid gap-3 pt-1 sm:grid-cols-2">
                {kazananlar.length > 0 && (
                  <div>
                    <span className="text-2xs font-bold uppercase tracking-wider text-emerald-700">
                      Kazananlar
                    </span>
                    <ul className="mt-1 space-y-1 text-xs leading-relaxed">
                      {kazananlar.map((k, i) => (
                        <li key={i}>{k}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {kaybedenler.length > 0 && (
                  <div>
                    <span className="text-2xs font-bold uppercase tracking-wider text-rose-700">
                      Kaybedenler
                    </span>
                    <ul className="mt-1 space-y-1 text-xs leading-relaxed">
                      {kaybedenler.map((k, i) => (
                        <li key={i}>{k}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {ongoru.tahmin && (
          <section className="mt-8 rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-4">
            <h2 className="mb-1 text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
              30 Günlük Öngörü
            </h2>
            <p className="text-sm2 leading-relaxed">{ongoru.tahmin}</p>
            {(ongoru.olasilik != null || ongoru.hedef_tarih) && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {ongoru.olasilik != null && <div className="rounded-xl bg-[var(--p-surface-2)] p-3"><span className="block text-2xs text-[var(--p-ink-soft)]">Başlangıç olasılığı</span><strong className="mt-1 block text-base">%{ongoru.olasilik}</strong></div>}
                {ongoru.hedef_tarih && <div className="rounded-xl bg-[var(--p-surface-2)] p-3"><span className="block text-2xs text-[var(--p-ink-soft)]">Hedef tarih</span><strong className="mt-1 block text-sm">{tarihYaz(ongoru.hedef_tarih)}</strong></div>}
              </div>
            )}
            {ongoru.olculebilir_gosterge && <p className="mt-2 text-sm2 leading-relaxed"><strong>İzlenecek gösterge:</strong> {ongoru.olculebilir_gosterge}</p>}
            {ongoru.tetikleyici && <p className="mt-2 text-xs leading-relaxed text-[var(--p-ink-soft)]"><strong>Senaryoyu değiştirebilecek gelişme:</strong> {ongoru.tetikleyici}</p>}
            {ongoru.durum && ongoru.durum !== 'bekliyor' && (
              <p className="mt-2 text-xs text-[var(--p-ink-soft)]">
                Durum: <strong>{ongoru.durum}</strong>
                {ongoru.kanit ? ` — ${ongoru.kanit}` : ''}
              </p>
            )}
          </section>
        )}

        {etkiler.length > 0 && (
          <section className="mt-8 space-y-2">
            <h2 className="text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
              Stratejik Yansımalar
            </h2>
            <ul className="space-y-1.5 text-sm2 leading-relaxed">
              {etkiler.map((e, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="font-bold text-[var(--p-ink-soft)]">—</span>
                  <span>{e}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {aktorler.length > 0 && (
          <section className="mt-8 space-y-2">
            <h2 className="text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
              Kilit Aktörler
            </h2>
            <div className="flex flex-wrap gap-2">
              {aktorler.map((a, i) => {
                const ad = aktorAdi(a);
                if (!ad) return null;
                return (
                  <span
                    key={i}
                    className="rounded-full border border-[var(--p-line)] bg-[var(--p-surface)] px-2.5 py-1 text-xs font-semibold"
                  >
                    {ad}
                  </span>
                );
              })}
            </div>
          </section>
        )}

        <section className="mt-8 space-y-3 rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-4">
          <h2 className="text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
            İlgili Bağlantılar
          </h2>

          <div className="flex flex-wrap gap-2">
            <Link
              href={`/karsilastir-haber?a=${encodeURIComponent(haber.id)}`}
              className="rounded-full border border-[var(--p-line)] px-2.5 py-1 text-xs font-semibold transition hover:bg-slate-500/10"
            >
              Karşılaştırılacak makale seç
            </Link>
          </div>

          {ulkeler.length > 0 && (
              <div>
                <span className="block text-2xs font-bold uppercase tracking-wider text-[var(--p-ink-soft)]">
                  Ülke profilleri
                </span>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {ulkeler.map((ad) => (
                    <Link
                      key={ad}
                      href={`/ulke/${encodeURIComponent(ad)}`}
                      className="rounded-full border border-[var(--p-line)] px-2.5 py-1 text-xs font-semibold transition hover:bg-slate-500/10"
                    >
                      {ad}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {kavramlar.length > 0 && (
              <div>
                <span className="block text-2xs font-bold uppercase tracking-wider text-[var(--p-ink-soft)]">
                  Kavram sözlüğü
                </span>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {kavramlar.map((terim) => (
                    <Link
                      key={terim}
                      href={`/kavramlar?kavram=${encodeURIComponent(terim)}`}
                      className="rounded-full border border-[var(--p-line)] px-2.5 py-1 text-xs font-semibold transition hover:bg-slate-500/10"
                    >
                      {terim}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div>
              <span className="block text-2xs font-bold uppercase tracking-wider text-[var(--p-ink-soft)]">
                Politika analizi
              </span>
              <Link
                href={`/politika-analizi?haber=${encodeURIComponent(haber.id)}`}
                className="mt-1.5 inline-flex text-xs font-semibold underline underline-offset-4"
              >
                Bu haberin karar analizini aç
              </Link>
            </div>

            {karsilastirilacak && (
              <div>
                <span className="block text-2xs font-bold uppercase tracking-wider text-[var(--p-ink-soft)]">
                  Makale karşılaştırması
                </span>
                <Link
                  href={`/karsilastir-haber?a=${encodeURIComponent(haber.id)}&b=${encodeURIComponent(karsilastirilacak.id)}`}
                  className="mt-1.5 inline-flex text-xs font-semibold underline underline-offset-4"
                >
                  “{karsilastirilacak.baslik}” ile karşılaştır
                </Link>
              </div>
            )}
        </section>

        {haber.kaynak_url && (
          <div className="mt-8 border-t border-[var(--p-line)] pt-4">
            <a
              href={haber.kaynak_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold underline underline-offset-4"
            >
              Orijinal Kaynak
            </a>
            <Apa7KaynakcaKopyala
              baslik={haber.baslik}
              url={haber.kaynak_url}
              tarih={haber.yayin_tarihi || haber.created_at}
              yayin={haber.kaynak_adi}
            />
          </div>
        )}

        <div className="mt-8 border-t border-[var(--p-line)] pt-4">
          <Link
            href={`/?haber=${haber.id}`}
            className="inline-flex rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-700"
          >
            PERSPEKTİF'te aç — yorumlar ve uzman şerhleri
          </Link>
        </div>

        <p className="mt-10 text-xs text-[var(--p-ink-soft)]">
          Bu dosya PERSPEKTİF bülteninde yayınlandı.
        </p>
      </main>
      </SecilebilirHaberMetni>
    </div>
  );
}
