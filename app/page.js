'use client';

import React, { useState, useEffect } from 'react';
import { Bell, BellRing, ChevronDown, ChevronUp, RefreshCw, Sparkles, Share2, Check } from 'lucide-react';
import { supabase } from '../lib/supabase';

const ORNEK_HABERLER = [
  {
    id: 'demo-1',
    baslik: 'Doğu Akdeniz Enerji Koridorunda Yeni Transit Tarife Mutabakatı İmzalandı',
    net_bilgi: 'Bölge ülkelerinin enerji bakanları, deniz altı boru hattı geçişlerinde uygulanacak yeni tarife ve güvenlik protokolünü resmen yürürlüğe koydu.',
    arka_plan: 'Son altı aydır süren teknik müzakereler, küresel LNG tedarik zincirindeki daralmalar nedeniyle hızlandırılmıştı.',
    kilit_aktorler: ['Türkiye Enerji Bakanlığı', 'AB Enerji Komisyonu', 'Doğu Akdeniz Gaz Forumu'],
    olasi_etkiler: [
      'Bölgesel doğalgaz iletim maliyetlerinde %4 ile %6 arasında dengelenme bekleniyor.',
      'Avrupa piyasalarına alternatif arz güvenliği konusunda yeni diplomatik zemin oluştu.'
    ],
    kategori: 'Dış Politika',
    onem_puani: 9,
    created_at: new Date().toISOString()
  },
  {
    id: 'demo-2',
    baslik: 'Merkez Bankası Para Politikası Kurulu Likidite Adımlarını Sıkılaştırdı',
    net_bilgi: 'Bankacılık sistemindeki fazla likiditeyi çekmek amacıyla zorunlu karşılık oranlarında ve depo ihalesi limitlerinde güncellemeye gidildi.',
    arka_plan: 'Enflasyon beklentilerindeki katılığı kırmak ve iç talep dengesini korumak için ek makro ihtiyati tedbirler devreye alındı.',
    kilit_aktorler: ['TCMB', 'Bankacılık Düzenleme ve Denetleme Kurumu', 'Borsa İstanbul'],
    olasi_etkiler: [
      'Kısa vadeli mevduat faizlerinde yukarı yönlü sınırlı hareket görülebilir.',
      'Ticari kredi büyüme hızının hedeflenen patikaya çekilmesi amaçlanıyor.'
    ],
    kategori: 'Ekonomi',
    onem_puani: 8,
    created_at: new Date(Date.now() - 3600000).toISOString()
  }
];

