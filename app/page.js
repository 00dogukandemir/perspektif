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
    olasi_etkiler: ['İletim maliyetlerinde %4 ile %6 arasında dengelenme bekleniyor.', 'Avrupa için alternatif arz güvenliği oluştu.'],
    kategori: 'Dış Politika',
    onem_puani: 9,
    created_at: new Date().toISOString()
  },
  {
    id: 'demo-2',
    baslik: 'Merkez Bankası Likidite Adımlarını Sıkılaştırdı',
    net_bilgi: 'Sistemdeki fazla likiditeyi çekmek amacıyla zorunlu karşılık oranlarında ve depo ihalesi limitlerinde güncellemeye gidildi.',
    arka_plan: 'Enflasyon beklentilerindeki katılığı kırmak ve iç talep dengesini korumak için ek makro ihtiyati tedbirler devreye alındı.',
    kilit_aktorler: ['TCMB', 'BDDK'],
    olasi_etkiler: ['Kısa vadeli mevduat faizlerinde hafif yukarı yönlü hareket görülebilir.'],
    kategori: 'Ekonomi',
    onem_puani: 8,
    created_at: new Date(Date.now() - 3600000).toISOString()
  }
];

export default function PerspektifGazete() {
  const [aktifSekme, setAktifSekme] = useState('gunluk');
  const [seciliKategori, setSeciliKategori] = useState('Tümü');
  const [haberler, setHaberler] = useState([]);
  const [haftalik, setHaftalik] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [guncelleniyor, setGuncelleniyor] = useState(false);
  const [detayHaber, setDetayHaber] = useState(null); // Tıklanan haber detay penceresinde açılacak
  const [bildirimAktif, setBildirimAktif] = useState(false);
  const [bildirimDurum, setBildirimDurum] = useState('');
  const [linkKopyalandi, setLinkKopyalandi] = useState(false);

  const kategoriler = ['Tümü', 'Türkiye', 'Dış Politika', 'Ortadoğu & Avrasya', 'Ekonomi'];

  useEffect(() => {
    verileriGetir();
    if ('Notification' in window && Notification.permission === 'granted') {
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

      if (haftalikData && haftalikData.length > 0) {
        setHaftalik(haftalikData[0]);
      }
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
    <div className="min-h-screen bg-[#FAF9F6] text-[#1C1C1E] font-sans antialiased selection:bg-[#0F2942] selection:text-white pb-12">
      {/* Üst İnce Şerit */}
      <div className="bg-[#0F2942] text-slate-200 text-[11px] py-1.5 px-4 font-medium border-b border-white/5">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <span className="tracking-wide">PERSPEKTİF • {new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
          <div className="flex items-center gap-4">
            <button onClick={linkPaylas} className="flex items-center gap-1 hover:text-white transition">
              {linkKopyalandi ? <Check className="w-3 h-3 text-sky-400" /> : <Share2 className="w-3 h-3" />}
              <span>Paylaş</span>
            </button>
            <button onClick={() => alert('Bildirim izni istendi')} className="flex items-center gap-1 hover:text-white transition">
              {bildirimAktif ? <BellRing className="w-3 h-3 text-sky-400" /> : <Bell className="w-3 h-3" />}
              <span>{bildirimAktif ? 'Açık' : 'Bildirimleri Aç'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modern Gazete Logosu */}
      <header className="max-w-5xl mx-auto px-4 pt-6 pb-2 text-center">
        <h1 className="font-serif text-4xl sm:text-5xl font-black tracking-tight text-[#0F2942] mb-1">
          PERSPEKTİF
        </h1>
        <p className="text-[10px] uppercase tracking-[0.25em] text-[#0F2942]/60 font-semibold mb-4">
          GÜNLÜK STRATEJİ VE HABER BÜLTENİ
        </p>

        {/* Sekmeler ve Güncelle */}
        <div className="flex items-center justify-between border-y border-[#0F2942]/10 py-3 mt-4">
          <div className="flex gap-4">
            <button
              onClick={() => setAktifSekme('gunluk')}
              className={`text-sm font-bold tracking-tight pb-1 border-b-2 transition ${
                aktifSekme === 'gunluk' ? 'border-[#0F2942] text-[#0F2942]' : 'border-transparent text-[#1C1C1E]/50'
              }`}
            >
              Günlük Akış
            </button>
            <button
              onClick={() => setAktifSekme('haftalik')}
              className={`text-sm font-bold tracking-tight pb-1 border-b-2 transition flex items-center gap-1.5 ${
                aktifSekme === 'haftalik' ? 'border-[#0F2942] text-[#0F2942]' : 'border-transparent text-[#1C1C1E]/50'
              }`}
            >
              <span>Haftalık Analiz</span>
              <span className="text-[8px] font-extrabold bg-[#0F2942] text-white px-1.5 py-0.5 rounded">PAZAR</span>
            </button>
          </div>

          <button
            onClick={simdiTara}
            disabled={guncelleniyor}
            className="flex items-center gap-1.5 text-xs font-bold text-[#0F2942] bg-white border border-[#0F2942]/20 hover:border-[#0F2942] px-3 py-1.5 rounded-lg shadow-sm transition active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${guncelleniyor ? 'animate-spin' : ''}`} />
            <span>{guncelleniyor ? 'Yenileniyor...' : 'Bülteni Güncelle'}</span>
          </button>
        </div>
      </header>

      {/* Kategori Seçenekleri */}
      {aktifSekme === 'gunluk' && (
        <nav className="max-w-5xl mx-auto px-4 py-3 flex gap-2 overflow-x-auto no-scrollbar mask-grad">
          {kategoriler.map((kat) => (
            <button
              key={kat}
              onClick={() => setSeciliKategori(kat)}
              className={`text-xs px-3 py-1.5 rounded-full font-medium transition whitespace-nowrap ${
                seciliKategori === kat
                  ? 'bg-[#0F2942] text-white shadow-md shadow-[#0F2942]/10'
                  : 'bg-white/70 hover:bg-white text-[#1C1C1E]/75 border border-black/5'
              }`}
            >
              {kat}
            </button>
          ))}
        </nav>
      )}

      {/* Ana İçerik */}
      <main className="max-w-5xl mx-auto px-4 py-2">
        {yukleniyor ? (
          <div className="py-24 text-center text-sm font-semibold text-[#0F2942]/60 animate-pulse">
            Bülten yükleniyor, lütfen bekleyin...
          </div>
        ) : aktifSekme === 'gunluk' ? (
          /* YAN YANA 2'Lİ GRID TASARIMI */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtrelenmisHaberler.map((haber) => (
              <article
                key={haber.id}
                onClick={() => setDetayHaber(haber)}
                className="bg-white border border-black/[0.04] rounded-2xl p-5 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_24px_-8px_rgba(0,0,0,0.06)] hover:border-[#0F2942]/15 transition duration-300 flex flex-col justify-between cursor-pointer group"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#1E40AF] bg-[#1E40AF]/5 px-2.5 py-1 rounded-md">
                      {haber.kategori}
                    </span>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#1C1C1E]/40">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(haber.created_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </div>

                  <h2 className="font-serif text-lg font-bold text-[#0F2942] leading-snug tracking-tight mb-2 group-hover:text-[#1E40AF] transition">
                    {haber.baslik}
                  </h2>

                  <p className="text-xs text-[#1C1C1E]/80 leading-relaxed font-normal mb-4">
                    <span className="font-black text-[#0F2942] uppercase text-[9px] tracking-wide mr-1 border-b border-[#0F2942]/20">NET BİLGİ:</span>
                    {haber.net_bilgi}
                  </p>
                </div>

                <div className="pt-3 border-t border-black/[0.04] flex items-center justify-between text-[11px] font-bold text-[#1E40AF] group-hover:translate-x-0.5 transition">
                  <span>Detayları ve Arka Planı Oku</span>
                  <BookOpen className="w-3.5 h-3.5" />
                </div>
              </article>
            ))}
          </div>
        ) : (
          /* Haftalık Analiz Sekmesi */
          haftalik && (
            <div className="max-w-3xl mx-auto bg-white border border-black/[0.03] rounded-3xl p-6 sm:p-8 shadow-sm">
              <div className="border-b border-[#0F2942]/10 pb-4 mb-6">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#1E40AF]">HAFTALIK EDİTÖRYAL ANALİZ</span>
                <h2 className="font-serif
