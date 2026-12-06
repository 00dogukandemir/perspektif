'use client';

import React, { useState, useEffect } from 'react';
import { Bell, BellRing, RefreshCw, Share2, Check, ExternalLink, ChevronRight, Sparkles } from 'lucide-react';
import { supabase } from '../lib/supabase';

const KATEGORI_RENKLERI = {
  'Türkiye': { border: 'border-l-rose-700', badge: 'bg-rose-50 text-rose-800' },
  'Dış Politika': { border: 'border-l-blue-800', badge: 'bg-blue-50 text-blue-900' },
  'Ortadoğu & Avrasya': { border: 'border-l-amber-700', badge: 'bg-amber-50 text-amber-900' },
  'Ekonomi': { border: 'border-l-emerald-800', badge: 'bg-emerald-50 text-emerald-900' },
};

export default function PerspektifGazete() {
  const [aktifSekme, setAktifSekme] = useState('gunluk');
  const [seciliKategori, setSeciliKategori] = useState('Tümü');
  const [haberler, setHaberler] = useState([]);
  const [haftalik, setHaftalik] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [guncelleniyor, setGuncelleniyor] = useState(false);
  const [detayHaber, setDetayHaber] = useState(null);
  const [okunanlar, setOkunanlar] = useState([]);
  const [bildirimAktif, setBildirimAktif] = useState(false);
  const [linkKopyalandi, setLinkKopyalandi] = useState(false);
  const [durumMesaji, setDurumMesaji] = useState('');

  const kategoriler = ['Tümü', 'Türkiye', 'Dış Politika', 'Ortadoğu & Avrasya', 'Ekonomi'];

  useEffect(() => {
    verileriGetir();
    if (typeof window !== 'undefined') {
      try {
        const kayitliOkunanlar = JSON.parse(localStorage.getItem('perspektif_okunanlar') || '[]');
        setOkunanlar(kayitliOkunanlar);
      } catch {
        setOkunanlar([]);
      }
      if ('Notification' in window && Notification.permission === 'granted') {
        setBildirimAktif(true);
      }
    }
  }, []);

  async function verileriGetir() {
    setYukleniyor(true);
    try {
      const { data: haberData } = await supabase
        .from('haberler')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(40);

      if (haberData) setHaberler(haberData);

      const { data: haftalikData } = await supabase
        .from('haftalik_analiz')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1);

      if (haftalikData && haftalikData.length > 0) setHaftalik(haftalikData[0]);
    } catch (e) {
      console.error(e);
    }
    setYukleniyor(false);
  }

  function mesajGoster(metin) {
    setDurumMesaji(metin);
    setTimeout(() => setDurumMesaji(''), 3000);
  }

  function haberiAc(haber) {
    setDetayHaber(haber);
    if (!okunanlar.includes(haber.id)) {
      const guncelListe = [...okunanlar, haber.id].slice(-200);
      setOkunanlar(guncelListe);
      if (typeof window !== 'undefined') {
        localStorage.setItem('perspektif_okunanlar', JSON.stringify(guncelListe));
      }
    }
  }

  async function simdiTara() {
    if (guncelleniyor) return;

    const sonTarama = localStorage.getItem('perspektif_son_tarama');
    if (sonTarama && Date.now() - Number(sonTarama) < 5 * 60 * 1000) {
      const kalanSn = Math.ceil((5 * 60 * 1000 - (Date.now() - Number(sonTarama))) / 1000);
      const dk = Math.floor(kalanSn / 60);
      const sn = kalanSn % 60;
      mesajGoster(`Akış güncel. Yeni tarama için ${dk} dk ${sn} sn bekleyin.`);
      return;
    }

    setGuncelleniyor(true);
    try {
      const res = await fetch('/api/cron/guncelle');
      const data = await res.json();
      localStorage.setItem('perspektif_son_tarama', String(Date.now()));
      if (data.bekleme) {
        mesajGoster(data.mesaj || 'Akış zaten güncel.');
      } else {
        await verileriGetir();
        mesajGoster(data.eklenen > 0 ? `${data.eklenen} yeni analiz eklendi.` : 'Yeni gelişme bulunamadı.');
      }
    } catch {
      mesajGoster('Bağlantı kontrol ediliyor...');
    }
    setGuncelleniyor(false);
  }

  function linkPaylas() {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setLinkKopyalandi(true);
      mesajGoster('Bağlantı kopyalandı.');
      setTimeout(() => setLinkKopyalandi(false), 2000);
    }
  }

  const filtrelenmisHaberler =
    seciliKategori === 'Tümü'
      ? haberler
      : haberler.filter((h) => h.kategori === seciliKategori);

  return (
    <div className="min-h-screen bg-[#F3F4F6] text-slate-900 font-sans antialiased pb-14">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-2xl mx-auto px-4 h-12 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="font-serif text-xl font-black tracking-tight text-slate-900">
              PERSPEKTİF
            </span>
            <span className="text-[10px] font-semibold text-slate-400 hidden sm:inline">
              • {new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={simdiTara}
              disabled={guncelleniyor}
              title="Bülteni Yenile"
              aria-label="Bülteni Yenile"
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition active:scale-95 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${guncelleniyor ? 'animate-spin text-blue-700' : ''}`} />
            </button>

            <button
              onClick={linkPaylas}
              title="Linki Kopyala"
              aria-label="Linki Kopyala"
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition"
            >
              {linkKopyalandi ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
            </button>

            <button
              onClick={() => mesajGoster('Bildirim tercihleri aktif.')}
              title="Bildirimler"
              aria-label="Bildirimler"
              className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition"
            >
              {bildirimAktif ? <BellRing className="w-4 h-4 text-blue-700" /> : <Bell className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="max-w-2xl mx-auto px-4 border-t border-slate-100 flex items-center justify-between gap-3 py-2">
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg shrink-0">
            <button
              onClick={() => setAktifSekme('gunluk')}
              className={`text-xs font-bold px-2.5 py-1 rounded-md transition ${
                aktifSekme === 'gunluk' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              Akış
            </button>
            <button
              onClick={() => setAktifSekme('haftalik')}
              className={`text-xs font-bold px-2.5 py-1 rounded-md transition ${
                aktifSekme === 'haftalik' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
              }`}
            >
              Haftalık
            </button>
          </div>

          {aktifSekme === 'gunluk' && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {kategoriler.map((kat) => (
                <button
                  key={kat}
                  onClick={() => setSeciliKategori(kat)}
                  className={`text-[11px] px-2.5 py-1 rounded-full font-semibold whitespace-nowrap transition ${
                    seciliKategori === kat
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {kat}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      {durumMesaji && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-full shadow-lg whitespace-nowrap">
          {durumMesaji}
        </div>
      )}

      <main className="max-w-2xl mx-auto px-3 sm:px-4 pt-3">
        {yukleniyor ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-xl p-4 h-32 animate-pulse border border-slate-200/60" />
            ))}
          </div>
        ) : aktifSekme === 'gunluk' ? (
          <div className="space-y-3">
            {filtrelenmisHaberler.length === 0 ? (
              <div className="bg-white rounded-xl p-8 text-center text-xs text-slate-500 border border-slate-200/60">
                Bu kategoride henüz haber bulunmuyor.
              </div>
            ) : (
              filtrelenmisHaberler.map((haber) => {
                const okunduMu = okunanlar.includes(haber.id);
                const stil = KATEGORI_RENKLERI[haber.kategori] || {
                  border: 'border-l-slate-800',
                  badge: 'bg-slate-100 text-slate-800',
                };

                return (
                  <article
                    key={haber.id}
                    onClick={() => haberiAc(haber)}
                    className={`bg-white rounded-xl p-4 shadow-xs border border-slate-200/70 border-l-4 ${
                      okunduMu ? 'border-l-slate-300 opacity-60' : stil.border
                    } hover:shadow-md transition-all duration-200 cursor-pointer active:scale-[0.99]`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                          okunduMu ? 'bg-slate-100 text-slate-500' : stil.badge
                        }`}
                      >
                        {haber.kategori}
                      </span>
                      <span className="text-[11px] font-medium text-slate-400">
                        {new Date(haber.created_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <div className="flex items-start gap-2.5 mb-2">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 mt-1.5 transition-colors ${
                          okunduMu
                            ? 'bg-slate-300'
                            : 'bg-blue-600 shadow-[0_0_8px_rgba(37,99,235,0.5)]'
                        }`}
                      />
                      <h2
                        className={`text-[17px] sm:text-lg font-extrabold leading-snug ${
                          okunduMu ? 'text-slate-600' : 'text-slate-900'
                        }`}
                      >
                        {haber.baslik}
                      </h2>
                    </div>

                    <p className="text-[13.5px] text-slate-600 leading-relaxed mb-3 pl-5">
                      {haber.net_bilgi}
                    </p>

                    <div className="flex items-center justify-between pt-2.5 pl-5 border-t border-slate-100 text-xs font-bold">
                      <span className={`flex items-center gap-1 ${okunduMu ? 'text-slate-400' : 'text-blue-800'}`}>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Stratejik Analiz & Arka Plan</span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </div>
                  </article>
                );
              })
            )}
          </div>
        ) : haftalik ? (
          <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-xs border border-slate-200/70">
            <span className="text-[10px] font-black uppercase tracking-widest text-blue-800 bg-blue-50 px-2 py-1 rounded">
              PAZAR ÖZEL DOSYASI
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight mt-2.5 mb-2">
              {haftalik.hafta_basligi}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-5 pb-4 border-b border-slate-100">
              {haftalik.ozet}
            </p>

            <div className="space-y-3.5">
              {haftalik.temalar?.map((tema, idx) => (
                <div key={idx} className="bg-slate-50 p-4 rounded-xl border border-slate-200/50">
                  <h3 className="font-bold text-sm text-slate-900 mb-1">{tema.baslik}</h3>
                  <p className="text-[13px] text-slate-700 leading-relaxed">{tema.detay}</p>
                </div>
              ))}
            </div>

            {haftalik.gelecek_hafta && (
              <div className="mt-5 bg-slate-900 text-white p-4 rounded-xl">
                <span className="text-[10px] font-bold tracking-wider text-sky-400 uppercase block mb-1">
                  ÖNÜMÜZDEKİ HAFTA NE İZLENECEK?
                </span>
                <p className="text-xs leading-relaxed text-slate-200">{haftalik.gelecek_hafta}</p>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-xl p-8 text-center text-xs text-slate-500 border border-slate-200/60">
            Haftalık analiz henüz yayınlanmadı.
          </div>
        )}
      </main>

      {detayHaber && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setDetayHaber(null)}
        >
          <div
            className="bg-white w-full max-w-xl rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 shadow-2xl max-h-[88vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-4 sm:hidden" />

            <div className="flex items-center justify-between mb-3">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-800 bg-blue-50 px-2.5 py-1 rounded">
                {detayHaber.kategori}
              </span>
              <button
                onClick={() => setDetayHaber(null)}
                className="text-xs font-bold text-slate-500 hover:text-slate-900 bg-slate-100 px-3 py-1 rounded-full"
              >
                Kapat ✕
              </button>
            </div>

            <h2 className="text-lg sm:text-xl font-black text-slate-900 leading-snug mb-3">
              {detayHaber.baslik}
            </h2>

            <div className="space-y-4">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/60">
                <span className="text-[10px] font-extrabold tracking-wider text-slate-500 block mb-1 uppercase">
                  NET BİLGİ
                </span>
                <p className="text-[13.5px] text-slate-800 leading-relaxed font-medium">
                  {detayHaber.net_bilgi}
                </p>
              </div>

              {detayHaber.arka_plan && (
                <div>
                  <span className="text-[10px] font-extrabold tracking-wider text-slate-400 block mb-1 uppercase">
                    ARKA PLAN & NEDEN ÖNEMLİ?
                  </span>
                  <p className="text-[13.5px] text-slate-700 leading-relaxed">
                    {detayHaber.arka_plan}
                  </p>
                </div>
              )}

              {detayHaber.kilit_aktorler?.length > 0 && (
                <div>
                  <span className="text-[10px] font-extrabold tracking-wider text-slate-400 block mb-1.5 uppercase">
                    KİLİT AKTÖRLER
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {detayHaber.kilit_aktorler.map((aktor, i) => (
                      <span
                        key={i}
                        className="text-xs bg-slate-100 border border-slate-