const ORNEK_HAFTALIK = {
  hafta_basligi: 'Haftalık Stratejik Analiz — Küresel Tedarik Hatları ve Bölgesel Diplomasi',
  ozet: 'Bu hafta uluslararası gündemin ana eksenini enerji geçiş güzergahlarının güvenliği, merkez bankalarının sıkı duruş mesajları ve Avrasya hattındaki diplomatik trafik oluşturdu.',
  temalar: [
    {
      baslik: '1. Enerji ve Ticaret Koridorlarında Yeniden Konumlanma',
      detay: 'Doğu Akdeniz ve Karadeniz hattındaki transit anlaşmaları, bölgesel aktörlerin pazarlık gücünü artırırken Avrupa enerji güvenliği açısından kritik eşik oluşturdu.'
    },
    {
      baslik: '2. Küresel Finansal Sıkılaşma ve Gelişen Piyasalar',
      detay: 'Major merkez bankalarının faiz indirim takvimini temkinli tutması, gelişmekte olan ekonomilerde iç likidite yönetimini ön plana çıkardı.'
    }
  ],
  gelecek_hafta: 'Önümüzdeki hafta dışişleri bakanları düzeyindeki bölgesel zirve ve açıklanacak sanayi üretimi verileri piyasaların ve diplomatik çevrelerin ana odağında olacak.'
};

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export default function PerspektifGazete() {
  const [aktifSekme, setAktifSekme] = useState('gunluk');
  const [seciliKategori, setSeciliKategori] = useState('Tümü');
  const [haberler, setHaberler] = useState([]);
  const [haftalik, setHaftalik] = useState(null);
  const [acikDetaylar, setAcikDetaylar] = useState({});
  const [yukleniyor, setYukleniyor] = useState(true);
  const [guncelleniyor, setGuncelleniyor] = useState(false);
  const [bildirimAktif, setBildirimAktif] = useState(false);
  const [bildirimDurum, setBildirimDurum] = useState('');
  const [linkKopyalandi, setLinkKopyalandi] = useState(false);

  const kategoriler = ['Tümü', 'Türkiye', 'Dış Politika', 'Ortadoğu & Avrasya', 'Ekonomi'];

  useEffect(() => {
    verileriGetir();
    if ('Notification' in window && Notification.permission === 'granted') {
      setBildirimAktif(true);
    }
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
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

      if (haberData && haberData.length > 0) {
        setHaberler(haberData);
        setAcikDetaylar({ [haberData[0].id]: true });
      } else {
        setHaberler(ORNEK_HABERLER);
        setAcikDetaylar({ 'demo-1': true });
      }

      const { data: haftalikData } = await supabase
        .from('haftalik_analiz')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1);

      if (haftalikData && haftalikData.length > 0) {
        setHaftalik(haftalikData[0]);
      } else {
        setHaftalik(ORNEK_HAFTALIK);
      }
    } catch {
      setHaberler(ORNEK_HABERLER);
      setHaftalik(ORNEK_HAFTALIK);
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

  async function bildirimleriAc() {
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        setBildirimDurum('Tarayıcı desteklemiyor (iPhone ise önce Ana Ekrana Ekle yapın).');
        return;
      }
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setBildirimDurum('Bildirim izni reddedildi.');
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidKey) {
        setBildirimAktif(true);
        setBildirimDurum('Tarayıcı bildirim izni açıldı.');
        return;
      }
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });
      await fetch('/api/abone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sub),
      });
      setBildirimAktif(true);
      setBildirimDurum('Bildirimler aktif! Kritik gelişmelerde telefonunuza düşecek.');
    } catch {
      setBildirimDurum('Bildirim kaydı sırasında bir hata oluştu.');
    }
  }

  function linkPaylas() {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setLinkKopyalandi(true);
      setTimeout(() => setLinkKopyalandi(false), 2500);
    }
  }

  const toggleDetay = (id) => {
    setAcikDetaylar((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filtrelenmisHaberler =
    seciliKategori === 'Tümü'
      ? haberler
      : haberler.filter((h) => h.kategori === seciliKategori);

  const bugunTarih = new Date().toLocaleDateString('tr-TR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Üst İnce Bilgi Şeridi */}
      <div className="bg-[#0F2942] text-slate-200 text-xs py-1.5 px-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <span className="tracking-wide">{bugunTarih}</span>
          <div className="flex items-center gap-3">
            <button
              onClick={linkPaylas}
              className="flex items-center gap-1 hover:text-white transition"
            >
              {linkKopyalandi ? <Check className="w-3.5 h-3.5 text-sky-300" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{linkKopyalandi ? 'Link Kopyalandı' : 'Paylaş'}</span>
            </button>
            <button
              onClick={bildirimleriAc}
              className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium transition ${
                bildirimAktif
                  ? 'bg-sky-900/80 text-sky-200 border border-sky-700'
                  : 'bg-white text-[#0F2942] hover:bg-slate-100'
              }`}
            >
              {bildirimAktif ? <BellRing className="w-3 h-3" /> : <Bell className="w-3 h-3" />}
              <span>{bildirimAktif ? 'Bildirimler Açık' : 'Bildirimleri Aç'}</span>
            </button>
          </div>
        </div>
      </div>

      {bildirimDurum && (
        <div className="bg-sky-50 border-b border-sky-200 text-[#0F2942] text-xs py-1.5 px-4 text-center">
          {bildirimDurum}
        </div>
      )}

      {/* Gazete Başlığı (Masthead) */}
      <header className="max-w-4xl mx-auto px-4 pt-3 pb-2 border-b-2 border-[#0F2942]">
        <div className="flex items-baseline justify-between">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#0F2942]">
              PERSPEKTİF
            </h1>
            <p className="text-[11px] uppercase tracking-[0.2em] text-slate-500 mt-0.5">
              Ulusal & Uluslararası Strateji ve Haber Bülteni
            </p>
          </div>
          <button
            onClick={simdiTara}
            disabled={guncelleniyor}
            className="flex items-center gap-1.5 text-xs font-medium text-[#0F2942] border border-slate-300 px-2.5 py-1.5 hover:bg-slate-100 transition disabled:opacity-50"
            title="Kaynakları şimdi tara ve yeni haberleri çek"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${guncelleniyor ? 'animate-spin' : ''}`} />
            <span>{guncelleniyor ? 'Taranıyor...' : 'Bülteni Güncelle'}</span>
          </button>
        </div>

        {/* Ana Sekmeler */}
        <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-200">
          <div className="flex gap-6 text-sm font-semibold">
            <button
              onClick={() => setAktifSekme('gunluk')}
              className={`pb-1 border-b-2 transition ${
                aktifSekme === 'gunluk'
                  ? 'border-[#0F2942] text-[#0F2942]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Günlük Akış
            </button>
            <button
              onClick={() => setAktifSekme('haftalik')}
              className={`pb-1 border-b-2 transition flex items-center gap-1.5 ${
                aktifSekme === 'haftalik'
                  ? 'border-[#0F2942] text-[#0F2942]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <span>Haftalık Analiz</span>
              <span className="text-[10px] bg-[#0F2942] text-white px-1.5 py-0.2 rounded-sm">
                PAZAR
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Kategori Filtresi (Sadece Günlük Akışta) */}
      {aktifSekme === 'gunluk' && (
        <nav className="max-w-4xl mx-auto px-4 py-2 border-b border-slate-200 flex gap-2 overflow-x-auto no-scrollbar">
          {kategoriler.map((kat) => (
            <button
              key={kat}
              onClick={() => setSeciliKategori(kat)}
              className={`text-xs px-2.5 py-1 whitespace-nowrap transition ${
                seciliKategori === kat
                  ? 'bg-[#0F2942] text-white font-medium'
                  : 'text-slate-600 hover:bg-slate-200/60'
              }`}
            >
              {kat}
            </button>
          ))}
        </nav>
      )}

      {/* Ana İçerik */}
      <main className="max-w-4xl mx-auto px-4 py-4">
        {yukleniyor ? (
          <div className="py-12 text-center text-sm text-slate-500">Bülten yükleniyor...</div>
        ) : aktifSekme === 'gunluk' ? (
          <div className="divide-y divide-slate-200">
            {filtrelenmisHaberler.map((haber, index) => {
              const detayAcik = !!acikDetaylar[haber.id];
              const mansetMi = index === 0 && seciliKategori === 'Tümü';
              return (
                <article key={haber.id} className={mansetMi ? 'pb-5' : 'py-4'}>
                  <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#1E40AF] mb-1">
                    <span>{haber.kategori}</span>
                    {haber.onem_puani >= 8 && (
                      <>
                        <span>•</span>
                        <span className="text-[#0F2942] bg-sky-100 px-1.5 py-0.2">
                          KRİTİK GELİŞME
                        </span>
                      </>
                    )}
                    <span className="text-slate-400 font-normal ml-auto">
                      {new Date(haber.created_at).toLocaleTimeString('tr-TR', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  {/* Başlık */}
                  <h2
                    className={`font-serif font-bold text-[#0F172A] leading-snug ${
                      mansetMi ? 'text-2xl sm:text-3xl mb-2' : 'text-lg sm:text-xl mb-1.5'
                    }`}
                  >
                    {haber.baslik}
                  </h2>

                  {/* Net Bilgi (Spot) */}
                  <p className="text-sm sm:text-[15px] text-slate-800 leading-relaxed font-medium">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#0F2942] mr-1.5">
                      NET BİLGİ:
                    </span>
                    {haber.net_bilgi}
                  </p>

                  {/* Detay Aç/Kapa */}
                  <button
                    onClick={() => toggleDetay(haber.id)}
                    className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-[#1E40AF] hover:text-[#0F2942] transition"
                  >
                    <span>{detayAcik ? 'Detayları Gizle' : 'Arka Plan & Detayları Oku'}</span>
                    {detayAcik ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>

                  {/* Genişletilmiş Gazete Analiz Detayı */}
                  {detayAcik && (
                    <div className="mt-3 pl-3.5 border-l-2 border-[#0F2942] bg-slate-50/80 py-2.5 pr-3 space-y-2.5 text-sm text-slate-700">
                      {haber.arka_plan && (
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-900 block mb-0.5">
                            Arka Plan
                          </span>
                          <p className="leading-relaxed">{haber.arka_plan}</p>
                        </div>
                      )}

                      {haber.kilit_aktorler && haber.kilit_aktorler.length > 0 && (
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-900 block mb-1">
                            Kilit Aktörler
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {haber.kilit_aktorler.map((aktor, i) => (
                              <span
                                key={i}
                                className="text-xs bg-white border border-slate-200 px-2 py-0.5 text-slate-700"
                              >
                                {aktor}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {haber.olasi_etkiler && haber.olasi_etkiler.length > 0 && (
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-900 block mb-0.5">
                            Olası Etkiler & Beklentiler
                          </span>
                          <ul className="list-disc list-inside space-y-1 text-slate-700">
                            {haber.olasi_etkiler.map((etki, i) => (
                              <li key={i}>{etki}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          /* Haftalık Analiz Sekmesi */
          haftalik && (
            <div className="space-y-5">
              <div className="border-b border-slate-300 pb-4">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1E40AF] mb-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Haftalık Editoryal Dosya</span>
                </div>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#0F2942] leading-tight mb-2">
                  {haftalik.hafta_basligi}
                </h2>
                <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
                  {haftalik.ozet}
                </p>
              </div>

              <div className="space-y-4">
                {haftalik.temalar &&
                  haftalik.temalar.map((tema, idx) => (
                    <div key={idx} className="border-l-2 border-[#1E40AF] pl-3.5 py-1">
                      <h3 className="font-serif font-bold text-lg text-[#0F172A] mb-1">
                        {tema.baslik}
                      </h3>
                      <p className="text-sm text-slate-700 leading-relaxed">{tema.detay}</p>
                    </div>
                  ))}
              </div>

              {haftalik.gelecek_hafta && (
                <div className="bg-[#0F2942] text-white p-4">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-sky-300 block mb-1">
                    Önümüzdeki Hafta Ne Bekleniyor?
                  </span>
                  <p className="text-sm leading-relaxed text-slate-100">
                    {haftalik.gelecek_hafta}
                  </p>
                </div>
              )}
            </div>
          )
        )}
      </main>
    </div>
  );
}
