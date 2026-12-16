'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import AltSayfaKabugu from '../../components/AltSayfaKabugu';

const HATIRLATMA_ANAHTARI = 'perspektif_takvim_hatirlatmalari';

const AY_ADLARI = {
  ocak: 0, subat: 1, şubat: 1, mart: 2, nisan: 3, mayis: 4, mayıs: 4,
  haziran: 5, temmuz: 6, agustos: 7, ağustos: 7, eylul: 8, eylül: 8,
  ekim: 9, kasim: 10, kasım: 10, aralik: 11, aralık: 11,
};

function olayTarihiBul(olay) {
  const ham = String(olay?.tarih || olay?.gun || '').trim();
  if (!ham) return null;
  const iso = new Date(ham);
  if (!Number.isNaN(iso.getTime())) return iso;
  const sayisal = ham.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (sayisal) return new Date(Number(sayisal[3]), Number(sayisal[2]) - 1, Number(sayisal[1]), 12, 0, 0);
  const bugun = new Date();
  if (/^bug[uü]n$/i.test(ham)) return new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate(), 12);
  if (/^yar[iı]n$/i.test(ham)) return new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate() + 1, 12);
  if (/^d[uü]n$/i.test(ham)) return new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate() - 1, 12);
  const eslesme = ham.toLocaleLowerCase('tr-TR').match(/(\d{1,2})\s+([\p{L}]+)(?:\s+(\d{4}))?/u);
  if (!eslesme) return null;
  const ay = AY_ADLARI[eslesme[2]];
  if (ay == null) return null;
  const yil = Number(eslesme[3]) || new Date().getFullYear();
  return new Date(yil, ay, Number(eslesme[1]), 12, 0, 0);
}

function olayGerceklesmisMi(olay) {
  if (olay?.gerceklesti === true || ['gerceklesti', 'gerçekleşti', 'tamamlandi', 'tamamlandı', 'completed'].includes(String(olay?.durum || '').toLocaleLowerCase('tr-TR'))) return true;
  const tarih = olayTarihiBul(olay);
  if (!tarih) return false;
  const bugun = new Date();
  const bugunBaslangic = new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate());
  return tarih < bugunBaslangic;
}

function olayAnahtari(t, i) {
  return `${t.gun || ''}|${t.olay || ''}|${i}`;
}

