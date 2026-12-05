'use client';

import React, { useState, useEffect } from 'react';
import { Bell, BellRing, RefreshCw, Share2, Check, ExternalLink, BookOpen, Clock } from 'lucide-react';
import { supabase } from '../lib/supabase';

const ORNEK_HABERLER = [
  {
    id: 'demo-1',
    baslik: 'Doğu Akdeniz Enerji Koridorunda Yeni Transit Mutabakatı',
    net_bilgi: 'Bölge ülkeleri deniz altı boru hattı geçişlerinde uygulanacak yeni tarife ve güvenlik protokolünü resmen onayladı.',
    arka_plan: 'Altı aydır süren teknik müzakereler, küresel LNG tedarik zincirindeki daralmalar nedeniyle hızlandırılmıştı.',
    kilit_aktorler: ['Türkiye Enerji Bakanlığı', 'AB Enerji Komisyonu'],
    olasi_etkiler: ['İletim maliyetlerinde %4-6 dengelenme bekleniyor.'],
    kategori: 'Dış Politika',
    created_at: new Date().toISOString()
  },
  {
    id: 'demo-2',
    baslik: 'Merkez Bankası Likidite Adımlarını Sıkılaştırdı',
    net_bilgi: 'Sistemdeki fazla likiditeyi çekmek amacıyla zorunlu karşılık oranlarında güncellemeye gidildi.',
    arka_plan: 'Enflasyon beklentilerindeki katılığı kırmak için ek makro ihtiyati tedbirler devreye alındı.',
    kilit_aktorler: ['TCMB', 'BDDK'],
    olasi_etkiler: ['Kısa vadeli mevduat faizlerinde hareket görülebilir.'],
    kategori: 'Ekonomi',
    created_at: new Date().toISOString()
  }
];

