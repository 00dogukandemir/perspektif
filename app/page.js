'use client';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  RefreshCw, Check, ExternalLink, ChevronRight, User, Bookmark,
  LogOut, Heart, MessageSquare, Trash2, Bell, BellRing, Search, X,
  Volume2, Square, Download, History, BookOpen, Activity,
  Folder, FolderPlus, Sparkles, Copy, Filter, Compass, EyeOff,
  TrendingUp, TrendingDown, CheckCircle2, AlertCircle, Headphones,
  ThumbsUp, ThumbsDown, GitCommit
} from 'lucide-react';
import { supabase } from '../lib/supabase';

const RENKLER = {
  'Türkiye': { b: 'border-l-rose-700', t: 'bg-rose-50 text-rose-800' },
  'Dış Politika': { b: 'border-l-blue-800', t: 'bg-blue-50 text-blue-900' },
  'Ortadoğu & Avrasya': { b: 'border-l-amber-700', t: 'bg-amber-50 text-amber-900' },
  'Ekonomi': { b: 'border-l-emerald-800', t: 'bg-emerald-50 text-emerald-900' },
};

const KAVRAM_SOZLUGU = {
  'realpolitik': 'İdeolojik veya ahlaki ilkelerden ziyade devletin somut ulusal çıkarlarına, güç dengelerine ve pratik koşullara dayanan dış politika yaklaşımı.',
  'yumuşak güç': 'Bir devletin askeri zorlama veya ekonomik yaptırım yerine kültür, diplomasi ve siyasi değer aracılığıyla diğer aktörleri etkileme kapasitesi.',
  'angajman': 'İki veya daha fazla devlet arasında diplomatik, ekonomik ya da askeri düzeyde kurulan doğrudan temas ve karşılıklı bağımlılık süreci.',
  'vekalet savaşı': 'Büyük güçlerin doğrudan karşı karşıya gelmek yerine bölgesel aktörleri, milisleri veya üçüncü ülkeleri destekleyerek yürüttüğü çatışma biçimi.',
  'parasal sıkılaşma': 'Merkez bankalarının enflasyonu dizginlemek amacıyla faiz oranlarını yükseltmesi ve piyasadaki para arzını daraltması politikası.',
  'yaptırım': 'Uluslararası hukuka aykırı davranan veya stratejik tehdit oluşturan bir devlete uygulanan ticari, mali ve diplomatik kısıtlamalar bütünü.',
  'statüko': 'Uluslararası sistemde veya belirli bir bölgede mevcut olan siyasi, hukuki ve güç dengesi durumunun korunması hali.',
  'caydırıcılık': 'Bir aktörün olası saldırı veya hamlesini, göreceği zararın elde edeceği kazançtan büyük olacağını göstererek engelleme stratejisi.',
  'jeopolitik': 'Coğrafi konum, doğal kaynaklar ve sınırların devletlerin dış politika ve güvenlik stratejileri üzerindeki belirleyici etkisi.',
  'çok taraflılık': 'Küresel veya bölgesel sorunların tek taraflı adımlar yerine uluslararası örgütler ve koalisyonlar aracılığıyla çözülmesi ilkesi.',
  'egemenlik': 'Bir devletin kendi sınırları içinde en üstün otoriteye sahip olması ve dış müdahaleye kapalı bağımsız karar alma yetkisi.',
  'enflasyon': 'Mal ve hizmetlerin genel fiyat düzeyindeki sürekli artış ve buna bağlı olarak ulusal para biriminin alım gücündeki düşüş.',
};

const GAZETE_FONTU = { fontFamily: 'Georgia, "Times New Roman", Times, serif' };
const SAYFA_BOYUTU = 25;

function kaynakAdiBul(url) {
  if (!url) return '';
  const u = url.toLowerCase();
  if (u.includes('euronews')) return 'Euronews';
  if (u.includes('politico')) return 'Politico';
  if (u.includes('france24')) return 'France 24';
  if (u.includes('dw.com')) return 'DW';
  if (u.includes('aljazeera')) return 'Al Jazeera';
  if (u.includes('middleeasteye')) return 'Middle East Eye';
  if (u.includes('thediplomat')) return 'The Diplomat';
  if (u.includes('aa.com.tr')) return 'AA';
  if (u.includes('bbc')) return 'BBC';
  if (u.includes('trthaber')) return 'TRT';
  try { return new URL(url).hostname.replace('www.', '').split('.')[0]; } catch { return ''; }
}

function aktorKisalt(metin) {
  const parcalar = metin.split('(');
  const isim = parcalar[0].trim();
  let rol = parcalar[1] ? parcalar[1].replace(')', '').trim() : '';
  if (rol.length > 22) rol = rol.slice(0, 20).trim() + '…';
  return { isim, rol };
}

