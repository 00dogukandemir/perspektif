'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  GraduationCap,
  Building2,
  Users,
  Award,
  ArrowUpRight,
} from 'lucide-react';
import { akademisyenMiKontrol } from './ProfilVeSerhModulu';

function KisiSatiri({ kisi, koyuTema, takipEdiyor, istekGonderildi, takipSayisi, onProfil, onTakip, kendisiMi }) {
  const basHarfler = (kisi.ad_soyad || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p.at(0))
    .join('')
    .toLocaleUpperCase('tr-TR');

  return (
    <div
      className={`p-4 rounded-xl border flex items-start gap-3 ${
        koyuTema ? 'bg-[#181C25] border-slate-800' : 'bg-white border-slate-200'
      }`}
    >
      <div
        className={`w-10 h-10 rounded-xl shrink-0 flex items-center justify-center text-xs font-bold ${
          kisi.akademisyen
            ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
            : koyuTema
            ? 'bg-slate-800 text-slate-300 border border-slate-700'
            : 'bg-slate-100 text-slate-600 border border-slate-200'
        }`}
      >
        {basHarfler}
      </div>

      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {kisi.unvan && (
            <span className="px-1.5 py-0.5 rounded text-2xs font-bold bg-amber-400/15 text-amber-300 border border-amber-400/20">
              {kisi.unvan}
            </span>
          )}
          <button
            type="button"
            onClick={() => onProfil(kisi.id)}
            className={`text-sm font-bold truncate hover:underline underline-offset-2 ${
              koyuTema ? 'text-white' : 'text-slate-900'
            }`}
          >
            {kisi.ad_soyad}
          </button>
          {kisi.akademisyen && <GraduationCap className="w-3.5 h-3.5 text-amber-400" />}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs2 text-slate-400">
          {kisi.kurum && (
            <span className="inline-flex items-center gap-1 truncate">
              <Building2 className="w-3 h-3" />
              {kisi.kurum}
            </span>
          )}
          {kisi.meslek && <span>{kisi.meslek}</span>}
          <span className="inline-flex items-center gap-1">
            <Users className="w-3 h-3" />
            {takipSayisi} takipçi
          </span>
          {kisi.serhSayisi > 0 && (
            <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
              <Award className="w-3 h-3" />
              {kisi.serhSayisi} uzman şerhi
            </span>
          )}
        </div>

        {Array.isArray(kisi.uzmanlik) && kisi.uzmanlik.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-0.5">
            {kisi.uzmanlik.slice(0, 3).map((u) => (
              <span
                key={u}
                className={`text-2xs px-1.5 py-0.5 rounded ${
                  koyuTema ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'
                }`}
              >
                #{u}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col items-end gap-1 shrink-0">
        <button
          type="button"
          onClick={() => onProfil(kisi.id)}
          className={`inline-flex items-center gap-1 text-2xs font-semibold px-2 py-1 rounded-lg border transition ${
            koyuTema
              ? 'border-slate-700 text-slate-300 hover:border-slate-500'
              : 'border-slate-200 text-slate-600 hover:border-slate-400'
          }`}
        >
          <span>Profili Gör</span>
          <ArrowUpRight className="w-3 h-3" />
        </button>

        {!kendisiMi && (
          <button
            type="button"
            onClick={() => onTakip(kisi.id)}
            className={`px-2.5 py-1 rounded-lg text-2xs font-bold transition ${
              takipEdiyor
                ? 'bg-slate-800 text-slate-300 border border-slate-700'
                : istekGonderildi
                  ? 'border border-rose-400/60 text-rose-400 hover:bg-rose-400/10'
                  : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
            }`}
          >
            {takipEdiyor ? 'Takip Ediliyor' : istekGonderildi ? 'İsteği Geri Çek' : '+ Takip Et'}
          </button>
        )}
      </div>
    </div>
  );
}

export default function KisilerPaneli({
  supabase,
  kullanici,
  koyuTema = true,
  takipEdilenIdler = [],
  takipIstekIdler = [],
  takipSayilari = {},
  uzmanTakipDegistir,
  kisiSec,
  kendiProfil,
}) {
  const [profiller, setProfiller] = useState([]);
  const [serhler, setSerhler] = useState([]);
  const [arama, setArama] = useState('');
  const [aramaAcik, setAramaAcik] = useState(false);
  const [yukleniyor, setYukleniyor] = useState(true);

  useEffect(() => {
    let iptal = false;

    async function yukle() {
      setYukleniyor(true);
      const [{ data: pData, error: pErr }, { data: sData }] = await Promise.all([
        supabase
          .from('profiller_herkese_acik')
          .select('*')
          .limit(400),
        // Yayınlanmış şerhler sunucu rotasından: kişisel not içermez.
        fetch('/api/serhler?limit=60', { cache: 'no-store' })
          .then((res) => (res.ok ? res.json() : { serhler: [] }))
          .catch(() => ({ serhler: [] }))
          .then((sonuc) => ({ data: sonuc?.serhler || [] })),
      ]);

      if (iptal) return;

      const siraliProfiller = (pData || []).slice().sort((a, b) => {
        const ta = a?.updated_at ? new Date(a.updated_at).getTime() : 0;
        const tb = b?.updated_at ? new Date(b.updated_at).getTime() : 0;
        return tb - ta;
      });
      // Gizli profiller arama ve kişi listelerinde görünür; gizlilik profil açıldığında uygulanır.
      setProfiller(siraliProfiller);
      setSerhler(sData || []);
      if (pErr && typeof console !== 'undefined') console.warn('Profil yükleme hatası:', pErr.message);
      setYukleniyor(false);
    }

    yukle();
    return () => {
      iptal = true;
    };
    // Takip listesi değişince sayaçlar tazelenir.
  }, [supabase, takipEdilenIdler.join(',')]);

  const profilMap = useMemo(() => {
    const map = new Map();
    profiller.forEach((p) => map.set(p.id, p));
    return map;
  }, [profiller]);

  const serhSayilari = useMemo(() => {
    const sayac = {};
    serhler.forEach((s) => {
      if (!s.user_id) return;
      sayac[s.user_id] = (sayac[s.user_id] || 0) + 1;
    });
    return sayac;
  }, [serhler]);

  // Gündemde: son dönemde uzman şerhi yayınlayan kişiler.
  const gundemdekiler = useMemo(() => {
    const gorulen = new Set();
    const liste = [];

    serhler.forEach((s) => {
      if (!s.user_id || gorulen.has(s.user_id)) return;
      gorulen.add(s.user_id);
      const p = profilMap.get(s.user_id);
      const akademisyen = p ? akademisyenMiKontrol(p) : true;
      if (!akademisyen) return;
      liste.push({
        id: s.user_id,
        ad_soyad: p?.ad_soyad || s.yazar_adi || 'Uzman',
        unvan: p?.unvan || s.yazar_unvan || '',
        kurum: p?.kurum || '',
        meslek: p?.meslek || '',
        uzmanlik: p?.uzmanlik_alanlari || [],
        akademisyen: true,
        serhSayisi: serhSayilari[s.user_id] || 0,
      });
    });

    return liste.slice(0, 6);
  }, [serhler, profilMap, serhSayilari]);

  const uzmanlar = useMemo(() => {
    return profiller
      .filter((p) => akademisyenMiKontrol(p))
      .map((p) => ({
        ...p,
        akademisyen: true,
        uzmanlik: p.uzmanlik_alanlari || [],
        serhSayisi: serhSayilari[p.id] || 0,
      }))
      .sort((a, b) => {
        const fark = (takipSayilari[b.id] || 0) - (takipSayilari[a.id] || 0);
        if (fark !== 0) return fark;
        return (b.serhSayisi || 0) - (a.serhSayisi || 0);
      })
      .slice(0, 8);
  }, [profiller, serhSayilari, takipSayilari]);

  const onerilenler = useMemo(() => {
    const gundemIdleri = new Set(gundemdekiler.map((g) => g.id));
    return profiller
      .filter(
        (p) =>
          p.id !== kullanici?.id &&
          !takipEdilenIdler.includes(p.id) &&
          !gundemIdleri.has(p.id)
      )
      .map((p) => ({
        ...p,
        akademisyen: akademisyenMiKontrol(p),
        uzmanlik: p.uzmanlik_alanlari || [],
        serhSayisi: serhSayilari[p.id] || 0,
      }))
      .sort((a, b) => {
        if (a.akademisyen !== b.akademisyen) return a.akademisyen ? -1 : 1;
        return (takipSayilari[b.id] || 0) - (takipSayilari[a.id] || 0);
      })
      .slice(0, 8);
  }, [profiller, gundemdekiler, takipEdilenIdler, kullanici?.id, serhSayilari, takipSayilari]);

  const aramaSonuclari = useMemo(() => {
    const q = arama.trim().toLocaleLowerCase('tr-TR');
    if (!q) return null;
    return profiller
      .filter((p) => {
        const uzmanlik = Array.isArray(p.uzmanlik_alanlari)
          ? p.uzmanlik_alanlari
          : (p.uzmanlik_alanlari ? [p.uzmanlik_alanlari] : []);
        const havuz = `${p.ad_soyad || ''} ${p.kurum || ''} ${p.unvan || ''} ${p.meslek || ''} ${p.handle || ''} ${uzmanlik.join(' ')}`.toLocaleLowerCase('tr-TR');
        return havuz.includes(q);
      })
      .map((p) => ({
        ...p,
        akademisyen: akademisyenMiKontrol(p),
        uzmanlik: p.uzmanlik_alanlari || [],
        serhSayisi: serhSayilari[p.id] || 0,
      }))
      .slice(0, 25);
  }, [arama, profiller, serhSayilari, takipEdilenIdler, takipIstekIdler]);

  const satirProps = (kisi) => ({
    kisi,
    koyuTema,
    kendisiMi: kisi.id === kullanici?.id,
    takipEdiyor: takipEdilenIdler.includes(kisi.id),
    istekGonderildi: takipIstekIdler.includes(kisi.id),
    takipSayisi: takipSayilari[kisi.id] || 0,
    onProfil: kisiSec,
    onTakip: uzmanTakipDegistir,
  });

  const kartClass = `rounded-2xl border p-4 sm:p-5 space-y-3 ${
    koyuTema ? 'bg-[#141820] border-slate-800' : 'bg-white border-slate-200/70'
  }`;
  const baslikClass =
    'text-2xs font-bold uppercase tracking-widest text-amber-400 flex items-center gap-1.5';

  return (
    <div className="space-y-4">
      <div
        className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${
          koyuTema ? 'bg-[#141820] border-slate-800' : 'bg-white border-slate-200/70'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                style={{ fontFamily: 'Georgia, serif' }}
                className={`text-lg sm:text-xl font-bold ${koyuTema ? 'text-white' : 'text-slate-900'}`}
              >
                Kişiler & Uzmanlar
              </h2>
              {kullanici && kendiProfil && (
                <button
                  type="button"
                  onClick={kendiProfil}
                  className="inline-flex items-center gap-1 text-2xs font-bold px-2 py-1 rounded-lg bg-amber-400/15 text-amber-300 border border-amber-400/30 hover:bg-amber-400/25 transition"
                >
                  <Users className="w-3 h-3" />
                  <span>Profilim & Takip Akışım</span>
                </button>
              )}
            </div>
            <p className={`text-xs2 mt-0.5 ${koyuTema ? 'text-slate-400' : 'text-slate-500'}`}>
              Akademisyenleri ve okuyucuları bulun, uzman görüşlerini okuyun, takip edin.
            </p>
          </div>
          <GraduationCap className="w-6 h-6 text-amber-400 shrink-0" />
        </div>

        <div className="min-h-9">
          {!aramaAcik ? (
            <button
              type="button"
              onClick={() => setAramaAcik(true)}
              className={`inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition hover:border-amber-400/60 ${
                koyuTema ? 'border-slate-700 bg-[#12151C] text-slate-300 hover:text-white' : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Kişi veya uzman arayın</span>
            </button>
          ) : (
            <div className={`relative flex h-9 items-center gap-2 rounded-xl border px-3 animate-in fade-in slide-in-from-top-1 duration-200 ${
              koyuTema ? 'bg-[#12151C] border-slate-700' : 'bg-white border-slate-200'
            }`}>
              <Search className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              <input
                autoFocus
                type="text"
                value={arama}
                onChange={(e) => setArama(e.target.value)}
                placeholder="İsim, kurum veya uzmanlık..."
                aria-label="Kişi ve uzman ara"
                className={`h-full min-w-0 flex-1 bg-transparent text-xs outline-none ${koyuTema ? 'text-white placeholder:text-slate-500' : 'text-slate-900 placeholder:text-slate-400'}`}
              />
              <button type="button" onClick={() => { setArama(''); setAramaAcik(false); }} aria-label="Aramayı kapat" className="text-slate-400 hover:text-slate-600">
                <span className="text-sm">×</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {yukleniyor ? (
        <div
          className={`rounded-2xl border p-8 text-center text-xs ${
            koyuTema ? 'bg-[#141820] border-slate-800 text-slate-400' : 'bg-white border-slate-200 text-slate-500'
          }`}
        >
          Kişiler yükleniyor...
        </div>
      ) : aramaSonuclari ? (
        <div className={kartClass}>
          <span className={baslikClass}>
            <Search className="w-3.5 h-3.5" />
            ARAMA SONUÇLARI ({aramaSonuclari.length})
          </span>
          {aramaSonuclari.length === 0 ? (
            <p className="text-xs text-slate-500 py-2">Eşleşen kişi bulunamadı.</p>
          ) : (
            <div className="space-y-2">
              {aramaSonuclari.map((kisi) => (
                <KisiSatiri key={kisi.id} {...satirProps(kisi)} />
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {gundemdekiler.length > 0 && (
            <div className={kartClass}>
              <span className={baslikClass}>
                <Award className="w-3.5 h-3.5" />
                GÜNDEMDEKİ UZMANLAR
              </span>
              <p className={`text-xs2 -mt-1 ${koyuTema ? 'text-slate-400' : 'text-slate-500'}`}>
                Son dönemde görüş yayınlayan akademisyenler.
              </p>
              <div className="space-y-2">
                {gundemdekiler.map((kisi) => (
                  <KisiSatiri key={kisi.id} {...satirProps(kisi)} />
                ))}
              </div>
            </div>
          )}

          <div className={kartClass}>
            <span className={baslikClass}>
              <GraduationCap className="w-3.5 h-3.5" />
              ÖNE ÇIKAN UZMANLAR
            </span>
            {uzmanlar.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                Henüz akademisyen profili bulunmuyor. İlk akademik kimliği siz oluşturun.
              </p>
            ) : (
              <div className="space-y-2">
                {uzmanlar.map((kisi) => (
                  <KisiSatiri key={kisi.id} {...satirProps(kisi)} />
                ))}
              </div>
            )}
          </div>

          <div className={kartClass}>
            <span className={baslikClass}>
              <Users className="w-3.5 h-3.5" />
              ÖNERİLEN KİŞİLER
            </span>
            {onerilenler.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                Önerilecek yeni kişi yok. Takip listenizi genişlettikçe bu alan güncellenir.
              </p>
            ) : (
              <div className="space-y-2">
                {onerilenler.map((kisi) => (
                  <KisiSatiri key={kisi.id} {...satirProps(kisi)} />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