export default function PerspektifGazete() {
  const [aktifSekme, setAktifSekme] = useState('gunluk');
  const [seciliKategori, setSeciliKategori] = useState('Tümü');
  const [haberler, setHaberler] = useState([]);
  const [haftalik, setHaftalik] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [guncelleniyor, setGuncelleniyor] = useState(false);
  const [detayHaber, setDetayHaber] = useState(null);
  const [bildirimAktif, setBildirimAktif] = useState(false);
  const [linkKopyalandi, setLinkKopyalandi] = useState(false);

  const kategoriler = ['Tümü', 'Türkiye', 'Dış Politika', 'Ortadoğu & Avrasya', 'Ekonomi'];

  useEffect(() => {
    verileriGetir();
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      setBildirimAktif(true);
    }
  }, []);

  async function verileriGetir() {
    setYukleniyor(true);
    try {
      const { data: haberData } = await supabase
        .from('haberler')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(30);

      setHaberler(haberData && haberData.length > 0 ? haberData : ORNEK_HABERLER);

      const { data: haftalikData } = await supabase
        .from('haftalik_analiz')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1);

      if (haftalikData && haftalikData.length > 0) setHaftalik(haftalikData[0]);
    } catch {
      setHaberler(ORNEK_HABERLER);
    }
    setYukleniyor(false);
  }

  async function simdiTara() {
    setGuncelleniyor(true);
    try {
      await fetch('/api/cron/guncelle');
      await verileriGetir();
    } catch (e) {
      console.error(e);
    }
    setGuncelleniyor(false);
  }

  function linkPaylas() {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setLinkKopyalandi(true);
      setTimeout(() => setLinkKopyalandi(false), 2500);
    }
  }

  const filtrelenmisHaberler =
    seciliKategori === 'Tümü'
      ? haberler
      : haberler.filter((h) => h.kategori === seciliKategori);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1C1C1E] font-sans antialiased pb-12">
      <div className="bg-[#0F2942] text-slate-200 text-[11px] py-1.5 px-3 font-medium">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <span>{new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })}</span>
          <div className="flex items-center gap-3">
            <button onClick={linkPaylas} className="flex items-center gap-1 hover:text-white">
              {linkKopyalandi ? <Check className="w-3 h-3 text-sky-400" /> : <Share2 className="w-3 h-3" />}
              <span>Paylaş</span>
            </button>
            <button onClick={() => alert('Bildirim izni aktif')} className="flex items-center gap-1 hover:text-white">
              {bildirimAktif ? <BellRing className="w-3 h-3 text-sky-400" /> : <Bell className="w-3 h-3" />}
              <span>Bildirim</span>
            </button>
          </div>
        </div>
      </div>

      <header className="max-w-5xl mx-auto px-3 pt-5 pb-2 text-center">
        <h1 className="font-serif text-3xl sm:text-5xl font-black tracking-tight text-[#0F2942]">
          PERSPEKTİF
        </h1>
        <p className="text-[9px] uppercase tracking-[0.22em] text-[#0F2942]/60 font-semibold mt-1">
          GÜNLÜK STRATEJİ VE HABER BÜLTENİ
        </p>

        <div className="flex items-center justify-between border-y border-[#0F2942]/10 py-2.5 mt-4">
          <div className="flex gap-4">
            <button
              onClick={() => setAktifSekme('gunluk')}
              className={`text-xs sm:text-sm font-bold pb-1 border-b-2 transition ${
                aktifSekme === 'gunluk' ? 'border-[#0F2942] text-[#0F2942]' : 'border-transparent text-[#1C1C1E]/50'
              }`}
            >
              Günlük Akış
            </button>
            <button
              onClick={() => setAktifSekme('haftalik')}
              className={`text-xs sm:text-sm font-bold pb-1 border-b-2 transition flex items-center gap-1 ${
                aktifSekme === 'haftalik' ? 'border-[#0F2942] text-[#0F2942]' : 'border-transparent text-[#1C1C1E]/50'
              }`}
            >
              <span>Haftalık Analiz</span>
              <span className="text-[8px] font-extrabold bg-[#0F2942] text-white px-1 py-0.5 rounded">PAZAR</span>
            </button>
          </div>

          <button
            onClick={simdiTara}
            disabled={guncelleniyor}
            className="flex items-center gap-1 text-[11px] font-bold text-[#0F2942] bg-white border border-[#0F2942]/20 px-2.5 py-1.5 rounded-lg shadow-sm active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${guncelleniyor ? 'animate-spin' : ''}`} />
            <span>{guncelleniyor ? 'Yenileniyor' : 'Güncelle'}</span>
          </button>
        </div>
      </header>

      {aktifSekme === 'gunluk' && (
        <nav className="max-w-5xl mx-auto px-3 py-2.5 flex gap-1.5 overflow-x-auto no-scrollbar">
          {kategoriler.map((kat) => (
            <button
              key={kat}
              onClick={() => setSeciliKategori(kat)}
              className={`text-[11px] px-2.5 py-1 rounded-full font-medium whitespace-nowrap transition ${
                seciliKategori === kat
                  ? 'bg-[#0F2942] text-white'
                  : 'bg-white text-[#1C1C1E]/75 border border-black/5'
              }`}
            >
              {kat}
            </button>
          ))}
        </nav>
      )}

      <main className="max-w-5xl mx-auto px-3 py-2">
        {yukleniyor ? (
          <div className="py-20 text-center text-xs font-semibold text-[#0F2942]/60 animate-pulse">
            Bülten yükleniyor...
          </div>
        ) : aktifSekme === 'gunluk' ? (
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
            {filtrelenmisHaberler.map((haber) => (
              <article
                key={haber.id}
                onClick={() => setDetayHaber(haber)}
                className="bg-white border border-black/[0.05] rounded-2xl p-3 sm:p-5 shadow-sm hover:border-[#0F2942]/20 transition flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#1E40AF] bg-[#1E40AF]/10 px-1.5 py-0.5 rounded truncate">
                      {haber.kategori}
                    </span>
                    <span className="text-[9px] font-semibold text-[#1C1C1E]/40 shrink-0">
                      {new Date(haber.created_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <h2 className="font-serif text-sm sm:text-lg font-bold text-[#0F2942] leading-snug mb-2 line-clamp-3">
                    {haber.baslik}
                  </h2>

                  <p className="text-[11px] sm:text-xs text-[#1C1C1E]/80 leading-relaxed line-clamp-4 mb-3">
                    {haber.net_bilgi}
                  </p>
                </div>

                <div className="pt-2 border-t border-black/[0.05] flex items-center justify-between text-[10px] font-bold text-[#1E40AF]">
                  <span>Detay</span>
                  <BookOpen className="w-3 h-3" />
                </div>
              </article>
            ))}
          </div>
        ) : haftalik ? (
          <div className="max-w-3xl mx-auto bg-white border border-black/[0.04] rounded-2xl p-5 shadow-sm">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#1E40AF]">HAFTALIK ANALİZ</span>
            <h2 className="font-serif text-xl sm:text-2xl font-black text-[#0F2942] mt-1 mb-2">{haftalik.hafta_basligi}</h2>
            <p className="text-xs text-[#1C1C1E]/80 leading-relaxed mb-5">{haftalik.ozet}</p>

            <div className="space-y-4">
              {haftalik.temalar?.map((tema, idx) => (
                <div key={idx} className="bg-[#FAF9F6] p-4 rounded-xl">
                  <h3 className="font-serif font-bold text-sm text-[#0F2942] mb-1">{tema.baslik}</h3>
                  <p className="text-xs text-[#1C1C1E]/90 leading-relaxed">{tema.detay}</p>
                </div>
              ))}
            </div>

            {haftalik.gelecek_hafta && (
              <div className="mt-5 bg-[#0F2942] text-white p-4 rounded-xl">
                <span className="text-[9px] font-black tracking-widest text-[#60A5FA] uppercase block mb-1">GELECEK HAFTA</span>
                <p className="text-xs leading-relaxed text-slate-100">{haftalik.gelecek_hafta}</p>
              </div>
            )}
          </div>
        ) : (
          <div className="py-16 text-center text-xs text-slate-500">Haftalık analiz henüz oluşturulmadı.</div>
        )}
      </main>

      {detayHaber && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4" onClick={() => setDetayHaber(null)}>
          <div className="bg-white w-full max-w-lg rounded-2xl p-5 shadow-2xl relative max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setDetayHaber(null)}
              className="absolute top-3.5 right-3.5 text-xs font-bold text-[#1C1C1E]/60 bg-black/[0.05] px-2.5 py-1 rounded-full"
            >
              Kapat ✕
            </button>

            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#1E40AF] bg-[#1E40AF]/10 px-2 py-0.5 rounded mb-2 inline-block">
              {detayHaber.kategori}
            </span>

            <h2 className="font-serif text-lg sm:text-xl font-black text-[#0F2942] leading-snug mb-3 pr-12">
              {detayHaber.baslik}
            </h2>

            <div className="space-y-3">
              <div className="bg-[#FAF9F6] p-3.5 rounded-xl">
                <span className="text-[9px] font-black tracking-wider text-[#0F2942] block mb-1 uppercase">NET BİLGİ</span>
                <p className="text-xs text-[#1C1C1E] leading-relaxed">{detayHaber.net_bilgi}</p>
              </div>

              {detayHaber.arka_plan && (
                <div>
                  <span className="text-[9px] font-black tracking-wider text-slate-500 block mb-1 uppercase">ARKA PLAN</span>
                  <p className="text-xs text-[#1C1C1E]/90 leading-relaxed">{detayHaber.arka_plan}</p>
                </div>
              )}

              {detayHaber.kilit_aktorler?.length > 0 && (
                <div>
                  <span className="text-[9px] font-black tracking-wider text-slate-500 block mb-1 uppercase">KİLİT AKTÖRLER</span>
                  <div className="flex flex-wrap gap-1.5">
                    {detayHaber.kilit_aktorler.map((aktor, i) => (
                      <span key={i} className="text-[10px] bg-[#0F2942]/5 px-2 py-0.5 rounded text-[#0F2942] font-semibold">
                        {aktor}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {detayHaber.olasi_etkiler?.length > 0 && (
                <div>
                  <span className="text-[9px] font-black tracking-wider text-slate-500 block mb-1 uppercase">OLASI ETKİLER</span>
                  <ul className="space-y-1">
                    {detayHaber.olasi_etkiler.map((etki, i) => (
                      <li key={i} className="text-xs text-[#1C1C1E]/90 leading-relaxed pl-2.5 border-l-2 border-[#1E40AF]">
                        {etki}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {detayHaber.kaynak_url && (
                <a
                  href={detayHaber.kaynak_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#1E40AF] pt-2"
                >
                  <span>Kaynağa Git</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