function kelimeCikar(metin) {
  if (!metin) return [];
  const durakKelimeler = new Set(['ve', 'ile', 'için', 'bir', 'bu', 'da', 'de', 'olan', 'olarak', 'göre', 'daha', 'yeni', 'son', 'üzerine', 'karşı', 'arasında', 'karar', 'açıklama']);
  return metin
    .toLowerCase()
    .replace(/[^\p{L}\s]/gu, ' ')
    .split(/\s+/)
    .filter((k) => k.length > 3 && !durakKelimeler.has(k));
}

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
  const [sekme, setSekme] = useState('gunluk');
  const [kategori, setKategori] = useState('Tümü');
  const [haberler, setHaberler] = useState([]);
  const [haftalik, setHaftalik] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [dahaFazlaYukleniyor, setDahaFazlaYukleniyor] = useState(false);
  const [dahaFazlaVar, setDahaFazlaVar] = useState(true);
  const [guncelleniyor, setGuncelleniyor] = useState(false);

  const [aramaAcik, setAramaAcik] = useState(false);
  const [aramaMetni, setAramaMetni] = useState('');
  const [arsivAramaSonuclari, setArsivAramaSonuclari] = useState(null);
  const [araniyor, setAraniyor] = useState(false);
  const aramaInputRef = useRef(null);

  const [detay, setDetay] = useState(null);
  const [perspektifSekme, setPerspektifSekme] = useState('kor_nokta');
  const [modalAcik, setModalAcik] = useState(false);
  const [okunanlar, setOkunanlar] = useState([]);
  const [mesaj, setMesaj] = useState('');

  // Kriz Zaman Tüneli Modalı
  const [zamanTuneliAcik, setZamanTuneliAcik] = useState(false);
  const [zamanTuneliKonu, setZamanTuneliKonu] = useState('');
  const [zamanTuneliHaberler, setZamanTuneliHaberler] = useState([]);
  const [zamanTuneliYukleniyor, setZamanTuneliYukleniyor] = useState(false);

  // Öngörü Oylaması State'leri
  const [ongoruOylari, setOngoruOylari] = useState({ katiliyorum: 0, gerceklesmez: 0 });
  const [kullaniciOngoruOyu, setKullaniciOngoruOyu] = useState(null);
  const [oyIsleniyor, setOyIsleniyor] = useState(false);

  const [seciliKavram, setSeciliKavram] = useState(null);
  const [sesliOkunuyor, setSesliOkunuyor] = useState(false);

  // Sabah Brifingi State'leri
  const [brifingYukleniyor, setBrifingYukleniyor] = useState(false);
  const [brifingMetni, setBrifingMetni] = useState('');
  const [brifingAcik, setBrifingAcik] = useState(false);
  const [brifingCalisiyor, setBrifingCalisiyor] = useState(false);

  const [bildirimAktif, setBildirimAktif] = useState(false);
  const [bildirimOnayModal, setBildirimOnayModal] = useState(false);
  const [bildirimIslemde, setBildirimIslemde] = useState(false);

  const [kullanici, setKullanici] = useState(null);
  const [kullaniciAdSoyad, setKullaniciAdSoyad] = useState('');
  const [authModal, setAuthModal] = useState(false);
  const [authMod, setAuthMod] = useState('giris');
  const [adSoyad, setAdSoyad] = useState('');
  const [dogumTarihi, setDogumTarihi] = useState('');
  const [email, setEmail] = useState('');
  const [sifre, setSifre] = useState('');
  const [authYukleniyor, setAuthYukleniyor] = useState(false);

  const [kayitlarMap, setKayitlarMap] = useState({});
  const [arsivHaberler, setArsivHaberler] = useState([]);
  const [aktifNot, setAktifNot] = useState('');
  const [aktifKlasor, setAktifKlasor] = useState('Genel');
  const [yeniKlasorInputAcik, setYeniKlasorInputAcik] = useState(false);
  const [yeniKlasorAdi, setYeniKlasorAdi] = useState('');
  const [notKaydediliyor, setNotKaydediliyor] = useState(false);

  const [dosyamKlasorFiltre, setDosyamKlasorFiltre] = useState('Tümü');
  const [dosyamDurumFiltre, setDosyamDurumFiltre] = useState('tumu');
  const [dosyamArama, setDosyamArama] = useState('');
  const [sentezYukleniyor, setSentezYukleniyor] = useState(false);
  const [dosyaSentezRaporu, setDosyaSentezRaporu] = useState(null);

  const [begeniSayilari, setBegeniSayilari] = useState({});
  const [kullaniciBegenileri, setKullaniciBegenileri] = useState(new Set());
  const [yorumSayilari, setYorumSayilari] = useState({});
  const [aktifYorumlar, setAktifYorumlar] = useState([]);
  const [yeniYorum, setYeniYorum] = useState('');
  const [yorumGonderiliyor, setYorumGonderiliyor] = useState(false);

  const kategoriler = ['Tümü', 'Türkiye', 'Dış Politika', 'Ortadoğu & Avrasya', 'Ekonomi'];

  useEffect(() => {
    verileriGetir();
    if (typeof window !== 'undefined') {
      try { setOkunanlar(JSON.parse(localStorage.getItem('perspektif_okunanlar') || '[]')); } catch {}

      // Sabah 09:00 bildiriminden gelindiyse (?brifing=1) brifingi otomatik hazırla ve aç
      const params = new URLSearchParams(window.location.search);
      if (params.get('brifing') === '1') {
        sabahBrifingiBaslat(true);
        window.history.replaceState({}, '', '/');
      }

      if ('serviceWorker' in navigator) {
        navigator.serviceWorker
          .register('/sw.js')
          .then(async (reg) => {
            if ('Notification' in window && Notification.permission === 'granted') {
              const sub = await reg.pushManager.getSubscription();
              if (sub) setBildirimAktif(true);
            }
          })
          .catch(() => {});
      }
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setKullanici(session.user);
        kullaniciVerileriniGetir(session.user);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user || null;
      setKullanici(u);
      if (u) kullaniciVerileriniGetir(u);
      else {
        setKullaniciAdSoyad('');
        setKayitlarMap({});
        setArsivHaberler([]);
        setKullaniciBegenileri(new Set());
        setDosyaSentezRaporu(null);
      }
    });

    return () => {
      subscription.unsubscribe();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    const q = aramaMetni.trim();
    if (!q) {
      setArsivAramaSonuclari(null);
      setAraniyor(false);
      return;
    }

    const timer = setTimeout(async () => {
      setAraniyor(true);
      try {
        const { data } = await supabase
          .from('haberler')
          .select('*')
          .or(`baslik.ilike.%${q}%,net_bilgi.ilike.%${q}%,arka_plan.ilike.%${q}%`)
          .order('created_at', { ascending: false })
          .limit(30);

        const qLower = q.toLowerCase();
        const aktorEslesenler = haberler.filter((h) =>
          (h.kilit_aktorler || []).some((a) => a.toLowerCase().includes(qLower))
        );

        const birlesikMap = new Map();
        [...aktorEslesenler, ...(data || [])].forEach((item) => birlesikMap.set(item.id, item));
        const sonuclar = Array.from(birlesikMap.values());
        setArsivAramaSonuclari(sonuclar);
        if (sonuclar.length > 0) {
          etkilesimleriGetir(sonuclar.map((x) => x.id), kullanici?.id);
        }
      } catch (e) {
        console.error(e);
      }
      setAraniyor(false);
    }, 350);

    return () => clearTimeout(timer);
  }, [aramaMetni]);

  function aramaAcKapat(opsiyonelSorgu) {
    if (typeof opsiyonelSorgu === 'string' && opsiyonelSorgu.length > 0) {
      setSekme('gunluk');
      setAramaAcik(true);
      setAramaMetni(opsiyonelSorgu);
      return;
    }
    if (aramaAcik) {
      setAramaAcik(false);
      setAramaMetni('');
      setArsivAramaSonuclari(null);
    } else {
      setSekme('gunluk');
      setAramaAcik(true);
      setTimeout(() => aramaInputRef.current?.focus(), 60);
    }
  }

  async function sabahBrifingiBaslat(sadeceMetinAc = false) {
    if (!sadeceMetinAc && (typeof window === 'undefined' || !('speechSynthesis' in window))) {
      uyari('Tarayıcınız sesli okumayı desteklemiyor.');
      return;
    }

    if (!sadeceMetinAc && brifingCalisiyor) {
      window.speechSynthesis.cancel();
      setBrifingCalisiyor(false);
      return;
    }

    if (brifingMetni) {
      setBrifingAcik(true);
      if (!sadeceMetinAc) sesliMetinOku(brifingMetni, true);
      return;
    }

    setBrifingYukleniyor(true);
    try {
      const res = await fetch('/api/sabah-brifingi');
      const data = await res.json();
      if (res.ok && data.metin) {
        setBrifingMetni(data.metin);
        setBrifingAcik(true);
        if (!sadeceMetinAc) sesliMetinOku(data.metin, true);
      } else {
        uyari(data.error || 'Brifing hazırlanamadı.');
      }
    } catch {
      uyari('Brifing bağlantısı kurulamadı.');
    }
    setBrifingYukleniyor(false);
  }

  function sesliMetinOku(metin, brifingMi = false) {
    window.speechSynthesis.cancel();
    setSesliOkunuyor(false);
    setBrifingCalisiyor(false);

    const utterance = new SpeechSynthesisUtterance(metin);
    utterance.lang = 'tr-TR';
    utterance.rate = 1.3;
    utterance.onend = () => {
      setSesliOkunuyor(false);
      setBrifingCalisiyor(false);
    };
    utterance.onerror = () => {
      setSesliOkunuyor(false);
      setBrifingCalisiyor(false);
    };

    if (brifingMi) setBrifingCalisiyor(true);
    else setSesliOkunuyor(true);

    window.speechSynthesis.speak(utterance);
  }

  async function krizZamanTuneliAc(konuEtiketi, kaynakHaber) {
    if (!konuEtiketi) return;
    setZamanTuneliKonu(konuEtiketi);
    setZamanTuneliAcik(true);
    setZamanTuneliYukleniyor(true);

    try {
      const temizKonu = konuEtiketi.split('(')[0].trim();
      const { data } = await supabase
        .from('haberler')
        .select('id, kategori, baslik, net_bilgi, onem_puani, created_at, ongoruler')
        .or(`baslik.ilike.%${temizKonu}%,net_bilgi.ilike.%${temizKonu}%,arka_plan.ilike.%${temizKonu}%`)
        .order('created_at', { ascending: true })
        .limit(20);

      const sonuc = data && data.length > 0 ? data : kaynakHaber ? [kaynakHaber] : [];
      setZamanTuneliHaberler(sonuc);
    } catch {
      setZamanTuneliHaberler(kaynakHaber ? [kaynakHaber] : []);
    }
    setZamanTuneliYukleniyor(false);
  }

  async function ongoruOylariGetir(haberId, userId) {
    setOngoruOylari({ katiliyorum: 0, gerceklesmez: 0 });
    setKullaniciOngoruOyu(null);

    const { data } = await supabase
      .from('ongoru_oylari')
      .select('user_id, oy')
      .eq('haber_id', haberId);

    if (data) {
      let kat = 0;
      let ger = 0;
      let benimOyum = null;
      data.forEach((row) => {
        if (row.oy === 'katiliyorum') kat++;
        if (row.oy === 'gerceklesmez') ger++;
        if (userId && row.user_id === userId) benimOyum = row.oy;
      });
      setOngoruOylari({ katiliyorum: kat, gerceklesmez: ger });
      setKullaniciOngoruOyu(benimOyum);
    }
  }

  async function ongoruOyVer(secim) {
    if (!detay) return;
    if (!kullanici) {
      setAuthModal(true);
      uyari('Öngörü oylamasına katılmak için giriş yapın.');
      return;
    }
    if (oyIsleniyor) return;

    setOyIsleniyor(true);
    const oncekiOy = kullaniciOngoruOyu;

    if (oncekiOy === secim) {
      // Oyu geri çek
      setKullaniciOngoruOyu(null);
      setOngoruOylari((prev) => ({ ...prev, [secim]: Math.max(0, prev[secim] - 1) }));
      await supabase
        .from('ongoru_oylari')
        .delete()
        .eq('haber_id', detay.id)
        .eq('user_id', kullanici.id);
    } else {
      // Yeni oy ver veya değiştir
      setKullaniciOngoruOyu(secim);
      setOngoruOylari((prev) => ({
        katiliyorum: prev.katiliyorum + (secim === 'katiliyorum' ? 1 : 0) - (oncekiOy === 'katiliyorum' ? 1 : 0),
        gerceklesmez: prev.gerceklesmez + (secim === 'gerceklesmez' ? 1 : 0) - (oncekiOy === 'gerceklesmez' ? 1 : 0),
      }));
      await supabase.from('ongoru_oylari').upsert(
        { haber_id: detay.id, user_id: kullanici.id, oy: secim },
        { onConflict: 'haber_id,user_id' }
      );
    }
    setOyIsleniyor(false);
  }

  const gununNabzi = useMemo(() => {
    if (!haberler || haberler.length === 0) return null;
    const sonHaberler = haberler.slice(0, 20);
    const aktorSayac = {};
    let kritikSayisi = 0;

    sonHaberler.forEach((h) => {
      if ((h.onem_puani || 0) >= 8) kritikSayisi++;
      (h.kilit_aktorler || []).forEach((a) => {
        const isim = a.split('(')[0].trim();
        if (isim.length > 1) {
          aktorSayac[isim] = (aktorSayac[isim] || 0) + 1;
        }
      });
    });

    const topAktorler = Object.entries(aktorSayac)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([isim]) => isim);

    return { topAktorler, kritikSayisi };
  }, [haberler]);

  const dosyamKlasorleri = useMemo(() => {
    const set = new Set(['Genel']);
    arsivHaberler.forEach((h) => {
      const k = kayitlarMap[h.id]?.klasor?.trim();
      if (k) set.add(k);
    });
    return Array.from(set);
  }, [arsivHaberler, kayitlarMap]);

  const dosyamIstatistik = useMemo(() => {
    if (arsivHaberler.length === 0) return null;
    let notluSayisi = 0;
    const aktorSayac = {};

    arsivHaberler.forEach((h) => {
      if (kayitlarMap[h.id]?.kisisel_not?.trim()) notluSayisi++;
      (h.kilit_aktorler || []).forEach((a) => {
        const isim = a.split('(')[0].trim();
        if (isim.length > 1) {
          aktorSayac[isim] = (aktorSayac[isim] || 0) + 1;
        }
      });
    });

    const topAktorler = Object.entries(aktorSayac)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([isim, sayi]) => ({ isim, sayi }));

    return {
      toplam: arsivHaberler.length,
      notluSayisi,
      topAktorler,
    };
  }, [arsivHaberler, kayitlarMap]);

  const filtrelenmisDosyam = useMemo(() => {
    return arsivHaberler.filter((h) => {
      const kayit = kayitlarMap[h.id] || {};
      const klasor = kayit.klasor || 'Genel';

      if (dosyamKlasorFiltre !== 'Tümü' && klasor !== dosyamKlasorFiltre) return false;
      if (dosyamDurumFiltre === 'notlu' && !kayit.kisisel_not?.trim()) return false;
      if (dosyamDurumFiltre === 'kritik' && (h.onem_puani || 0) < 8) return false;

      if (dosyamArama.trim()) {
        const q = dosyamArama.toLowerCase();
        const metinHavuzu = `${h.baslik} ${h.net_bilgi} ${kayit.kisisel_not || ''} ${(h.kilit_aktorler || []).join(' ')}`.toLowerCase();
        if (!metinHavuzu.includes(q)) return false;
      }

      return true;
    });
  }, [arsivHaberler, kayitlarMap, dosyamKlasorFiltre, dosyamDurumFiltre, dosyamArama]);

  const iliskiliGecmisHaberler = useMemo(() => {
    if (!detay || haberler.length < 2) return [];
    const hedefAktorler = new Set(
      (detay.kilit_aktorler || []).map((a) => a.split('(')[0].trim().toLowerCase()).filter((x) => x.length > 2)
    );
    const hedefKelimeler = new Set(kelimeCikar(detay.baslik));

    return haberler
      .filter((h) => h.id !== detay.id)
      .map((h) => {
        let skor = 0;
        const hAktorler = (h.kilit_aktorler || []).map((a) => a.split('(')[0].trim().toLowerCase());
        hAktorler.forEach((a) => { if (hedefAktorler.has(a)) skor += 3; });

        const hKelimeler = kelimeCikar(h.baslik);
        hKelimeler.forEach((k) => { if (hedefKelimeler.has(k)) skor += 1; });

        return { haber: h, skor };
      })
      .filter((x) => x.skor >= 3)
      .sort((a, b) => b.skor - a.skor)
      .slice(0, 3)
      .map((x) => x.haber);
  }, [detay, haberler]);

  function kavramliMetinRender(metin) {
    const terimler = Object.keys(KAVRAM_SOZLUGU);
    const regex = new RegExp(`\\b(${terimler.join('|')})\\b`, 'gi');
    const parcalar = metin.split(regex);

    return parcalar.map((parca, idx) => {
      const kucuk = parca.toLowerCase();
      if (KAVRAM_SOZLUGU[kucuk]) {
        return (
          <button
            key={idx}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSeciliKavram({ terim: parca, aciklama: KAVRAM_SOZLUGU[kucuk] });
            }}
            className="underline decoration-dotted decoration-blue-700/80 underline-offset-4 bg-blue-50/60 hover:bg-blue-100/80 text-slate-950 font-medium px-1 rounded-xs transition cursor-help"
            title="Kavram tanımını gör"
          >
            {parca}
          </button>
        );
      }
      return <React.Fragment key={idx}>{parca}</React.Fragment>;
    });
  }

  function sesliOkumaDegistir() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !detay) {
      uyari('Tarayıcınız sesli okumayı desteklemiyor.');
      return;
    }

    if (sesliOkunuyor) {
      window.speechSynthesis.cancel();
      setSesliOkunuyor(false);
      return;
    }

    const korNoktaMetin = detay.karsit_tezler?.kor_nokta ? `Perde arkası kör nokta: ${detay.karsit_tezler.kor_nokta}. ` : '';
    const turkiyeMetin = detay.somut_etki?.turkiye_etkisi ? `Türkiye'ye etkisi: ${detay.somut_etki.turkiye_etkisi}. ` : '';
    const okunacakMetin = `${detay.baslik}. ${detay.net_bilgi}. ${detay.arka_plan || ''}. ${korNoktaMetin}${turkiyeMetin}`;
    sesliMetinOku(okunacakMetin, false);
  }

  function akademikRaporOlustur() {
    const hedefListe = filtrelenmisDosyam.length > 0 ? filtrelenmisDosyam : arsivHaberler;
    if (hedefListe.length === 0) return '';

    const bugun = new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    const baslikEtiketi = dosyamKlasorFiltre !== 'Tümü' ? `Klasör: ${dosyamKlasorFiltre}` : 'Tüm Araştırma Kayıtları';

    let md = `# PERSPEKTİF — ARAŞTIRMA VE ANALİZ DOSYASI\n`;
    md += `**Kapsam:** ${baslikEtiketi} | **Tarih:** ${bugun} | **Kayıt Sayısı:** ${hedefListe.length}\n\n---\n\n`;

    if (dosyaSentezRaporu) {
      md += `## YÖNETİCİ ÖZETİ & YAPAY ZEKA DOSYA SENTEZİ\n`;
      md += `### ${dosyaSentezRaporu.rapor_basligi}\n\n`;
      md += `${dosyaSentezRaporu.ana_tez}\n\n`;
      (dosyaSentezRaporu.tematik_baglantilar || []).forEach((t) => {
        md += `* **${t.alt_baslik}:** ${t.analiz}\n`;
      });
      if (dosyaSentezRaporu.sonuc_ve_ongoru) {
        md += `\n> **Stratejik Öngörü:** ${dosyaSentezRaporu.sonuc_ve_ongoru}\n`;
      }
      md += `\n---\n\n`;
    }

    md += `## VAKA KAYITLARI VE ARAŞTIRMA NOTLARI\n\n`;
    hedefListe.forEach((h, i) => {
      const kayit = kayitlarMap[h.id] || {};
      const tarih = new Date(h.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
      md += `### ${i + 1}. ${h.baslik}\n`;
      md += `- **Kategori:** ${h.kategori} | **Klasör:** ${kayit.klasor || 'Genel'} | **Tarih:** ${tarih}\n`;
      md += `- **Özet:** ${h.net_bilgi}\n`;
      if (h.karsit_tezler?.kor_nokta) {
        md += `- **Kör Nokta:** ${h.karsit_tezler.kor_nokta}\n`;
      }
      if (h.somut_etki?.turkiye_etkisi) {
        md += `- **Türkiye Etkisi:** ${h.somut_etki.turkiye_etkisi}\n`;
      }
      if (kayit.kisisel_not?.trim()) {
        md += `\n> **Araştırmacı Notu:** ${kayit.kisisel_not.trim()}\n`;
      }
      md += `\n`;
    });

    md += `---\n\n## KAYNAKÇA\n\n`;
    hedefListe.forEach((h, i) => {
      const kurum = kaynakAdiBul(h.kaynak_url) || 'PERSPEKTİF Arşivi';
      const yayinTarihi = new Date(h.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
      md += `${i + 1}. ${kurum}. (${yayinTarihi}). *${h.baslik}*. Erişim Tarihi: ${bugun}${h.kaynak_url ? `, ${h.kaynak_url}` : ''}\n`;
    });

    return md;
  }

  function dosyamiMarkdownIndir() {
    const icerik = akademikRaporOlustur();
    if (!icerik) return;

    const blob = new Blob([icerik], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const dosyaAdi = dosyamKlasorFiltre !== 'Tümü'
      ? `Perspektif-${dosyamKlasorFiltre.replace(/\s+/g, '-')}-${new Date().toISOString().slice(0, 10)}.md`
      : `Perspektif-Arastirma-Dosyasi-${new Date().toISOString().slice(0, 10)}.md`;
    a.download = dosyaAdi;
    a.click();
    URL.revokeObjectURL(url);
    uyari('Kaynakçalı akademik rapor (.md) indirildi.');
  }

  async function dosyamiPanoyaKopyala() {
    const icerik = akademikRaporOlustur();
    if (!icerik) return;
    try {
      await navigator.clipboard.writeText(icerik);
      uyari('Dosya raporu ve kaynakça panoya kopyalandı.');
    } catch {
      uyari('Panoya kopyalama başarısız.');
    }
  }

  async function dosyaSenteziUret() {
    const hedefListe = filtrelenmisDosyam.length > 0 ? filtrelenmisDosyam : arsivHaberler;
    if (hedefListe.length === 0 || sentezYukleniyor) return;

    setSentezYukleniyor(true);
    try {
      const payloadHaberler = hedefListe.slice(0, 15).map((h) => ({
        kategori: h.kategori,
        baslik: h.baslik,
        net_bilgi: h.net_bilgi,
        arka_plan: h.arka_plan,
        tarih: new Date(h.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }),
        kisisel_not: kayitlarMap[h.id]?.kisisel_not || '',
      }));

      const res = await fetch('/api/dosya-sentez', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          haberler: payloadHaberler,
          klasorAdi: dosyamKlasorFiltre !== 'Tümü' ? dosyamKlasorFiltre : 'Kişisel Araştırma Dosyası',
        }),
      });

      const data = await res.json();
      if (res.ok && data.sentez) {
        setDosyaSentezRaporu(data.sentez);
        uyari('Dosya sentezi başarıyla oluşturuldu.');
      } else {
        uyari(data.error || 'Sentez oluşturulamadı.');
      }
    } catch {
      uyari('Bağlantı hatası nedeniyle sentez üretilemedi.');
    }
    setSentezYukleniyor(false);
  }

  async function bildirimTiklandi() {
    if (bildirimIslemde) return;

    if (bildirimAktif) {
      setBildirimOnayModal(true);
      return;
    }

    if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) {
      uyari('Bu tarayıcı bildirimleri desteklemiyor. iPhone için Ana Ekrana Ekle kullanın.');
      return;
    }

    setBildirimIslemde(true);
    try {
      const izin = await Notification.requestPermission();
      if (izin !== 'granted') {
        uyari('Bildirim izni verilmedi. Tarayıcı ayarlarından açabilirsiniz.');
        setBildirimIslemde(false);
        return;
      }

      const vapidPublicKey = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '').replace(/['"\s]/g, '');
      if (!vapidPublicKey) {
        uyari('VAPID anahtarı eksik (Vercel ayarlarını kontrol edin).');
        setBildirimIslemde(false);
        return;
      }

      const reg = await navigator.serviceWorker.ready;
      const eskiSub = await reg.pushManager.getSubscription();
      if (eskiSub) {
        await eskiSub.unsubscribe();
      }

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });

      const res = await fetch('/api/bildirim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription: sub.toJSON(), userId: kullanici?.id || null }),
      });

      const sonuc = await res.json();

      if (res.ok) {
        setBildirimAktif(true);
        uyari('Kritik gelişme ve sabah 09:00 brifing bildirimleri açıldı.');
      } else {
        uyari('Hata: ' + (sonuc.error || 'Abonelik kaydedilemedi.'));
      }
    } catch (err) {
      uyari('Bildirim hatası: ' + (err.message || 'Desteklenmiyor'));
    }
    setBildirimIslemde(false);
  }

  async function bildirimKapatOnaylandi() {
    setBildirimIslemde(true);
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          const endpoint = sub.endpoint;
          await sub.unsubscribe();
          await fetch('/api/bildirim', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ endpoint }),
          });
        }
      }
      setBildirimAktif(false);
      setBildirimOnayModal(false);
      uyari('Bildirimler bu cihaz için kapatıldı.');
    } catch (err) {
      uyari('Kapatma hatası: ' + (err.message || 'İşlem başarısız.'));
    }
    setBildirimIslemde(false);
  }

  async function etkilesimleriGetir(haberIds, userId) {
    if (!haberIds || haberIds.length === 0) return;

    const { data: begeniler } = await supabase
      .from('haber_begenileri')
      .select('haber_id, user_id')
      .in('haber_id', haberIds);

    if (begeniler) {
      const sayilar = {};
      const benimkiler = new Set();
      begeniler.forEach((b) => {
        sayilar[b.haber_id] = (sayilar[b.haber_id] || 0) + 1;
        if (userId && b.user_id === userId) benimkiler.add(b.haber_id);
      });
      setBegeniSayilari((prev) => ({ ...prev, ...sayilar }));
      if (userId) setKullaniciBegenileri((prev) => new Set([...prev, ...benimkiler]));
    }

    const { data: yorumlar } = await supabase
      .from('haber_yorumlari')
      .select('haber_id')
      .in('haber_id', haberIds);

    if (yorumlar) {
      const ySayilar = {};
      yorumlar.forEach((y) => { ySayilar[y.haber_id] = (ySayilar[y.haber_id] || 0) + 1; });
      setYorumSayilari((prev) => ({ ...prev, ...ySayilar }));
    }
  }

  async function kullaniciVerileriniGetir(userObj) {
    const userId = userObj.id;

    const { data: profil } = await supabase
      .from('profiller')
      .select('ad_soyad')
      .eq('id', userId)
      .maybeSingle();

    const gorunenAd =
      profil?.ad_soyad ||
      userObj.user_metadata?.ad_soyad ||
      (userObj.email ? userObj.email.split('@')[0] : 'Okuyucu');
    setKullaniciAdSoyad(gorunenAd);

    const { data } = await supabase
      .from('kullanici_kayitlari')
      .select('*, haberler(*)')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (data) {
      const map = {};
      const okunanIds = new Set(okunanlar);
      const arsiv = [];
      data.forEach((item) => {
        map[item.haber_id] = {
          kayitli: item.kayitli,
          okundu: item.okundu,
          kisisel_not: item.kisisel_not || '',
          klasor: item.klasor || 'Genel',
        };
        if (item.okundu) okunanIds.add(item.haber_id);
        if (item.kayitli && item.haberler) arsiv.push(item.haberler);
      });
      setKayitlarMap(map);
      setOkunanlar(Array.from(okunanIds));
      setArsivHaberler(arsiv);
    }

    const { data: bData } = await supabase.from('haber_begenileri').select('haber_id').eq('user_id', userId);
    if (bData) setKullaniciBegenileri(new Set(bData.map((x) => x.haber_id)));
  }

  const ilgiProfili = useMemo(() => {
    const ilgilenilenIdler = new Set([...kullaniciBegenileri]);
    Object.entries(kayitlarMap).forEach(([id, val]) => {
      if (val.kayitli || (val.kisisel_not && val.kisisel_not.trim().length > 0)) {
        ilgilenilenIdler.add(id);
      }
    });

    if (ilgilenilenIdler.size === 0) return { aktif: false, kategoriler: {}, kelimeler: new Set(), aktorler: new Set(), ilgilenilenIdler };

    const tumKaynakHaberler = [...haberler, ...arsivHaberler];
    const kategoriSayac = {};
    const kelimeler = new Set();
    const aktorler = new Set();

    tumKaynakHaberler.forEach((h) => {
      if (ilgilenilenIdler.has(h.id)) {
        kategoriSayac[h.kategori] = (kategoriSayac[h.kategori] || 0) + 1;
        kelimeCikar(h.baslik).forEach((k) => kelimeler.add(k));
        (h.kilit_aktorler || []).forEach((a) => {
          const isim = a.split('(')[0].trim().toLowerCase();
          if (isim.length > 2) aktorler.add(isim);
        });
      }
    });

    return { aktif: true, kategoriler: kategoriSayac, kelimeler, aktorler, ilgilenilenIdler };
  }, [kullaniciBegenileri, kayitlarMap, haberler, arsivHaberler]);

  function ilginiziCekebilirMi(haber) {
    if (!kullanici || !ilgiProfili.aktif) return false;
    if (ilgiProfili.ilgilenilenIdler.has(haber.id) || okunanlar.includes(haber.id)) return false;

    let skor = 0;
    if ((ilgiProfili.kategoriler[haber.kategori] || 0) >= 2) skor += 1;

    const baslikKelimeleri = kelimeCikar(haber.baslik);
    let ortakKelime = 0;
    baslikKelimeleri.forEach((k) => {
      if (ilgiProfili.kelimeler.has(k)) ortakKelime++;
    });
    if (ortakKelime >= 1) skor += 2;

    const haberAktorleri = (haber.kilit_aktorler || []).map((a) => a.split('(')[0].trim().toLowerCase());
    if (haberAktorleri.some((a) => ilgiProfili.aktorler.has(a))) skor += 2;

    return skor >= 2;
  }

  async function verileriGetir() {
    setYukleniyor(true);
    try {
      const { data: hData } = await supabase
        .from('haberler')
        .select('*')
        .order('created_at', { ascending: false })
        .range(0, SAYFA_BOYUTU - 1);

      if (hData) {
        setHaberler(hData);
        setDahaFazlaVar(hData.length === SAYFA_BOYUTU);
        const { data: { session } } = await supabase.auth.getSession();
        etkilesimleriGetir(hData.map((x) => x.id), session?.user?.id);
      }
      const { data: wData } = await supabase.from('haftalik_analiz').select('*').order('created_at', { ascending: false }).limit(1);
      if (wData?.[0]) setHaftalik(wData[0]);
    } catch (e) { console.error(e); }
    setYukleniyor(false);
  }

  async function eskiHaberleriGetir() {
    if (dahaFazlaYukleniyor || !dahaFazlaVar) return;
    setDahaFazlaYukleniyor(true);
    try {
      const baslangic = haberler.length;
      const { data: eskiData } = await supabase
        .from('haberler')
        .select('*')
        .order('created_at', { ascending: false })
        .range(baslangic, baslangic + SAYFA_BOYUTU - 1);

      if (eskiData && eskiData.length > 0) {
        setHaberler((onceki) => {
          const mevcutIdler = new Set(onceki.map((x) => x.id));
          return [...onceki, ...eskiData.filter((x) => !mevcutIdler.has(x.id))];
        });
        setDahaFazlaVar(eskiData.length === SAYFA_BOYUTU);
        etkilesimleriGetir(eskiData.map((x) => x.id), kullanici?.id);
      } else setDahaFazlaVar(false);
    } catch (e) { console.error(e); }
    setDahaFazlaYukleniyor(false);
  }

  function uyari(m) {
    setMesaj(m);
    setTimeout(() => setMesaj(''), 3500);
  }

  async function haberiAc(h) {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setSesliOkunuyor(false);
      setBrifingCalisiyor(false);
    }
    setZamanTuneliAcik(false);
    setSeciliKavram(null);
    setPerspektifSekme('kor_nokta');
    setDetay(h);
    setAktifNot(kayitlarMap[h.id]?.kisisel_not || '');
    setAktifKlasor(kayitlarMap[h.id]?.klasor || 'Genel');
    setYeniKlasorInputAcik(false);
    setYeniKlasorAdi('');
    setAktifYorumlar([]);
    setYeniYorum('');
    requestAnimationFrame(() => setModalAcik(true));

    ongoruOylariGetir(h.id, kullanici?.id);

    const { data: yData } = await supabase
      .from('haber_yorumlari')
      .select('*')
      .eq('haber_id', h.id)
      .order('created_at', { ascending: true });
    if (yData) setAktifYorumlar(yData);

    if (!okunanlar.includes(h.id)) {
      const yeni = [...okunanlar, h.id].slice(-400);
      setOkunanlar(yeni);
      localStorage.setItem('perspektif_okunanlar', JSON.stringify(yeni));
    }

    if (kullanici && !kayitlarMap[h.id]?.okundu) {
      const mevcut = kayitlarMap[h.id] || { kayitli: false, kisisel_not: '', klasor: 'Genel' };
      setKayitlarMap((prev) => ({ ...prev, [h.id]: { ...mevcut, okundu: true } }));
      await supabase.from('kullanici_kayitlari').upsert(
        {
          user_id: kullanici.id,
          haber_id: h.id,
          okundu: true,
          kayitli: mevcut.kayitli,
          kisisel_not: mevcut.kisisel_not,
          klasor: mevcut.klasor || 'Genel',
        },
        { onConflict: 'user_id,haber_id' }
      );
    }
  }

  function haberiKapat() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setSesliOkunuyor(false);
    }
    setSeciliKavram(null);
    setModalAcik(false);
    setTimeout(() => setDetay(null), 240);
  }

  async function begeniDegistir(e, haberId) {
    if (e) e.stopPropagation();
    if (!kullanici) {
      setAuthModal(true);
      uyari('Beğenmek için giriş yapın.');
      return;
    }

    const begenilmis = kullaniciBegenileri.has(haberId);
    const yeniSet = new Set(kullaniciBegenileri);
    if (begenilmis) yeniSet.delete(haberId);
    else yeniSet.add(haberId);

    setKullaniciBegenileri(yeniSet);
    setBegeniSayilari((prev) => ({
      ...prev,
      [haberId]: Math.max(0, (prev[haberId] || 0) + (begenilmis ? -1 : 1)),
    }));

    if (begenilmis) {
      const { error } = await supabase.from('haber_begenileri').delete().eq('user_id', kullanici.id).eq('haber_id', haberId);
      if (error) uyari('Beğeni güncellenemedi: ' + error.message);
    } else {
      const { error } = await supabase.from('haber_begenileri').insert({ user_id: kullanici.id, haber_id: haberId });
      if (error) uyari('Beğeni kaydedilemedi: ' + error.message);
    }
  }

  async function yorumEkle(e) {
    e.preventDefault();
    if (!kullanici) { setAuthModal(true); return; }
    const metin = yeniYorum.trim();
    if (!metin || !detay || yorumGonderiliyor) return;

    setYorumGonderiliyor(true);
    const yazarAdi = kullaniciAdSoyad || (kullanici.email ? kullanici.email.split('@')[0] : 'Okuyucu');
    const { data, error } = await supabase
      .from('haber_yorumlari')
      .insert({ user_id: kullanici.id, haber_id: detay.id, yazar_adi: yazarAdi, yorum: metin })
      .select()
      .single();

    if (error) {
      uyari('Yorum eklenemedi: ' + error.message);
    } else if (data) {
      setAktifYorumlar((prev) => [...prev, data]);
      setYorumSayilari((prev) => ({ ...prev, [detay.id]: (prev[detay.id] || 0) + 1 }));
      setYeniYorum('');
      uyari('Yorum başarıyla gönderildi.');
    }
    setYorumGonderiliyor(false);
  }

  async function yorumSil(yorumId) {
    if (!detay) return;
    const { error } = await supabase.from('haber_yorumlari').delete().eq('id', yorumId);
    if (!error) {
      setAktifYorumlar((prev) => prev.filter((y) => y.id !== yorumId));
      setYorumSayilari((prev) => ({ ...prev, [detay.id]: Math.max(0, (prev[detay.id] || 1) - 1) }));
      uyari('Yorum silindi.');
    }
  }

  async function arsivDurumuDegistir(haber) {
    if (!kullanici) {
      setAuthModal(true);
      uyari('Haberi arşivinize kaydetmek için giriş yapın.');
      return;
    }
    const mevcut = kayitlarMap[haber.id] || { kayitli: false, okundu: true, kisisel_not: '', klasor: 'Genel' };
    const yeniKayitli = !mevcut.kayitli;
    const hedefKlasor = mevcut.klasor || 'Genel';

    const { error } = await supabase.from('kullanici_kayitlari').upsert(
      {
        user_id: kullanici.id,
        haber_id: haber.id,
        kayitli: yeniKayitli,
        okundu: true,
        kisisel_not: mevcut.kisisel_not,
        klasor: hedefKlasor,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,haber_id' }
    );

    if (error) {
      uyari('Kayıt hatası: ' + error.message);
      return;
    }

    setKayitlarMap((prev) => ({ ...prev, [haber.id]: { ...mevcut, kayitli: yeniKayitli, klasor: hedefKlasor } }));
    if (yeniKayitli) {
      setArsivHaberler((prev) => [haber, ...prev.filter((x) => x.id !== haber.id)]);
      uyari(`"${hedefKlasor}" klasörüne kaydedildi.`);
    } else {
      setArsivHaberler((prev) => prev.filter((x) => x.id !== haber.id));
      uyari('Dosyanızdan çıkarıldı.');
    }
  }

  async function klasorDegistir(secilenKlasor) {
    if (!kullanici || !detay) return;
    const temizKlasor = secilenKlasor.trim() || 'Genel';
    setAktifKlasor(temizKlasor);

    const mevcut = kayitlarMap[detay.id] || { kayitli: false, okundu: true, kisisel_not: '' };
    const { error } = await supabase.from('kullanici_kayitlari').upsert(
      {
        user_id: kullanici.id,
        haber_id: detay.id,
        kayitli: true,
        okundu: true,
        kisisel_not: aktifNot,
        klasor: temizKlasor,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,haber_id' }
    );

    if (!error) {
      setKayitlarMap((prev) => ({
        ...prev,
        [detay.id]: { ...mevcut, kayitli: true, kisisel_not: aktifNot, klasor: temizKlasor },
      }));
      if (!arsivHaberler.some((x) => x.id === detay.id)) {
        setArsivHaberler((prev) => [detay, ...prev]);
      }
      uyari(`Klasör "${temizKlasor}" olarak güncellendi.`);
    }
  }

  async function notuKaydet() {
    if (!kullanici || !detay) return;
    setNotKaydediliyor(true);
    const mevcut = kayitlarMap[detay.id] || { kayitli: false, okundu: true, klasor: 'Genel' };
    const yeniKayitli = aktifNot.trim().length > 0 ? true : mevcut.kayitli;
    const hedefKlasor = aktifKlasor || mevcut.klasor || 'Genel';

    const { error } = await supabase.from('kullanici_kayitlari').upsert(
      {
        user_id: kullanici.id,
        haber_id: detay.id,
        kayitli: yeniKayitli,
        okundu: true,
        kisisel_not: aktifNot,
        klasor: hedefKlasor,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,haber_id' }
    );

    setNotKaydediliyor(false);
    if (error) {
      uyari('Not kaydedilemedi: ' + error.message);
      return;
    }

    setKayitlarMap((prev) => ({
      ...prev,
      [detay.id]: { ...mevcut, kayitli: yeniKayitli, kisisel_not: aktifNot, klasor: hedefKlasor },
    }));
    if (yeniKayitli && !arsivHaberler.some((x) => x.id === detay.id)) {
      setArsivHaberler((prev) => [detay, ...prev]);
    }
    uyari('Notunuz başarıyla kaydedildi.');
  }

  async function authIslem(e) {
    e.preventDefault();
    setAuthYukleniyor(true);
    try {
      if (authMod === 'kayit') {
        const temizAd = adSoyad.trim();
        if (!temizAd) throw new Error('Lütfen isim ve soyisminizi girin.');

        const { data, error } = await supabase.auth.signUp({
          email,
          password: sifre,
          options: {
            data: { ad_soyad: temizAd, dogum_tarihi: dogumTarihi || null },
          },
        });
        if (error) throw error;

        if (data?.user) {
          await supabase.from('profiller').upsert({
            id: data.user.id,
            ad_soyad: temizAd,
            dogum_tarihi: dogumTarihi || null,
          });
          setKullaniciAdSoyad(temizAd);
        }

        uyari(`Hoş geldiniz, ${temizAd}. Hesabınız oluşturuldu.`);
        setAuthModal(false);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password: sifre });
        if (error) throw error;
        uyari('Hoş geldiniz.');
        setAuthModal(false);
      }
      setAdSoyad('');
      setDogumTarihi('');
      setEmail('');
      setSifre('');
    } catch (err) {
      uyari(err.message || 'İşlem başarısız.');
    }
    setAuthYukleniyor(false);
  }

  async function cikisYap() {
    await supabase.auth.signOut();
    setSekme('gunluk');
    uyari('Çıkış yapıldı.');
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
      if (data.bekleme) {
        uyari(data.mesaj || 'Akış zaten güncel.');
      } else {
        localStorage.setItem('perspektif_son_tarama', String(Date.now()));
        await verileriGetir();
        uyari(data.eklenen > 0 ? `${data.eklenen} yeni önemli analiz eklendi.` : 'Yeni kritik gelişme bulunamadı.');
      }
    } catch { uyari('Bağlantı kontrol ediliyor...'); }
    setGuncelleniyor(false);
  }

  const liste = useMemo(() => {
    if (sekme === 'dosyam') return filtrelenmisDosyam;
    if (aramaAcik && aramaMetni.trim().length > 0) {
      return arsivAramaSonuclari || [];
    }
    return kategori === 'Tümü' ? haberler : haberler.filter((h) => h.kategori === kategori);
  }, [sekme, filtrelenmisDosyam, aramaAcik, aramaMetni, arsivAramaSonuclari, kategori, haberler]);

  const toplamOy = ongoruOylari.katiliyorum + ongoruOylari.gerceklesmez;
  const katiliyorumYuzde = toplamOy > 0 ? Math.round((ongoruOylari.katiliyorum / toplamOy) * 100) : 0;
  const gerceklesmezYuzde = toplamOy > 0 ? 100 - katiliyorumYuzde : 0;

  return (
    <div className="min-h-screen bg-[#F3F4F6] text-slate-900 font-sans antialiased pb-14">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-2xl mx-auto px-3 sm:px-4 h-12 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2 shrink-0">
            <span
              onClick={() => { setSekme('gunluk'); setKategori('Tümü'); setAramaAcik(false); setAramaMetni(''); }}
              style={GAZETE_FONTU}
              className="text-[21px] sm:text-2xl font-bold tracking-tight text-slate-950 cursor-pointer"
            >
              PERSPEKTİF
            </span>
            <span className="text-[10px] font-medium text-slate-400 hidden sm:inline">• {new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}</span>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              onClick={() => aramaAcKapat()}
              title="Arşivde Ara"
              className={`p-1.5 sm:p-2 rounded-lg transition ${aramaAcik ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              <Search className="w-4 h-4" />
            </button>
            <button onClick={simdiTara} disabled={guncelleniyor} title="Yenile" className="p-1.5 sm:p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition active:scale-95 disabled:opacity-50">
              <RefreshCw className={`w-4 h-4 ${guncelleniyor ? 'animate-spin text-blue-700' : ''}`} />
            </button>
            <button
              onClick={bildirimTiklandi}
              disabled={bildirimIslemde}
              title={bildirimAktif ? 'Bildirimler Açık' : 'Bildirimleri Aç'}
              className="p-1.5 sm:p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition disabled:opacity-50"
            >
              {bildirimAktif ? <BellRing className="w-4 h-4 text-blue-700" /> : <Bell className="w-4 h-4" />}
            </button>
            {kullanici ? (
              <button onClick={cikisYap} title="Çıkış Yap" className="flex items-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition ml-0.5">
                <span className="max-w-[76px] sm:max-w-[110px] truncate">{kullaniciAdSoyad || kullanici.email.split('@')[0]}</span>
                <LogOut className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              </button>
            ) : (
              <button onClick={() => setAuthModal(true)} title="Hesap / Giriş" className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition ml-0.5">
                <User className="w-3.5 h-3.5" />
                <span>Giriş</span>
              </button>
            )}
          </div>
        </div>

        {aramaAcik && (
          <div className="max-w-2xl mx-auto px-3 sm:px-4 py-2 border-t border-slate-100 bg-slate-50/90 flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              ref={aramaInputRef}
              type="text"
              value={aramaMetni}
              onChange={(e) => setAramaMetni(e.target.value)}
              placeholder="Başlık, ülke, aktör veya kavram ara (örn: NATO, Lagarde, Çin)..."
              className="flex-1 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            {aramaMetni && (
              <button onClick={() => setAramaMetni('')} className="text-slate-400 hover:text-slate-700">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        <div className="max-w-2xl mx-auto px-3 sm:px-4 border-t border-slate-100 flex items-center justify-between gap-2.5 py-2">
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg shrink-0">
            <button onClick={() => setSekme('gunluk')} className={`text-xs font-bold px-2.5 py-1 rounded-md transition ${sekme === 'gunluk' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}>Akış</button>
            <button onClick={() => setSekme('haftalik')} className={`text-xs font-bold px-2.5 py-1 rounded-md transition ${sekme === 'haftalik' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}>Haftalık</button>
            <button
              onClick={() => (kullanici ? setSekme('dosyam') : setAuthModal(true))}
              className={`text-xs font-bold px-2.5 py-1 rounded-md transition flex items-center gap-1 ${sekme === 'dosyam' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
            >
              <span>Dosyam</span>
              {arsivHaberler.length > 0 && <span className="text-[10px] text-blue-700">({arsivHaberler.length})</span>}
            </button>
          </div>

          {sekme === 'gunluk' && !aramaAcik && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pr-2">
              {kategoriler.map((k) => (
                <button key={k} onClick={() => setKategori(k)} className={`text-[11px] px-2.5 py-1 rounded-full font-semibold whitespace-nowrap transition ${kategori === k ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>{k}</button>
              ))}
            </div>
          )}

          {sekme === 'dosyam' && arsivHaberler.length > 0 && (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={dosyamiPanoyaKopyala}
                title="Raporu ve Kaynakçayı Kopyala"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded-lg transition"
              >
                <Copy className="w-3 h-3" />
                <span className="hidden sm:inline">Kopyala</span>
              </button>
              <button
                onClick={dosyamiMarkdownIndir}
                title="Kaynakçalı Akademik Rapor İndir (.md)"
                className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg transition"
              >
                <Download className="w-3 h-3" />
                <span>Rapor İndir</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {mesaj && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[9999] bg-slate-950 text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-2xl border border-slate-700/80 whitespace-nowrap flex items-center gap-2">
          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>{mesaj}</span>
        </div>
      )}

      {bildirimOnayModal && (
        <div onClick={() => !bildirimIslemde && setBildirimOnayModal(false)} className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="bg-white w-full max-w-xs rounded-2xl p-5 shadow-2xl">
            <div className="flex items-center gap-2 mb-2.5">
              <BellRing className="w-4 h-4 text-blue-700" />
              <h3 style={GAZETE_FONTU} className="text-base font-bold text-slate-950">Bildirim Tercihi</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              Bu cihazda kritik gelişme ve sabah 09:00 brifing bildirimleri şu an açık. Kapatmak istediğinize emin misiniz?
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setBildirimOnayModal(false)}
                disabled={bildirimIslemde}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Vazgeç
              </button>
              <button
                onClick={bildirimKapatOnaylandi}
                disabled={bildirimIslemde}
                className="px-3.5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition disabled:opacity-50"
              >
                {bildirimIslemde ? 'Kapatılıyor...' : 'Bildirimleri Kapat'}
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="max-w-2xl mx-auto px-3 sm:px-4 pt-3">
        {/* GÜNÜN SESLİ BRİFİNGİ & NABIZ ŞERİDİ */}
        {!yukleniyor && sekme === 'gunluk' && !aramaAcik && haberler.length > 0 && (
          <div className="mb-3 space-y-2">
            <div className="bg-slate-900 text-white rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-400/30 flex items-center justify-center shrink-0">
                  <Headphones className="w-4 h-4 text-amber-300" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold tracking-tight text-white truncate">Günün Stratejik Sesli Brifingi</div>
                  <div className="text-[10.5px] text-slate-400 truncate">Son gelişmeler, perde arkası ve Türkiye etkisi (2 dk)</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {brifingMetni && (
                  <button
                    onClick={() => setBrifingAcik(!brifingAcik)}
                    className="px-2 py-1.5 text-[10.5px] font-semibold text-slate-300 hover:text-white bg-slate-800 rounded-lg transition"
                  >
                    {brifingAcik ? 'Gizle' : 'Metin'}
                  </button>
                )}
                <button
                  onClick={() => sabahBrifingiBaslat(false)}
                  disabled={brifingYukleniyor}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition active:scale-95 ${
                    brifingCalisiyor ? 'bg-rose-600 text-white' : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                  }`}
                >
                  {brifingCalisiyor ? <Square className="w-3 h-3 fill-white" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{brifingYukleniyor ? 'Hazırlanıyor...' : brifingCalisiyor ? 'Durdur' : 'Dinle'}</span>
                </button>
              </div>
            </div>

            {brifingAcik && brifingMetni && (
              <div className="bg-white border border-slate-200 rounded-xl p-4 text-xs text-slate-700 leading-relaxed shadow-xs">
                <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-slate-100">
                  <span className="font-bold uppercase tracking-wider text-[10px] text-slate-500">YAYIN METNİ</span>
                  <button onClick={() => setBrifingAcik(false)} className="text-slate-400 hover:text-slate-800 font-bold">✕</button>
                </div>
                <p style={GAZETE_FONTU} className="text-[13.5px] text-slate-800 leading-relaxed">{brifingMetni}</p>
              </div>
            )}

            {gununNabzi && gununNabzi.topAktorler.length > 0 && (
              <div className="bg-white border border-slate-200/80 rounded-xl px-3 py-2 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
                <div className="flex items-center gap-1.5 shrink-0 pr-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <Activity className="w-3 h-3 text-amber-600" />
                    <span>GÜNDEM:</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    {gununNabzi.topAktorler.map((aktor) => (
                      <button
                        key={aktor}
                        onClick={() => krizZamanTuneliAc(aktor, null)}
                        title={`${aktor} Kriz Zaman Tünelini Aç`}
                        className="text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded-md transition whitespace-nowrap"
                      >
                        {aktor}
                      </button>
                    ))}
                  </div>
                </div>
                {gununNabzi.kritikSayisi > 0 && (
                  <span className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200/70 px-2 py-0.5 rounded shrink-0">
                    {gununNabzi.kritikSayisi} Kritik
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {/* DOSYAM ÇALIŞMA MASASI PANELİ */}
        {!yukleniyor && sekme === 'dosyam' && arsivHaberler.length > 0 && (
          <div className="mb-3.5 space-y-2.5">
            <div className="bg-white border border-slate-200/80 rounded-xl p-3.5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-100">
                <div className="flex items-center gap-2 text-[11px] text-slate-600">
                  <span className="font-bold text-slate-900">{dosyamIstatistik?.toplam} Kayıt</span>
                  <span>•</span>
                  <span>{dosyamIstatistik?.notluSayisi} Notlu</span>
                  {dosyamIstatistik?.topAktorler?.length > 0 && (
                    <span className="hidden sm:inline text-slate-400">
                      • Odak: {dosyamIstatistik.topAktorler.map((a) => a.isim).join(', ')}
                    </span>
                  )}
                </div>
                <button
                  onClick={dosyaSenteziUret}
                  disabled={sentezYukleniyor || filtrelenmisDosyam.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold rounded-lg transition active:scale-95 disabled:opacity-50"
                >
                  <Sparkles className={`w-3.5 h-3.5 text-amber-300 ${sentezYukleniyor ? 'animate-spin' : ''}`} />
                  <span>{sentezYukleniyor ? 'Sentezleniyor...' : 'AI Dosya Sentezi Üret'}</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2">
                <Folder className="w-3.5 h-3.5 text-slate-400 shrink-0 mr-0.5" />
                {['Tümü', ...dosyamKlasorleri].map((k) => (
                  <button
                    key={k}
                    onClick={() => { setDosyamKlasorFiltre(k); setDosyaSentezRaporu(null); }}
                    className={`text-[11px] px-2.5 py-1 rounded-md font-semibold whitespace-nowrap transition ${
                      dosyamKlasorFiltre === k ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1.5">
                <div className="flex-1 flex items-center gap-1.5 bg-slate-50 border border-slate-200/80 rounded-lg px-2.5 py-1.5">
                  <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={dosyamArama}
                    onChange={(e) => setDosyamArama(e.target.value)}
                    placeholder="Kayıtlarda veya kişisel notlarda ara..."
                    className="flex-1 bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
                  />
                  {dosyamArama && (
                    <button onClick={() => setDosyamArama('')} className="text-slate-400 hover:text-slate-700">
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Filter className="w-3 h-3 text-slate-400 mr-0.5 hidden sm:inline" />
                  {[
                    { id: 'tumu', ad: 'Tümü' },
                    { id: 'notlu', ad: 'Notlular' },
                    { id: 'kritik', ad: 'Kritik (8+)' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setDosyamDurumFiltre(f.id)}
                      className={`text-[10.5px] px-2 py-1 rounded-md font-semibold transition ${
                        dosyamDurumFiltre === f.id ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {f.ad}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {dosyaSentezRaporu && (
              <div className="bg-[#FFFDF9] border border-amber-300/90 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-amber-200/70">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-amber-800">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    <span>YAPAY ZEKA DOSYA SENTEZİ ({dosyamKlasorFiltre === 'Tümü' ? 'Tüm Kayıtlar' : dosyamKlasorFiltre})</span>
                  </span>
                  <button
                    onClick={() => setDosyaSentezRaporu(null)}
                    className="text-xs font-semibold text-slate-400 hover:text-slate-800"
                  >
                    Kapat ✕
                  </button>
                </div>
                <h3 style={GAZETE_FONTU} className="text-lg sm:text-xl font-bold text-slate-950 leading-snug mb-2.5">
                  {dosyaSentezRaporu.rapor_basligi}
                </h3>
                <p className="text-[13.5px] text-slate-800 leading-relaxed pb-3.5 mb-3.5 border-b border-amber-200/60">
                  {dosyaSentezRaporu.ana_tez}
                </p>
                <div className="space-y-3 mb-3.5">
                  {(dosyaSentezRaporu.tematik_baglantilar || []).map((t, i) => (
                    <div key={i} className="bg-white/80 border border-amber-200/50 rounded-xl p-3">
                      <h4 style={GAZETE_FONTU} className="text-sm font-bold text-slate-900 mb-1">{t.alt_baslik}</h4>
                      <p className="text-xs text-slate-700 leading-relaxed">{t.analiz}</p>
                    </div>
                  ))}
                </div>
                {dosyaSentezRaporu.sonuc_ve_ongoru && (
                  <div className="pt-2.5 border-t border-amber-200/60 text-xs text-slate-800 leading-relaxed">
                    <span className="font-bold uppercase tracking-wider text-amber-900 mr-1.5">Stratejik Öngörü:</span>
                    <span>{dosyaSentezRaporu.sonuc_ve_ongoru}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {yukleniyor ? (
          <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="bg-white rounded-xl p-4 h-32 animate-pulse border border-slate-200/60" />)}</div>
        ) : sekme === 'gunluk' || sekme === 'dosyam' ? (
          <div className="space-y-3">
            {araniyor ? (
              <div className="bg-white rounded-xl p-8 text-center text-xs text-slate-500 border border-slate-200/60">Arşiv taranıyor...</div>
            ) : liste.length === 0 ? (
              <div className="bg-white rounded-xl p-8 text-center text-xs text-slate-500 border border-slate-200/60">
                {aramaAcik && aramaMetni.trim()
                  ? `"${aramaMetni}" için eşleşen analiz bulunamadı.`
                  : sekme === 'dosyam'
                  ? arsivHaberler.length === 0
                    ? 'Dosyanızda henüz kayıtlı analiz yok.'
                    : 'Seçili klasör veya filtre kriterine uyan kayıt bulunamadı.'
                  : 'Bu kategoride henüz haber bulunmuyor.'}
              </div>
            ) : (
              <>
                {liste.map((h) => {
                  const okundu = sekme === 'gunluk' && okunanlar.includes(h.id);
                  const kritik = (h.onem_puani || 0) >= 8;
                  const kayitliMi = kayitlarMap[h.id]?.kayitli;
                  const kayitKlasoru = kayitlarMap[h.id]?.klasor || 'Genel';
                  const notVarMi = Boolean(kayitlarMap[h.id]?.kisisel_not?.trim());
                  const onerilenMi = sekme === 'gunluk' && !aramaAcik && ilginiziCekebilirMi(h);
                  const ongoruDurum = h.ongoruler?.durum;
                  const begenildi = kullaniciBegenileri.has(h.id);
                  const bSayi = begeniSayilari[h.id] || 0;
                  const ySayi = yorumSayilari[h.id] || 0;
                  const stil = RENKLER[h.kategori] || { b: 'border-l-slate-800', t: 'bg-slate-100 text-slate-800' };
                  const kaynak = kaynakAdiBul(h.kaynak_url);
                  return (
                    <article
                      key={h.id}
                      onClick={() => haberiAc(h)}
                      className={`rounded-xl p-4 transition-all duration-200 cursor-pointer active:scale-[0.985] border-l-4 ${
                        okundu
                          ? 'bg-white border border-slate-200/80 border-l-slate-300 opacity-60'
                          : kritik
                          ? `bg-[#FFFDF9] border border-amber-300/80 shadow-sm ${stil.b}`
                          : `bg-white border border-slate-200/80 shadow-xs ${stil.b}`
                      } hover:shadow-md`}
                    >
                      <div className="flex items-center justify-between mb-2 gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${okundu ? 'bg-slate-100 text-slate-500' : stil.t}`}>
                            {h.kategori}
                          </span>
                          {ongoruDurum === 'tuttu' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded">
                              <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                              <span>Öngörü Tuttu</span>
                            </span>
                          )}
                          {ongoruDurum === 'degisti' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                              <AlertCircle className="w-2.5 h-2.5 text-slate-500" />
                              <span>Senaryo Değişti</span>
                            </span>
                          )}
                          {sekme === 'dosyam' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-800 bg-blue-50 border border-blue-200/70 px-2 py-0.5 rounded">
                              <Folder className="w-2.5 h-2.5" />
                              <span>{kayitKlasoru}</span>
                            </span>
                          )}
                          {onerilenMi && (
                            <span className="text-[10px] font-semibold text-indigo-800 bg-indigo-50/90 border border-indigo-200/70 px-2 py-0.5 rounded">
                              İlginizi çekebilir
                            </span>
                          )}
                          {kayitliMi && sekme !== 'dosyam' && <Bookmark className="w-3 h-3 text-blue-700 fill-blue-700" />}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10.5px] text-slate-400 shrink-0">
                          {kaynak && <span className="font-medium text-slate-400/90">{kaynak}</span>}
                          {kaynak && <span>•</span>}
                          <span>
                            {new Date(h.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}{' '}
                            {new Date(h.created_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-start gap-2 mb-2">
                        <span className={`w-2 h-2 rounded-full shrink-0 mt-2 transition-colors ${okundu ? 'bg-slate-300' : kritik ? 'bg-amber-600' : 'bg-blue-600'}`} />
                        <h2 style={GAZETE_FONTU} className={`text-[18px] sm:text-[19px] font-bold leading-snug tracking-tight ${okundu ? 'text-slate-600' : 'text-slate-950'}`}>
                          {h.baslik}
                        </h2>
                      </div>
                      <p className="text-[13.5px] text-slate-600 leading-relaxed mb-3 pl-4">{h.net_bilgi}</p>
                      {notVarMi && (
                        <div className="ml-4 mb-3 px-2.5 py-1.5 bg-slate-50 border-l-2 border-slate-400 text-[12px] text-slate-700 italic">
                          Notunuz: {kayitlarMap[h.id].kisisel_not}
                        </div>
                      )}
                      <div className="flex items-center justify-between pt-2.5 pl-4 border-t border-slate-100 text-xs">
                        <span className={`font-semibold flex items-center gap-1 ${okundu ? 'text-slate-400' : 'text-slate-800'}`}>
                          <span>Çoklu Perspektif & Etki</span>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                        </span>
                        <div className="flex items-center gap-3 text-slate-400">
                          <button
                            onClick={(e) => begeniDegistir(e, h.id)}
                            className={`inline-flex items-center gap-1 transition ${begenildi ? 'text-rose-600 font-semibold' : 'hover:text-slate-700'}`}
                          >
                            <Heart className={`w-3.5 h-3.5 ${begenildi ? 'fill-rose-600' : ''}`} />
                            {bSayi > 0 && <span className="text-[11px]">{bSayi}</span>}
                          </button>
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="w-3.5 h-3.5" />
                            {ySayi > 0 && <span className="text-[11px]">{ySayi}</span>}
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}

                {sekme === 'gunluk' && !aramaAcik && dahaFazlaVar && (
                  <div className="pt-2 pb-4 flex justify-center">
                    <button
                      onClick={eskiHaberleriGetir}
                      disabled={dahaFazlaYukleniyor}
                      className="w-full sm:w-auto px-6 py-2.5 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold border border-slate-300/90 rounded-xl shadow-xs transition active:scale-98 disabled:opacity-50"
                    >
                      {dahaFazlaYukleniyor ? 'Arşiv Yükleniyor...' : 'Daha Eski Haberleri Gör'}
                    </button>
                  </div>
                )}
              </>
            )}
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

      {/* KRİZ & GÜNDEM ZAMAN TÜNELİ MODALI */}
      {zamanTuneliAcik && (
        <div onClick={() => setZamanTuneliAcik(false)} className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div onClick={(e) => e.stopPropagation()} className="bg-[#FDFDFC] w-full max-w-xl rounded-t-3xl sm:rounded-2xl p-6 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <GitCommit className="w-4 h-4 text-blue-700" />
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">KRİZ & OLAY ÖRGÜSÜ ZAMAN TÜNELİ</span>
                  <h3 style={GAZETE_FONTU} className="text-lg font-bold text-slate-950">{zamanTuneliKonu}</h3>
                </div>
              </div>
              <button onClick={() => setZamanTuneliAcik(false)} className="text-xs font-semibold text-slate-500 hover:text-slate-900">Kapat ✕</button>
            </div>

            {zamanTuneliYukleniyor ? (
              <div className="py-10 text-center text-xs text-slate-500">Kronolojik akış oluşturuluyor...</div>
            ) : zamanTuneliHaberler.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">Bu başlık için kronolojik kayıt bulunamadı.</div>
            ) : (
              <div className="relative border-l-2 border-slate-300 ml-3 pl-5 space-y-5 py-1">
                {zamanTuneliHaberler.map((zh, idx) => (
                  <div
                    key={zh.id}
                    onClick={() => {
                      setZamanTuneliAcik(false);
                      haberiAc(zh);
                    }}
                    className="relative cursor-pointer group"
                  >
                    <span
                      className={`w-3 h-3 rounded-full absolute -left-[27px] top-1.5 ring-4 ring-white ${
                        idx === zamanTuneliHaberler.length - 1 ? 'bg-amber-600' : 'bg-blue-700'
                      }`}
                    />
                    <div className="flex items-center gap-2 text-[10.5px] text-slate-400 mb-0.5">
                      <span className="font-semibold text-slate-600">
                        {new Date(zh.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
                      </span>
                      <span>•</span>
                      <span>{zh.kategori}</span>
                      {idx === zamanTuneliHaberler.length - 1 && (
                        <span className="text-[9.5px] font-bold uppercase bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded">Son Durum</span>
                      )}
                    </div>
                    <h4 style={GAZETE_FONTU} className="text-sm font-bold text-slate-900 group-hover:text-blue-800 transition mb-1">
                      {zh.baslik}
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">{zh.net_bilgi}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* HESAP OLUŞTURMA / GİRİŞ MODALI */}
      {authModal && (
        <div onClick={() => setAuthModal(false)} className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div onClick={(e) => e.stopPropagation()} className="bg-white w-full max-w-sm rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <span style={GAZETE_FONTU} className="text-xl font-bold text-slate-950">
                {authMod === 'giris' ? 'Okuyucu Girişi' : 'Hesap Oluştur'}
              </span>
              <button onClick={() => setAuthModal(false)} className="text-xs text-slate-400 hover:text-slate-900">✕</button>
            </div>
            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              {authMod === 'giris'
                ? 'Kişisel dosyanıza erişmek, beğenmek ve yorum yapmak için giriş yapın.'
                : 'Size özel analiz önerileri almak ve kişisel arşivinizi oluşturmak için bilgilerinizi girin.'}
            </p>
            <form onSubmit={authIslem} className="space-y-3">
              {authMod === 'kayit' && (
                <>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">İsim Soyisim</label>
                    <input
                      type="text"
                      required
                      placeholder="Örn: Ahmet Yılmaz"
                      value={adSoyad}
                      onChange={(e) => setAdSoyad(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Doğum Tarihi</label>
                    <input
                      type="date"
                      required
                      value={dogumTarihi}
                      onChange={(e) => setDogumTarihi(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-slate-900 text-slate-700"
                    />
                  </div>
                </>
              )}
              <div>
                {authMod === 'kayit' && <label className="block text-[11px] font-semibold text-slate-600 mb-1">E-posta</label>}
                <input
                  type="email"
                  required
                  placeholder="E-posta adresiniz"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-slate-900"
                />
              </div>
              <div>
                {authMod === 'kayit' && <label className="block text-[11px] font-semibold text-slate-600 mb-1">Şifre</label>}
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Şifreniz (en az 6 karakter)"
                  value={sifre}
                  onChange={(e) => setSifre(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-slate-900"
                />
              </div>
              <button
                type="submit"
                disabled={authYukleniyor}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition disabled:opacity-50 mt-1"
              >
                {authYukleniyor ? 'İşleniyor...' : authMod === 'giris' ? 'Giriş Yap' : 'Kayıt Ol'}
              </button>
            </form>
            <div className="mt-4 pt-3 border-t border-slate-100 text-center">
              <button
                onClick={() => setAuthMod(authMod === 'giris' ? 'kayit' : 'giris')}
                className="text-xs font-semibold text-slate-600 hover:text-slate-950"
              >
                {authMod === 'giris' ? 'Hesabınız yok mu? Hemen oluşturun' : 'Zaten hesabınız var mı? Giriş yapın'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAKALE DETAY MODALI */}
      {detay && (
        <div
          onClick={haberiKapat}
          className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 transition-all duration-300 ${
            modalAcik ? 'bg-slate-900/50 backdrop-blur-xs opacity-100' : 'bg-slate-900/0 backdrop-blur-none opacity-0'
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
            className={`bg-[#FDFDFC] w-full max-w-xl rounded-t-3xl sm:rounded-2xl p-6 sm:p-8 shadow-2xl max-h-[88vh] overflow-y-auto transition-all duration-300 ${
              modalAcik ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-6'
            }`}
          >
            <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-5 sm:hidden" />

            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200 gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-slate-500 truncate">
                <span>{detay.kategori}</span>
                {kaynakAdiBul(detay.kaynak_url) && <span>• {kaynakAdiBul(detay.kaynak_url)}</span>}
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  onClick={sesliOkumaDegistir}
                  title={sesliOkunuyor ? 'Dinlemeyi Durdur' : 'Analizi Sesli Dinle'}
                  className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-lg transition ${
                    sesliOkunuyor ? 'bg-blue-50 text-blue-700' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {sesliOkunuyor ? <Square className="w-3 h-3 fill-blue-700" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{sesliOkunuyor ? 'Durdur' : 'Dinle'}</span>
                </button>
                <button
                  onClick={(e) => begeniDegistir(e, detay.id)}
                  className={`inline-flex items-center gap-1 text-xs font-semibold transition ${
                    kullaniciBegenileri.has(detay.id) ? 'text-rose-600' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${kullaniciBegenileri.has(detay.id) ? 'fill-rose-600' : ''}`} />
                  <span>{begeniSayilari[detay.id] || 0}</span>
                </button>
                <button
                  onClick={() => arsivDurumuDegistir(detay)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-950"
                >
                  <Bookmark className={`w-3.5 h-3.5 ${kayitlarMap[detay.id]?.kayitli ? 'text-blue-700 fill-blue-700' : ''}`} />
                  <span className="hidden sm:inline">{kayitlarMap[detay.id]?.kayitli ? 'Kayıtlı' : 'Kaydet'}</span>
                </button>
                <button onClick={haberiKapat} className="text-xs font-semibold text-slate-500 hover:text-slate-900">Kapat ✕</button>
              </div>
            </div>

            {seciliKavram && (
              <div className="mb-4 p-3.5 bg-blue-50/80 border border-blue-200/80 rounded-xl text-xs relative">
                <div className="flex items-center justify-between mb-1">
                  <span className="inline-flex items-center gap-1.5 font-bold text-blue-950 uppercase tracking-wide">
                    <BookOpen className="w-3.5 h-3.5 text-blue-700" />
                    <span>{seciliKavram.terim}</span>
                  </span>
                  <button onClick={() => setSeciliKavram(null)} className="text-blue-700 hover:text-blue-950 font-bold">✕</button>
                </div>
                <p className="text-slate-700 leading-relaxed">{seciliKavram.aciklama}</p>
              </div>
            )}

            <h2 style={GAZETE_FONTU} className="text-xl sm:text-2xl font-bold text-slate-950 leading-snug tracking-tight mb-3">
              {detay.baslik}
            </h2>

            <p style={GAZETE_FONTU} className="text-[15px] text-slate-800 italic leading-relaxed pb-5 mb-5 border-b border-slate-200">
              {detay.net_bilgi}
            </p>

            {/* ÇOKLU PERSPEKTİF & KÖR NOKTA KUTUSU */}
            {detay.karsit_tezler && (detay.karsit_tezler.bati_okumasi || detay.karsit_tezler.bolgesel_okuma || detay.karsit_tezler.kor_nokta) && (
              <div className="mb-6 bg-slate-900 text-white rounded-2xl p-4 shadow-xs">
                <div className="flex items-center justify-between mb-3">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-amber-300">
                    <Compass className="w-3.5 h-3.5" />
                    <span>ÇOKLU PERSPEKTİF & PERDE ARKASI</span>
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1 bg-slate-800 p-1 rounded-xl mb-3">
                  <button
                    type="button"
                    onClick={() => setPerspektifSekme('kor_nokta')}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-1 ${
                      perspektifSekme === 'kor_nokta' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <EyeOff className="w-3 h-3 shrink-0" />
                    <span>Kör Nokta</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPerspektifSekme('bati_okumasi')}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition ${
                      perspektifSekme === 'bati_okumasi' ? 'bg-white text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Batı Okuması
                  </button>
                  <button
                    type="button"
                    onClick={() => setPerspektifSekme('bolgesel_okuma')}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition ${
                      perspektifSekme === 'bolgesel_okuma' ? 'bg-white text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Karşı Blok
                  </button>
                </div>
                <p className="text-[13px] text-slate-100 leading-relaxed">
                  {perspektifSekme === 'kor_nokta' && (detay.karsit_tezler.kor_nokta || 'Bu gelişme için özel kör nokta notu bulunmuyor.')}
                  {perspektifSekme === 'bati_okumasi' && (detay.karsit_tezler.bati_okumasi || 'Batı bloku okuması mevcut değil.')}
                  {perspektifSekme === 'bolgesel_okuma' && (detay.karsit_tezler.bolgesel_okuma || 'Bölgesel/karşı blok okuması mevcut değil.')}
                </p>
              </div>
            )}

            {detay.arka_plan && (
              <div className="space-y-4 text-[14.5px] text-slate-800 leading-[1.75] mb-6">
                {detay.arka_plan.split('\n\n').map((paragraf, idx) => {
                  const temiz = paragraf.trim();
                  if (idx === 0 && temiz.length > 0) {
                    return (
                      <p key={idx}>
                        <span
                          style={GAZETE_FONTU}
                          className="float-left text-[44px] leading-[0.82] font-bold text-slate-950 mr-2.5 mt-1 select-none"
                        >
                          {temiz.charAt(0)}
                        </span>
                        {kavramliMetinRender(temiz.slice(1))}
                      </p>
                    );
                  }
                  return <p key={idx}>{kavramliMetinRender(temiz)}</p>;
                })}
              </div>
            )}

            {/* SOMUT ETKİ & KAZANAN/KAYBEDEN MATRİSİ */}
            {detay.somut_etki && (detay.somut_etki.turkiye_etkisi || detay.somut_etki.cuzdan_etkisi) && (
              <div className="mb-6 bg-slate-50 border border-slate-200/90 rounded-2xl p-4 space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 block">
                  SOMUT ETKİ ANALİZİ
                </span>
                {detay.somut_etki.turkiye_etkisi && (
                  <div className="text-xs leading-relaxed">
                    <span className="font-bold text-rose-800 mr-1.5">Türkiye & Piyasalar:</span>
                    <span className="text-slate-800">{detay.somut_etki.turkiye_etkisi}</span>
                  </div>
                )}
                {detay.somut_etki.cuzdan_etkisi && (
                  <div className="text-xs leading-relaxed">
                    <span className="font-bold text-emerald-800 mr-1.5">Cüzdan & Gündelik Hayat:</span>
                    <span className="text-slate-800">{detay.somut_etki.cuzdan_etkisi}</span>
                  </div>
                )}
                {(detay.somut_etki.kazananlar?.length > 0 || detay.somut_etki.kaybedenler?.length > 0) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-200/70">
                    {detay.somut_etki.kazananlar?.length > 0 && (
                      <div className="bg-emerald-50/70 border border-emerald-200/70 rounded-xl p-2.5">
                        <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-800 mb-1">
                          <TrendingUp className="w-3 h-3" />
                          <span>Kazananlar</span>
                        </div>
                        <ul className="text-[11.5px] text-slate-800 space-y-0.5">
                          {detay.somut_etki.kazananlar.map((k, idx) => <li key={idx}>• {k}</li>)}
                        </ul>
                      </div>
                    )}
                    {detay.somut_etki.kaybedenler?.length > 0 && (
                      <div className="bg-rose-50/70 border border-rose-200/70 rounded-xl p-2.5">
                        <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-rose-800 mb-1">
                          <TrendingDown className="w-3 h-3" />
                          <span>Kaybedenler</span>
                        </div>
                        <ul className="text-[11.5px] text-slate-800 space-y-0.5">
                          {detay.somut_etki.kaybedenler.map((k, idx) => <li key={idx}>• {k}</li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 30 GÜNLÜK ÖNGÖRÜ & OKUYUCU OYLAMASI */}
            {detay.ongoruler?.tahmin && (
              <div className="mb-6 bg-amber-50/70 border border-amber-200/80 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-amber-900">
                    30 GÜNLÜK STRATEJİK ÖNGÖRÜ
                  </span>
                  {detay.ongoruler.durum === 'tuttu' && (
                    <span className="text-[10px] font-bold bg-emerald-600 text-white px-2 py-0.5 rounded-full">Öngörü Tuttu</span>
                  )}
                  {detay.ongoruler.durum === 'degisti' && (
                    <span className="text-[10px] font-bold bg-slate-700 text-white px-2 py-0.5 rounded-full">Senaryo Değişti</span>
                  )}
                  {(!detay.ongoruler.durum || detay.ongoruler.durum === 'bekliyor') && (
                    <span className="text-[10px] font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">Takipte</span>
                  )}
                </div>
                <p className="text-xs font-medium text-slate-900 leading-relaxed mb-3">{detay.ongoruler.tahmin}</p>

                {/* Okuyucu Oylama Çubuğu */}
                <div className="pt-2.5 border-t border-amber-200/60">
                  <div className="flex items-center justify-between text-[10px] font-semibold text-slate-500 mb-1.5">
                    <span>OKUYUCU NABZI</span>
                    <span>{toplamOy > 0 ? `${toplamOy} oy` : 'İlk oyu sen ver'}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => ongoruOyVer('katiliyorum')}
                      disabled={oyIsleniyor}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold border transition ${
                        kullaniciOngoruOyu === 'katiliyorum'
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white text-slate-800 border-amber-200 hover:bg-emerald-50'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>Katılıyorum</span>
                      </span>
                      {toplamOy > 0 && <span className="text-[11px]">%{katiliyorumYuzde}</span>}
                    </button>
                    <button
                      type="button"
                      onClick={() => ongoruOyVer('gerceklesmez')}
                      disabled={oyIsleniyor}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold border transition ${
                        kullaniciOngoruOyu === 'gerceklesmez'
                          ? 'bg-rose-700 text-white border-rose-700'
                          : 'bg-white text-slate-800 border-amber-200 hover:bg-rose-50'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <ThumbsDown className="w-3.5 h-3.5" />
                        <span>Gerçekleşmez</span>
                      </span>
                      {toplamOy > 0 && <span className="text-[11px]">%{gerceklesmezYuzde}</span>}
                    </button>
                  </div>
                </div>

                {detay.ongoruler.kanit && (
                  <p className="text-[11.5px] text-slate-700 mt-2.5 pt-2 border-t border-amber-200/70 italic">
                    Doğrulama Notu: {detay.ongoruler.kanit}
                  </p>
                )}
              </div>
            )}

            {detay.olasi_etkiler?.length > 0 && (
              <div className="pt-4 border-t border-slate-200 mb-5">
                <h3 style={GAZETE_FONTU} className="text-sm font-bold text-slate-950 mb-2">Stratejik Yansımalar</h3>
                <ul className="space-y-1.5 text-[13.5px] text-slate-700 leading-relaxed">
                  {detay.olasi_etkiler.map((e, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-slate-400 font-bold">—</span>
                      <span>{e}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Aktörler ve Kriz Zaman Tüneli Tetikleyicisi */}
            {detay.kilit_aktorler?.length > 0 && (
              <div className="pt-3 border-t border-slate-200 mb-5">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">AKTÖRLER & DOSYA ZAMAN TÜNELİ:</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
                  {detay.kilit_aktorler.slice(0, 4).map((a, i) => {
                    const { isim, rol } = aktorKisalt(a);
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => krizZamanTuneliAc(isim, detay)}
                        title={`${isim} kronolojik zaman tünelini aç`}
                        className="inline-flex items-center gap-1 bg-slate-100 hover:bg-blue-50 hover:text-blue-900 px-2.5 py-1 rounded-lg text-slate-800 transition cursor-pointer"
                      >
                        <GitCommit className="w-3 h-3 text-blue-700 shrink-0" />
                        <span className="font-semibold">{isim}</span>
                        {rol && <span className="text-[10px] text-slate-500">({rol})</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {iliskiliGecmisHaberler.length > 0 && (
              <div className="pt-4 border-t border-slate-200 mb-5">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <History className="w-3.5 h-3.5 text-slate-400" />
                    <span>SÜRECİN ÖNCEKİ ADIMLARI</span>
                  </span>
                  {detay.kilit_aktorler?.[0] && (
                    <button
                      type="button"
                      onClick={() => krizZamanTuneliAc(detay.kilit_aktorler[0].split('(')[0].trim(), detay)}
                      className="text-[10.5px] font-bold text-blue-700 hover:underline"
                    >
                      Tam Zaman Tüneli →
                    </button>
                  )}
                </div>
                <div className="space-y-2 border-l-2 border-slate-200 pl-3 ml-1">
                  {iliskiliGecmisHaberler.map((gh) => (
                    <div
                      key={gh.id}
                      onClick={() => haberiAc(gh)}
                      className="cursor-pointer group"
                    >
                      <span className="text-[10px] text-slate-400 block">
                        {new Date(gh.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })} • {gh.kategori}
                      </span>
                      <p style={GAZETE_FONTU} className="text-xs font-bold text-slate-800 group-hover:text-blue-800 transition">
                        {gh.baslik}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Yorumlar */}
            <div className="pt-4 border-t border-slate-200 mb-5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2.5">
                DEĞERLENDİRME & YORUMLAR ({aktifYorumlar.length})
              </span>

              {aktifYorumlar.length > 0 && (
                <div className="space-y-2.5 mb-3">
                  {aktifYorumlar.map((y) => (
                    <div key={y.id} className="bg-slate-50/90 border border-slate-200/60 rounded-xl p-3 text-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-slate-800">{y.yazar_adi}</span>
                        <div className="flex items-center gap-2 text-[10px] text-slate-400">
                          <span>{new Date(y.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}</span>
                          {kullanici?.id === y.user_id && (
                            <button onClick={() => yorumSil(y.id)} title="Sil" className="text-slate-400 hover:text-rose-600">
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="text-slate-700 leading-relaxed">{y.yorum}</p>
                    </div>
                  ))}
                </div>
              )}

              {kullanici ? (
                <form onSubmit={yorumEkle} className="flex gap-2">
                  <input
                    type="text"
                    value={yeniYorum}
                    onChange={(e) => setYeniYorum(e.target.value)}
                    placeholder="Analiz hakkında görüşünüzü yazın..."
                    className="flex-1 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-900"
                  />
                  <button
                    type="submit"
                    disabled={yorumGonderiliyor || !yeniYorum.trim()}
                    className="px-3.5 py-2 bg-slate-900 text-white text-[11px] font-bold rounded-xl hover:bg-slate-800 transition disabled:opacity-40"
                  >
                    Gönder
                  </button>
                </form>
              ) : (
                <button
                  onClick={() => setAuthModal(true)}
                  className="text-xs text-slate-500 hover:text-slate-900 underline underline-offset-4"
                >
                  Yorum yapmak ve beğenmek için giriş yapın.
                </button>
              )}
            </div>

            {/* Klasör Seçimi ve Kişisel Araştırma Notu */}
            <div className="pt-4 border-t border-slate-200 mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">DOSYA KLASÖRÜ & ARAŞTIRMA NOTU</span>
                {kullanici && (
                  <div className="flex items-center gap-1.5">
                    <Folder className="w-3 h-3 text-blue-700" />
                    <select
                      value={aktifKlasor}
                      onChange={(e) => {
                        if (e.target.value === '__yeni__') {
                          setYeniKlasorInputAcik(true);
                        } else {
                          klasorDegistir(e.target.value);
                        }
                      }}
                      className="text-[11px] font-semibold text-slate-800 bg-slate-100 border border-slate-200 rounded-md px-2 py-0.5 focus:outline-none"
                    >
                      {dosyamKlasorleri.map((k) => (
                        <option key={k} value={k}>{k}</option>
                      ))}
                      {!dosyamKlasorleri.includes(aktifKlasor) && (
                        <option value={aktifKlasor}>{aktifKlasor}</option>
                      )}
                      <option value="__yeni__">+ Yeni Klasör Oluştur...</option>
                    </select>
                  </div>
                )}
              </div>

              {kullanici && yeniKlasorInputAcik && (
                <div className="flex items-center gap-1.5 mb-2.5">
                  <FolderPlus className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                  <input
                    type="text"
                    value={yeniKlasorAdi}
                    onChange={(e) => setYeniKlasorAdi(e.target.value)}
                    placeholder="Örn: Ortadoğu Krizi, Tez Kaynakları..."
                    className="flex-1 px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (yeniKlasorAdi.trim()) {
                        klasorDegistir(yeniKlasorAdi.trim());
                        setYeniKlasorInputAcik(false);
                        setYeniKlasorAdi('');
                      }
                    }}
                    className="px-2.5 py-1 bg-blue-700 text-white text-[11px] font-bold rounded-lg"
                  >
                    Ekle
                  </button>
                  <button
                    type="button"
                    onClick={() => setYeniKlasorInputAcik(false)}
                    className="text-xs text-slate-400 hover:text-slate-700 px-1"
                  >
                    ✕
                  </button>
                </div>
              )}

              {kullanici ? (
                <div className="space-y-2">
                  <textarea
                    rows={2}
                    value={aktifNot}
                    onChange={(e) => setAktifNot(e.target.value)}
                    placeholder="Sadece sizin görebileceğiniz ders veya tez notunuz..."
                    className="w-full p-2.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-slate-900"
                  />
                  <div className="flex justify-end">
                    <button
                      onClick={notuKaydet}
                      disabled={notKaydediliyor}
                      className="px-3.5 py-1.5 bg-slate-900 text-white text-[11px] font-bold rounded-lg hover:bg-slate-800 transition"
                    >
                      {notKaydediliyor ? 'Kaydediliyor...' : 'Notu Kaydet'}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setAuthModal(true)}
                  className="text-xs text-slate-500 hover:text-slate-900 underline underline-offset-4"
                >
                  Bu habere özel not almak için giriş yapın.
                </button>
              )}
            </div>

            {detay.kaynak_url && (
              <div className="pt-3 border-t border-slate-200 flex justify-end">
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
