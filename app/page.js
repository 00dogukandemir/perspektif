'use client';
import React, { useState, useEffect } from 'react';
import { Bell, BellRing, RefreshCw, Share2, Check, ExternalLink, ChevronRight } from 'lucide-react';
import { supabase } from '../lib/supabase';

const RENKLER = {
  'Türkiye': { b: 'border-l-rose-700', t: 'bg-rose-50 text-rose-800' },
  'Dış Politika': { b: 'border-l-blue-800', t: 'bg-blue-50 text-blue-900' },
  'Ortadoğu & Avrasya': { b: 'border-l-amber-700', t: 'bg-amber-50 text-amber-900' },
  'Ekonomi': { b: 'border-l-emerald-800', t: 'bg-emerald-50 text-emerald-900' },
};

const GAZETE_FONTU = { fontFamily: 'Georgia, "Times New Roman", Times, serif' };

export default function PerspektifGazete() {
  const [sekme, setSekme] = useState('gunluk');
  const [kategori, setKategori] = useState('Tümü');
  const [haberler, setHaberler] = useState([]);
  const [haftalik, setHaftalik] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [guncelleniyor, setGuncelleniyor] = useState(false);
  const [detay, setDetay] = useState(null);
  const [okunanlar, setOkunanlar] = useState([]);
  const [bildirim, setBildirim] = useState(false);
  const [kopyalandi, setKopyalandi] = useState(false);
  const [mesaj, setMesaj] = useState('');

  const kategoriler = ['Tümü', 'Türkiye', 'Dış Politika', 'Ortadoğu & Avrasya', 'Ekonomi'];

  useEffect(() => {
    verileriGetir();
    if (typeof window !== 'undefined') {
      try { setOkunanlar(JSON.parse(localStorage.getItem('perspektif_okunanlar') || '[]')); } catch {}
      if ('Notification' in window && Notification.permission === 'granted') setBildirim(true);
    }
  }, []);

  async function verileriGetir() {
    setYukleniyor(true);
    try {
      const { data: hData } = await supabase.from('haberler').select('*').order('created_at', { ascending: false }).limit(40);
      if (hData) setHaberler(hData);
      const { data: wData } = await supabase.from('haftalik_analiz').select('*').order('created_at', { ascending: false }).limit(1);
      if (wData?.[0]) setHaftalik(wData[0]);
    } catch (e) { console.error(e); }
    setYukleniyor(false);
  }

  function uyari(m) { setMesaj(m); setTimeout(() => setMesaj(''), 3000); }

  function haberiAc(h) {
    setDetay(h);
    if (!okunanlar.includes(h.id)) {
      const yeni = [...okunanlar, h.id].slice(-200);
      setOkunanlar(yeni);
      localStorage.setItem('perspektif_okunanlar', JSON.stringify(yeni));
    }
  }

  async function simdiTara() {
    if (guncelleniyor) return;
    const son = localStorage.getItem('perspektif_son_tarama');
    if (son && Date.now() - Number(son) < 300000) {
      const sn = Math.ceil((300000 - (Date.now() - Number(son))) / 1000);
      uyari(`Akış güncel. Yeni tarama için ${Math.floor(sn / 60)} dk ${sn % 60} sn bekleyin.`);
      return;
    }
    setGuncelleniyor(true);
    try {
      const res = await fetch('/api/cron/guncelle');
      const data = await res.json();
      localStorage.setItem('perspektif_son_tarama', String(Date.now()));
      if (data.bekleme) uyari(data.mesaj || 'Akış zaten güncel.');
      else { await verileriGetir(); uyari(data.eklenen > 0 ? `${data.eklenen} yeni analiz eklendi.` : 'Yeni gelişme bulunamadı.'); }
    } catch { uyari('Bağlantı kontrol ediliyor...'); }
    setGuncelleniyor(false);
  }

  function linkPaylas() {
    navigator.clipboard.writeText(window.location.href);
    setKopyalandi(true);
    uyari('Bağlantı kopyalandı.');
    setTimeout(() => setKopyalandi(false), 2000);
  }

  const liste = kategori === 'Tümü' ? haberler : haberler.filter((h) => h.kategori === kategori);

  return (
    <div className="min-h-screen bg-[#F3F4F6] text-slate-900 font-sans antialiased pb-14">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-2xl mx-auto px-4 h-12 flex items-center justify-between">
          <div className="flex items-baseline gap-2.5">
            <span style={GAZETE_FONTU} className="text-2xl font-bold tracking-tight text-slate-950">PERSPEKTİF</span>
            <span className="text-[10px] font-medium text-slate-400 hidden sm:inline">• {new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}</span>
          </div>
          <div className="flex items-center gap-1">
            <button onClick={simdiTara} disabled={guncelleniyor} title="Yenile" className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition active:scale-95 disabled:opacity-50">
              <RefreshCw className={`w-4 h-4 ${guncelleniyor ? 'animate-spin text-blue-700' : ''}`} />
            </button>
            <button onClick={linkPaylas} title="Paylaş" className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition">
              {kopyalandi ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
            </button>
            <button onClick={() => uyari('Bildirim tercihleri aktif.')} title="Bildirim" className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition">
              {bildirim ? <BellRing className="w-4 h-4 text-blue-700" /> : <Bell className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <div className="max-w-2xl mx-auto px-4 border-t border-slate-100 flex items-center justify-between gap-3 py-2">
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg shrink-0">
            <button onClick={() => setSekme('gunluk')} className={`text-xs font-bold px-2.5 py-1 rounded-md transition ${sekme === 'gunluk' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}>Akış</button>
            <button onClick={() => setSekme('haftalik')} className={`text-xs font-bold px-2.5 py-1 rounded-md transition ${sekme === 'haftalik' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}>Haftalık</button>
          </div>
          {sekme === 'gunluk' && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {kategoriler.map((k) => (
                <button key={k} onClick={() => setKategori(k)} className={`text-[11px] px-2.5 py-1 rounded-full font-semibold whitespace-nowrap transition ${kategori === k ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>{k}</button>
              ))}
            </div>
          )}
        </div>
      </header>

      {mesaj && <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-full shadow-lg whitespace-nowrap">{mesaj}</div>}

      <main className="max-w-2xl mx-auto px-3 sm:px-4 pt-3">
        {yukleniyor ? (
          <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="bg-white rounded-xl p-4 h-32 animate-pulse border border-slate-200/60" />)}</div>
        ) : sekme === 'gunluk' ? (
          <div className="space-y-3">
            {liste.length === 0 ? (
              <div className="bg-white rounded-xl p-8 text-center text-xs text-slate-500 border border-slate-200/60">Bu kategoride henüz haber bulunmuyor.</div>
            ) : liste.map((h) => {
              const okundu = okunanlar.includes(h.id);
              const stil = RENKLER[h.kategori] || { b: 'border-l-slate-800', t: 'bg-slate-100 text-slate-800' };
              return (
                <article key={h.id} onClick={() => haberiAc(h)} className={`bg-white rounded-xl p-4 shadow-xs border border-slate-200/80 border-l-4 ${okundu ? 'border-l-slate-300 opacity-60' : stil.b} hover:shadow-md transition-all cursor-pointer active:scale-[0.99]`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${okundu ? 'bg-slate-100 text-slate-500' : stil.t}`}>{h.kategori}</span>
                    <span className="text-[11px] font-medium text-slate-400">{new Date(h.created_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <div className="flex items-start gap-2.5 mb-2">
                    <span className={`w-2 h-2 rounded-full shrink-0 mt-2 transition-colors ${okundu ? 'bg-slate-300' : 'bg-blue-600'}`} />
                    <h2 style={GAZETE_FONTU} className={`text-[18px] sm:text-[19px] font-bold leading-snug tracking-tight ${okundu ? 'text-slate-600' : 'text-slate-950'}`}>{h.baslik}</h2>
                  </div>
                  <p className="text-[13.5px] text-slate-600 leading-relaxed mb-3 pl-4.5">{h.net_bilgi}</p>
                  <div className="flex items-center justify-between pt-2.5 pl-4.5 border-t border-slate-100 text-xs font-semibold">
                    <span className={okundu ? 'text-slate-400' : 'text-slate-800'}>Analizi Oku</span>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </div>
                </article>
              );
            })}
          </div>
        ) : haftalik ? (
          <div className="bg-white rounded-2xl p-6 shadow-xs border border-slate-200/80">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">PAZAR DOSYASI</span>
            <h2 style={GAZETE_FONTU} className="text-2xl font-bold text-slate-950 leading-tight mt-1 mb-3">{haftalik.hafta_basligi}</h2>
            <p className="text-sm text-slate-700 leading-relaxed pb-4 border-b border-slate-200">{haftalik.ozet}</p>
            <div className="divide-y divide-slate-100">
              {haftalik.temalar?.map((t, i) => (
                <div key={i} className="py-4">
                  <h3 style={GAZETE_FONTU} className="font-bold text-base text-slate-900 mb-1.5">{t.baslik}</h3>
                  <p className="text-[13.5px] text-slate-700 leading-relaxed">{t.detay}</p>
                </div>
              ))}
            </div>
            {haftalik.gelecek_hafta && (
              <div className="pt-4 border-t border-slate-200">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-1">Gelecek Hafta Gündemi</h4>
                <p className="text-[13.5px] leading-relaxed text-slate-700">{haftalik.gelecek_hafta}</p>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-xl p-8 text-center text-xs text-slate-500 border border-slate-200/60">Haftalık analiz henüz yayınlanmadı.</div>
        )}
      </main>

      {detay && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setDetay(null)}>
          <div className="bg-[#FDFDFC] w-full max-w-xl rounded-t-3xl sm:rounded-2xl p-6 sm:p-8 shadow-2xl max-h-[88vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-5 sm:hidden" />

            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200">
              <span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">{detay.kategori}</span>
              <button onClick={() => setDetay(null)} className="text-xs font-semibold text-slate-500 hover:text-slate-900">Kapat ✕</button>
            </div>

            <h2 style={GAZETE_FONTU} className="text-xl sm:text-2xl font-bold text-slate-950 leading-snug tracking-tight mb-4">
              {detay.baslik}
            </h2>

            <p className="text-[15px] text-slate-900 font-medium leading-relaxed pb-5 border-b border-slate-200">
              {detay.net_bilgi}
            </p>

            <div className="divide-y divide-slate-200/80 text-[14px] text-slate-700 leading-relaxed">
              {detay.arka_plan && (
                <div className="py-4">
                  <h3 style={GAZETE_FONTU} className="text-sm font-bold text-slate-950 mb-1.5">Arka Plan</h3>
                  <p>{detay.arka_plan}</p>
                </div>
              )}

              {detay.kilit_aktorler?.length > 0 && (
                <div className="py-4">
                  <h3 style={GAZETE_FONTU} className="text-sm font-bold text-slate-950 mb-1">Kilit Aktörler</h3>
                  <p className="text-slate-700">{detay.kilit_aktorler.join(' • ')}</p>
                </div>
              )}

              {detay.olasi_etkiler?.length > 0 && (
                <div className="py-4">
                  <h3 style={GAZETE_FONTU} className="text-sm font-bold text-slate-950 mb-1.5">Olası Etkiler</h3>
                  <ul className="list-disc pl-4 space-y-1.5">
                    {detay.olasi_etkiler.map((e, i) => <li key={i}>{e}</li>)}
                  </ul>
                </div>
              )}
            </div>

            {detay.kaynak_url && (
              <div className="pt-4 mt-2 border-t border-slate-200 flex justify-end">
                <a href={detay.kaynak_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-950 underline underline-offset-4">
                  <span>Orijinal Kaynak</span><ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