export default function TakvimSayfasi() {
  const [takvim, setTakvim] = useState([]);
  const [baslik, setBaslik] = useState('');
  const [yukleniyor, setYukleniyor] = useState(true);
  const [hatirlatmalar, setHatirlatmalar] = useState([]);

  useEffect(() => {
    try {
      const kayit = JSON.parse(localStorage.getItem(HATIRLATMA_ANAHTARI) || '[]');
      if (Array.isArray(kayit)) setHatirlatmalar(kayit);
    } catch {}
  }, []);

  useEffect(() => {
    let aktif = true;
    async function yukle() {
      setYukleniyor(true);
      const { data } = await supabase
        .from('haftalik_analiz')
        .select('hafta_basligi, takvim, created_at')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!aktif) return;
      setBaslik(data?.hafta_basligi || '');
      const liste = Array.isArray(data?.takvim) ? data.takvim : [];
      setTakvim(liste);
      const gecmisAnahtarlar = new Set(liste.map((t, i) => olayGerceklesmisMi(t) ? olayAnahtari(t, i) : null).filter(Boolean));
      setHatirlatmalar((onceki) => {
        const yeni = onceki.filter((anahtar) => !gecmisAnahtarlar.has(anahtar));
        try { localStorage.setItem(HATIRLATMA_ANAHTARI, JSON.stringify(yeni)); } catch {}
        return yeni;
      });
      setYukleniyor(false);
    }
    yukle();
    return () => {
      aktif = false;
    };
  }, []);

  function hatirlatDegistir(anahtar) {
    setHatirlatmalar((onceki) => {
      const yeni = onceki.includes(anahtar)
        ? onceki.filter((x) => x !== anahtar)
        : [...onceki, anahtar];
      try {
        localStorage.setItem(HATIRLATMA_ANAHTARI, JSON.stringify(yeni));
      } catch {}
      return yeni;
    });
  }

  const gerceklesenler = takvim.map((t, i) => ({ olay: t, index: i })).filter((x) => olayGerceklesmisMi(x.olay));
  const gelecektekiler = takvim.map((t, i) => ({ olay: t, index: i })).filter((x) => !olayGerceklesmisMi(x.olay));
  const resmi = gelecektekiler.filter((x) => x.olay.tur === 'resmi');
  const tahmini = gelecektekiler.filter((x) => x.olay.tur !== 'resmi');

  function olayKarti(t, i, resmiMi, tamamlandi = false) {
    const anahtar = olayAnahtari(t, i);
    const hatirlatiyor = !tamamlandi && hatirlatmalar.includes(anahtar);
    return (
      <li key={anahtar} className="rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-3.5">
        <div className="flex items-center gap-2">
          <span className="text-2xs font-bold text-[var(--p-ink-soft)]">{t.gun}</span>
          <span
            className={`rounded-full px-2 py-0.5 text-2xs font-bold ${
              resmiMi ? 'bg-amber-100 text-amber-600' : 'bg-amber-100 text-amber-600'
            }`}
          >
            {resmiMi ? 'Resmî' : 'Tahmini'}
          </span>
        </div>
        <div className="mt-1 text-sm font-semibold leading-snug">{t.olay}</div>
        {t.kaynak && <div className="mt-1 text-2xs text-[var(--p-ink-soft)]">Kaynak: {t.kaynak}</div>}
        <button
          type="button"
          onClick={() => !tamamlandi && hatirlatDegistir(anahtar)}
          disabled={tamamlandi}
          className={`mt-2 rounded-lg border border-[var(--p-line)] px-2 py-1 text-2xs font-semibold transition hover:bg-slate-500/10 disabled:cursor-not-allowed disabled:opacity-50 ${
            hatirlatiyor ? 'text-amber-600' : ''
          }`}
        >
          {tamamlandi ? 'Etkinlik gerçekleşti' : hatirlatiyor ? 'Hatırlatmayı kaldır' : 'Hatırlat'}
        </button>
      </li>
    );
  }

  return (
    <AltSayfaKabugu
      baslik="Gündem Takvimi"
      aciklama="Gündem Takvimi, önümüzdeki günlerde yaşanması beklenen siyasi, ekonomik ve diplomatik gelişmeleri tek yerde toplar. Resmî etkinlikler tarihi kurumlarca açıklanmış programları; tahmini etkinlikler ise mevcut verilerden hareketle öngörülen olası tarihleri gösterir. Hatırlatma kurduğunda bu tarayıcıda saklanır. Tarihi geçen etkinlikler otomatik olarak Gerçekleşenler bölümüne taşınır."
    >
      {baslik && <p className="mb-3 text-sm font-semibold text-[var(--p-ink-soft)]">{baslik}</p>}
      {yukleniyor && <p className="text-sm text-[var(--p-ink-soft)]">Yükleniyor…</p>}
      {!yukleniyor && takvim.length === 0 && (
        <p className="text-sm text-[var(--p-ink-soft)]">Bu hafta için takvim verisi bulunamadı.</p>
      )}

      {!yukleniyor && takvim.length > 0 && (
        <div className="space-y-6">
          {resmi.length > 0 && (
            <section>
              <h2 className="mb-2 text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
                Resmî etkinlikler
              </h2>
              <ul className="space-y-2">{resmi.map((x) => olayKarti(x.olay, x.index, true))}</ul>
            </section>
          )}

          {tahmini.length > 0 && (
            <section>
              <h2 className="mb-2 text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
                Tahmini etkinlikler
              </h2>
              <ul className="space-y-2">{tahmini.map((x) => olayKarti(x.olay, x.index, false))}</ul>
            </section>
          )}

          {gerceklesenler.length > 0 && (
            <section>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">Gerçekleşenler</h2>
                <span className="text-2xs text-[var(--p-ink-soft)]">{gerceklesenler.length} etkinlik</span>
              </div>
              <ul className="space-y-2">{gerceklesenler.map((x) => olayKarti(x.olay, x.index, x.olay.tur === 'resmi', true))}</ul>
            </section>
          )}
        </div>
      )}
    </AltSayfaKabugu>
  );
}
