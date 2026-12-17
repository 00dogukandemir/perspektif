'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';
import AltSayfaKabugu from '../../components/AltSayfaKabugu';

function indirJson(dosyaAdi, veri) {
  const blob = new Blob([JSON.stringify(veri, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = dosyaAdi;
  a.click();
  URL.revokeObjectURL(url);
}

function oku(anahtar) {
  try {
    return JSON.parse(localStorage.getItem(anahtar) || '[]');
  } catch {
    return [];
  }
}

function HaberSatiri({ haber, okundu }) {
  return (
    <li className="border-b border-[var(--p-line)] last:border-b-0">
      <Link href={`/haber/${haber.id}`} className="block py-2.5 transition hover:opacity-80">
        <span className="block text-2xs text-[var(--p-ink-soft)]">
          {haber.kategori}
          {okundu ? ' · okundu' : ''}
        </span>
        <span className="mt-0.5 block text-sm font-semibold leading-snug">{haber.baslik}</span>
        {haber.net_bilgi && (
          <span className="mt-1 block text-sm leading-relaxed text-[var(--p-ink-soft)]">{haber.net_bilgi}</span>
        )}
      </Link>
    </li>
  );
}

export default function BenimGundemimSayfasi() {
  const [haberler, setHaberler] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [disaAktariliyor, setDisaAktariliyor] = useState(false);

  const konular = oku('perspektif_onboarding_konular');
  const aktorler = oku('perspektif_takip_aktorler');
  const okunanlar = new Set(oku('perspektif_okunanlar').map(String));

  useEffect(() => {
    let aktif = true;
    async function yukle() {
      setYukleniyor(true);
      const { data } = await supabase
        .from('haberler')
        .select('id, kategori, konu_ekseni, baslik, net_bilgi, kilit_aktorler, onem_puani, created_at')
        .gte('onem_puani', 7)
        .order('created_at', { ascending: false })
        .limit(300);

      if (!aktif) return;
      setHaberler(data || []);
      setYukleniyor(false);
    }
    yukle();
    return () => {
      aktif = false;
    };
  }, []);

  const ilgiVar = konular.length > 0 || aktorler.length > 0;

  const kisisel = haberler.filter((h) => {
    const konuEslesme = konular.includes(h.konu_ekseni) || konular.includes(h.kategori);
    const aktorEslesme = aktorler.some((a) =>
      (h.kilit_aktorler || []).some((k) => String(k).toLowerCase().includes(String(a).toLowerCase()))
    );
    return konuEslesme || aktorEslesme;
  });

  const genel = haberler
    .filter((h) => !kisisel.some((k) => String(k.id) === String(h.id)))
    .sort((a, b) => (b.onem_puani || 0) - (a.onem_puani || 0))
    .slice(0, 12);

  async function notlariDisaAktar() {
    setDisaAktariliyor(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      const userId = session?.user?.id;
      if (!token || !userId) {
        alert('Dışa aktarmak için giriş yapın.');
        return;
      }
      // Kişisel notlar oturum kontrollü rotadan gelir.
      const res = await fetch('/api/kayitlarim', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const sonuc = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(sonuc.error || 'Kayıtlar okunamadı.');
      const kayitlar = (sonuc.kayitlar || []).map((k) => ({
        haber_id: k.haber_id,
        kisisel_not: k.kisisel_not,
        alinti_metni: k.alinti_metni,
        klasor: k.klasor,
        herkese_acik: k.herkese_acik,
        updated_at: k.updated_at,
      }));
      indirJson('perspektif-notlar.json', kayitlar);
    } catch (err) {
      alert('Dışa aktarma başarısız: ' + (err?.message || err));
    } finally {
      setDisaAktariliyor(false);
    }
  }

  return (
    <AltSayfaKabugu
      baslik="Benim Gündemim"
      aciklama="Takip ettiğiniz konulara ve aktörlere göre kişiselleştirilmiş gelişmeler. Başlığa dokununca haber açılır."
    >
      <button
        type="button"
        onClick={notlariDisaAktar}
        disabled={disaAktariliyor}
        className="rounded-xl border border-[var(--p-line)] px-3 py-1.5 text-xs font-semibold transition hover:bg-slate-500/10 disabled:opacity-50"
      >
        {disaAktariliyor ? 'Dışa aktarılıyor…' : 'Kişisel notları dışa aktar (JSON)'}
      </button>

      {yukleniyor && <p className="mt-4 text-sm text-[var(--p-ink-soft)]">Yükleniyor…</p>}

      {!yukleniyor && !ilgiVar && (
        <p className="mt-4 text-sm text-[var(--p-ink-soft)]">
          Henüz ilgi alanı seçmediniz. Ana sayfadaki onboarding veya profil ekranından konu ve aktör seçin.
        </p>
      )}

      {!yukleniyor && ilgiVar && (
        <div className="mt-5 space-y-6">
          <section className="rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-4">
            <h2 className="text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
              İlgi alanlarıma göre
            </h2>
            {kisisel.length === 0 && (
              <p className="mt-2 text-sm text-[var(--p-ink-soft)]">Bu ilgi alanlarına uygun yeni gelişme bulunamadı.</p>
            )}
            <ul className="mt-1">
              {kisisel.slice(0, 20).map((h) => (
                <HaberSatiri key={h.id} haber={h} okundu={okunanlar.has(String(h.id))} />
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-4">
            <h2 className="text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
              Genel gündemde kaçırmamam gerekenler
            </h2>
            <ul className="mt-1">
              {genel.map((h) => (
                <HaberSatiri key={h.id} haber={h} />
              ))}
            </ul>
          </section>
        </div>
      )}
    </AltSayfaKabugu>
  );
}
