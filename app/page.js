'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  RefreshCw,
  Check,
  ExternalLink,
  ChevronRight,
  ChevronDown,
  User,
  Bookmark,
  LogOut,
  Heart,
  MessageSquare,
  Trash2,
  Bell,
  BellRing,
  Search,
  X,
  Volume2,
  Pause,
  Play,
  Download,
  History,
  BookOpen,
  Activity,
  Folder,
  FolderPlus,
  Sparkles,
  Copy,
  Filter,
  EyeOff,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  AlertCircle,
  Headphones,
  ThumbsUp,
  ThumbsDown,
  GitCommit,
  LayoutList,
  Calendar,
  ArrowUpRight,
  Moon,
  Sun,
  Users,
  ArrowLeftRight,
} from 'lucide-react';
import { supabase, supabaseYapilandirildi } from '../lib/supabase';
import { aramaFiltresiOlustur } from '../lib/metin';
import {
  AkademikKimlikFormu,
  ProfilMerkeziModal,
  KullaniciProfilModal,
  akademisyenMiKontrol,
  meslekUnvanlari,
  profiliNormallestir,
  profilKullaniciAdi,
} from '../components/ProfilVeSerhModulu';
import KisilerPaneli from '../components/KisilerPaneli';

const KATEGORI_STIL = {
  'Türkiye': { dot: 'bg-rose-600', badge: 'bg-rose-50 text-rose-800 border-rose-200/70' },
  'Dış Politika': { dot: 'bg-blue-700', badge: 'bg-blue-50 text-blue-900 border-blue-200/70' },
  'Ortadoğu & Avrasya': { dot: 'bg-amber-600', badge: 'bg-amber-50 text-amber-900 border-amber-200/70' },
  'Ekonomi': { dot: 'bg-emerald-700', badge: 'bg-emerald-50 text-emerald-900 border-emerald-200/70' },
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

const SERIF = { fontFamily: 'Georgia, "Times New Roman", Times, serif' };
const SAYFA_BOYUTU = 25;
const GUN_SAAT_DILIMI = 'Europe/Istanbul';

function gunAnahtari(tarih) {
  const d = new Date(tarih);
  if (Number.isNaN(d.getTime())) return 'bilinmeyen';
  return d.toLocaleDateString('en-CA', { timeZone: GUN_SAAT_DILIMI });
}

function gunBasligi(anahtar) {
  if (anahtar === 'bilinmeyen') return 'Tarihi Belirsiz';
  if (anahtar === gunAnahtari(new Date())) return 'Bugün';
  if (anahtar === gunAnahtari(new Date(Date.now() - 86400000))) return 'Dün';
  return new Date(`${anahtar}T12:00:00`).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    weekday: 'long',
  });
}

const TEMATIK_EKSENLER = [
  { id: 'Tümü', ad: 'Tüm Konular' },
  { id: 'siyaset', ad: 'Siyaset & Diplomasi' },
  { id: 'ekonomi', ad: 'Ekonomi & Finans' },
  { id: 'guvenlik', ad: 'Savunma & Güvenlik' },
  { id: 'enerji', ad: 'Enerji & Koridorlar' },
];

function haberTemasiBul(haber) {
  if (haber.konu_ekseni) {
    const eslesen = TEMATIK_EKSENLER.find((e) => e.id === haber.konu_ekseni);
    if (eslesen && eslesen.id !== 'Tümü') return eslesen;
  }

  const metin = `${haber.baslik || ''} ${haber.net_bilgi || ''} ${haber.arka_plan || ''} ${(haber.kilit_aktorler || []).join(' ')}`.toLocaleLowerCase('tr-TR');

  const ekonomiSkor = ['faiz', 'enflasyon', 'tcmb', 'merkez bankası', 'dolar', 'euro', 'borsa', 'bütçe', 'vergi', 'ihracat', 'ithalat', 'kredi', 'ekonomi', 'piyasa', 'cari açık', 'yatırım', 'ücret', 'asgari'].filter((k) => metin.includes(k)).length;
  const guvenlikSkor = ['savunma', 'nato', 'askeri', 'ordu', 'siha', 'iha', 'füze', 'terör', 'sınır ötesi', 'operasyon', 'istihbarat', 'güvenlik', 'çatışma', 'ateşkes', 'silah'].filter((k) => metin.includes(k)).length;
  const enerjiSkor = ['enerji', 'doğalgaz', 'petrol', 'lng', 'boru hattı', 'nükleer', 'koridor', 'liman', 'lojistik', 'ticaret yolu', 'elektrik', 'maden'].filter((k) => metin.includes(k)).length;

  if (haber.kategori === 'Ekonomi' || (ekonomiSkor >= 2 && ekonomiSkor >= guvenlikSkor && ekonomiSkor >= enerjiSkor)) {
    return { id: 'ekonomi', ad: 'Ekonomi & Finans' };
  }
  if (enerjiSkor >= 2 && enerjiSkor > guvenlikSkor) {
    return { id: 'enerji', ad: 'Enerji & Koridorlar' };
  }
  if (guvenlikSkor >= 2) {
    return { id: 'guvenlik', ad: 'Savunma & Güvenlik' };
  }
  return { id: 'siyaset', ad: 'Siyaset & Diplomasi' };
}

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
  if (u.includes('scmp')) return 'SCMP';
  if (u.includes('tass')) return 'TASS';
  if (u.includes('cnbc')) return 'CNBC';
  if (u.includes('marketwatch')) return 'MarketWatch';
  if (u.includes('theguardian')) return 'The Guardian';
  if (u.includes('npr.org')) return 'NPR';
  if (u.includes('aa.com.tr')) return 'AA';
  if (u.includes('bbc')) return 'BBC';
  if (u.includes('trthaber')) return 'TRT';
  try {
    return new URL(url).hostname.replace('www.', '').split('.').at(0) || '';
  } catch {
    return '';
  }
}

function aktorKisalt(metin) {
  const parcalar = metin.split('(');
  const isim = (parcalar.at(0) || '').trim();
  let rol = parcalar.at(1) ? parcalar.at(1).replace(')', '').trim() : '';
  if (rol.length > 22) rol = rol.slice(0, 20).trim() + '…';
  return { isim, rol };
}

function kelimeCikar(metin) {
  if (!metin) return [];
  const durakKelimeler = new Set(['ve', 'ile', 'için', 'bir', 'bu', 'da', 'de', 'olan', 'olarak', 'göre', 'daha', 'yeni', 'son', 'üzerine', 'karşı', 'arasında', 'karar', 'açıklama']);
  return metin
    .toLocaleLowerCase('tr-TR')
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
  const [tematikEksen, setTematikEksen] = useState('Tümü');
  const [sadeceKritik, setSadeceKritik] = useState(false);
  const [filtrePanelAcik, setFiltrePanelAcik] = useState(false);
  const [haberler, setHaberler] = useState([]);
  const [haftalik, setHaftalik] = useState(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [dahaFazlaYukleniyor, setDahaFazlaYukleniyor] = useState(false);
  const [dahaFazlaVar, setDahaFazlaVar] = useState(true);
  const [guncelleniyor, setGuncelleniyor] = useState(false);
  const [karanlik, setKaranlik] = useState(true);

  const [filtreliArsivHaberler, setFiltreliArsivHaberler] = useState(null);
  const [filtreYukleniyor, setFiltreYukleniyor] = useState(false);

  const [aramaMetni, setAramaMetni] = useState('');
  const [arsivAramaSonuclari, setArsivAramaSonuclari] = useState(null);
  const [araniyor, setAraniyor] = useState(false);
  const aramaInputRef = useRef(null);

  const [detay, setDetay] = useState(null);
  const [modalAcik, setModalAcik] = useState(false);
  const [aktifBolum, setAktifBolum] = useState('analiz');
  const [okunanlar, setOkunanlar] = useState([]);
  const [mesaj, setMesaj] = useState('');

  const [tunelKonu, setTunelKonu] = useState('');
  const [tunelIkinciAktor, setTunelIkinciAktor] = useState('');
  const [kiyasSeciciAcik, setKiyasSeciciAcik] = useState(false);
  const [tunelHaberler, setTunelHaberler] = useState([]);
  const [tunelYukleniyor, setTunelYukleniyor] = useState(false);

  const [ongoruOylari, setOngoruOylari] = useState({ katiliyorum: 0, gerceklesmez: 0 });
  const [kullaniciOngoruOyu, setKullaniciOngoruOyu] = useState(null);
  const [oyIsleniyor, setOyIsleniyor] = useState(false);

  const [seciliKavram, setSeciliKavram] = useState(null);

  const [sesDurumu, setSesDurumu] = useState({
    aktif: false,
    duraklatildi: false,
    hazirlaniyor: false,
    durumMetni: '',
    tur: null,
    baslik: '',
    metin: '',
  });
  const [okumaHizi, setOkumaHizi] = useState(1.1);
  const okumaHiziRef = useRef(1.1);
  const workerRef = useRef(null);
  const audioRef = useRef(null);
  const sesOturumRef = useRef(0);
  const sesCumlelerRef = useRef([]);
  const sesIndeksRef = useRef(0);
  const sesKuyrukRef = useRef(new Map());

  const [brifingYukleniyor, setBrifingYukleniyor] = useState(false);
  const [brifingMetni, setBrifingMetni] = useState('');
  const [brifingKisiselMi, setBrifingKisiselMi] = useState(false);
  const [brifingAcik, setBrifingAcik] = useState(false);

  const [bildirimAktif, setBildirimAktif] = useState(false);
  const [bildirimOnayModal, setBildirimOnayModal] = useState(false);
  const [bildirimIslemde, setBildirimIslemde] = useState(false);

  const [kullanici, setKullanici] = useState(null);
  const [kullaniciAdSoyad, setKullaniciAdSoyad] = useState('');
  const [kullaniciProfil, setKullaniciProfil] = useState(null);
  const [profilMerkeziAcik, setProfilMerkeziAcik] = useState(false);
  const [takipEdilenIdler, setTakipEdilenIdler] = useState([]);
  const [takipSayilari, setTakipSayilari] = useState({});
  const [uzmanSerhliHaberIdler, setUzmanSerhliHaberIdler] = useState(new Set());
  const [sadeceTakipEdilenUzmanlar, setSadeceTakipEdilenUzmanlar] = useState(false);
  const [profilModalId, setProfilModalId] = useState(null);
  const [hesapMenuAcik, setHesapMenuAcik] = useState(false);

  const [authModal, setAuthModal] = useState(false);
  const [authMod, setAuthMod] = useState('giris');
  const [adSoyad, setAdSoyad] = useState('');
  const [dogumTarihi, setDogumTarihi] = useState('');
  const [kayitMeslek, setKayitMeslek] = useState('');
  const [kayitUnvan, setKayitUnvan] = useState('');
  const [kayitKurum, setKayitKurum] = useState('');
  const [kayitUzmanliklar, setKayitUzmanliklar] = useState([]);
  const [email, setEmail] = useState('');
  const [sifre, setSifre] = useState('');
  const [authYukleniyor, setAuthYukleniyor] = useState(false);

  const [kayitlarMap, setKayitlarMap] = useState({});
  const [arsivHaberler, setArsivHaberler] = useState([]);
  const [aktifNot, setAktifNot] = useState('');
  const [aktifAlinti, setAktifAlinti] = useState('');
  const [aktifHerkeseAcik, setAktifHerkeseAcik] = useState(false);
  const [aktifKlasor, setAktifKlasor] = useState('Genel');
  const [yeniKlasorInputAcik, setYeniKlasorInputAcik] = useState(false);
  const [yeniKlasorAdi, setYeniKlasorAdi] = useState('');
  const [notKaydediliyor, setNotKaydediliyor] = useState(false);
  const [aktifUzmanSerhleri, setAktifUzmanSerhleri] = useState([]);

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
      try {
        setOkunanlar(JSON.parse(localStorage.getItem('perspektif_okunanlar') || '[]'));
        const kayitliTema = localStorage.getItem('perspektif_tema');
        if (kayitliTema === 'light') setKaranlik(false);
        else setKaranlik(true);
      } catch {}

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
        setKullaniciProfil(null);
        setTakipEdilenIdler([]);
        setTakipSayilari({});
        setUzmanSerhliHaberIdler(new Set());
        setSadeceTakipEdilenUzmanlar(false);
        setKayitlarMap({});
        setArsivHaberler([]);
        setKullaniciBegenileri(new Set());
        setDosyaSentezRaporu(null);
      }
    });

    function escKapat(e) {
      if (e.key === 'Escape') haberiKapat();
    }
    window.addEventListener('keydown', escKapat);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener('keydown', escKapat);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, []);

  // Eski push aboneliklerinde user_id boş kalmış olabilir; giriş yapıldığında
  // aboneliği tekrar kaydederek kullanıcıya bağla (takipçi bildirimi için şart).
  useEffect(() => {
    if (!kullanici) return;
    if (
      typeof window === 'undefined' ||
      !('serviceWorker' in navigator) ||
      !('Notification' in window) ||
      Notification.permission !== 'granted'
    ) {
      return;
    }

    let iptal = false;
    (async () => {
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (!sub || iptal) return;

        await fetch('/api/bildirim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(await yetkiBasligi()) },
          body: JSON.stringify({ subscription: sub.toJSON() }),
        });
      } catch {
        // Abonelik yeniden bağlanamasa da uygulama çalışmaya devam eder.
      }
    })();

    return () => {
      iptal = true;
    };
  }, [kullanici]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (detay) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [detay]);

  function temaDegistir() {
    const yeni = !karanlik;
    setKaranlik(yeni);
    try {
      localStorage.setItem('perspektif_tema', yeni ? 'dark' : 'light');
    } catch {}
  }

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
        const aramaFiltresi = aramaFiltresiOlustur(q, ['baslik', 'net_bilgi', 'arka_plan']);
        const { data } = aramaFiltresi
          ? await supabase
              .from('haberler')
              .select('*')
              .or(aramaFiltresi)
              .order('created_at', { ascending: false })
              .limit(30)
          : { data: [] };

        const qLower = q.toLocaleLowerCase('tr-TR');
        const aktorEslesenler = haberler.filter((h) =>
          (h.kilit_aktorler || []).some((a) => a.toLocaleLowerCase('tr-TR').includes(qLower))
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

  useEffect(() => {
    const filtreAktif = kategori !== 'Tümü' || tematikEksen !== 'Tümü' || sadeceKritik;
    if (!filtreAktif || sekme !== 'gunluk' || aramaMetni.trim().length > 0) {
      setFiltreliArsivHaberler(null);
      setFiltreYukleniyor(false);
      return;
    }

    let iptal = false;
    async function filtreliArsiviGetir() {
      setFiltreYukleniyor(true);
      try {
        let query = supabase
          .from('haberler')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(300);

        if (kategori !== 'Tümü') {
          query = query.eq('kategori', kategori);
        }
        if (sadeceKritik) {
          query = query.gte('onem_puani', 8);
        }

        const { data } = await query;
        if (!iptal && data) {
          setFiltreliArsivHaberler(data);
          if (data.length > 0) {
            etkilesimleriGetir(data.map((x) => x.id), kullanici?.id);
          }
        }
      } catch (e) {
        console.error(e);
      }
      if (!iptal) setFiltreYukleniyor(false);
    }

    filtreliArsiviGetir();
    return () => { iptal = true; };
  }, [kategori, tematikEksen, sadeceKritik, sekme, aramaMetni]);

  function workerHazirla() {
    if (workerRef.current) return workerRef.current;
    const w = new Worker('/tts-worker.js', { type: 'module' });
    workerRef.current = w;
    return w;
  }

  function metniCumlelereBol(metin) {
    const temiz = metin.replace(/[*#_`>]/g, '').replace(/\s+/g, ' ').trim();
    return temiz
      .replace(/([.!?…]+)\s+/g, '$1|')
      .split('|')
      .map((s) => s.trim())
      .filter((s) => s.length > 1);
  }

  function cumleSentezle(worker, id, text) {
    return new Promise((resolve, reject) => {
      const dinleyici = (event) => {
        const msg = event.data;
        if (msg.type === 'status') {
          setSesDurumu((prev) => (prev.aktif ? { ...prev, durumMetni: msg.message } : prev));
        } else if (msg.type === 'ready') {
          setSesDurumu((prev) => (prev.aktif ? { ...prev, durumMetni: 'Ses sentezleniyor...' } : prev));
        } else if (msg.type === 'audio' && msg.id === id) {
          worker.removeEventListener('message', dinleyici);
          const blob = new Blob([msg.wavBuffer], { type: 'audio/wav' });
          resolve(URL.createObjectURL(blob));
        } else if (msg.type === 'error' && msg.id === id) {
          worker.removeEventListener('message', dinleyici);
          reject(new Error(msg.error));
        }
      };
      worker.addEventListener('message', dinleyici);
      worker.postMessage({ id, text });
    });
  }

  async function sesliMetinOku(metin, tur, baslik) {
    if (typeof window === 'undefined') return;

    sesOturumRef.current += 1;
    const aktifOturum = sesOturumRef.current;

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    sesKuyrukRef.current.forEach((url) => {
      if (typeof url === 'string' && url.startsWith('blob:')) {
        URL.revokeObjectURL(url);
      }
    });
    sesKuyrukRef.current.clear();

    const cumleler = metniCumlelereBol(metin);
    if (cumleler.length === 0) return;

    sesCumlelerRef.current = cumleler;
    sesIndeksRef.current = 0;

    setSesDurumu({
      aktif: true,
      duraklatildi: false,
      hazirlaniyor: true,
      durumMetni: 'Meta Türkçe Nöral Ses hazırlanıyor...',
      tur,
      baslik,
      metin,
    });

    const worker = workerHazirla();

    const oncedenHazirla = (indeks) => {
      if (indeks >= cumleler.length || sesKuyrukRef.current.has(indeks)) return;
      sesKuyrukRef.current.set(indeks, 'bekliyor');
      cumleSentezle(worker, `${aktifOturum}-${indeks}`, cumleler.at(indeks))
        .then((url) => {
          if (sesOturumRef.current === aktifOturum) {
            sesKuyrukRef.current.set(indeks, url);
          } else {
            URL.revokeObjectURL(url);
          }
        })
        .catch(() => {
          sesKuyrukRef.current.delete(indeks);
        });
    };

    const siradakiParcaCal = async () => {
      if (sesOturumRef.current !== aktifOturum) return;

      const idx = sesIndeksRef.current;
      if (idx >= cumleler.length) {
        sesTamamenDurdur();
        return;
      }

      oncedenHazirla(idx + 1);

      try {
        let audioUrl = sesKuyrukRef.current.get(idx);
        if (!audioUrl || audioUrl === 'bekliyor') {
          setSesDurumu((prev) => ({
            ...prev,
            hazirlaniyor: true,
            durumMetni: idx === 0 ? 'Meta Türkçe Nöral Ses hazırlanıyor...' : 'Sonraki cümle hazırlanıyor...',
          }));
          audioUrl = await cumleSentezle(worker, `${aktifOturum}-${idx}`, cumleler.at(indeks));
          if (sesOturumRef.current !== aktifOturum) {
            URL.revokeObjectURL(audioUrl);
            return;
          }
          sesKuyrukRef.current.set(idx, audioUrl);
        }

        const audio = new Audio(audioUrl);
        audio.playbackRate = okumaHiziRef.current;
        audioRef.current = audio;

        setSesDurumu((prev) => ({
          ...prev,
          hazirlaniyor: false,
          duraklatildi: false,
          durumMetni: 'META MMS-TTS TÜRKÇE AKTİF',
        }));

        audio.onended = () => {
          if (sesOturumRef.current !== aktifOturum) return;
          URL.revokeObjectURL(audioUrl);
          sesKuyrukRef.current.delete(idx);
          sesIndeksRef.current += 1;
          siradakiParcaCal();
        };

        audio.onerror = () => {
          if (sesOturumRef.current !== aktifOturum) return;
          sesIndeksRef.current += 1;
          siradakiParcaCal();
        };

        await audio.play();
      } catch (err) {
        if (sesOturumRef.current !== aktifOturum) return;
        uyari('Ses motoru hatası: ' + err.message);
        sesTamamenDurdur();
      }
    };

    siradakiParcaCal();
  }

  function sesDuraklatDevam() {
    if (!sesDurumu.aktif || !audioRef.current) return;

    if (sesDurumu.duraklatildi) {
      audioRef.current.play().catch(() => {});
      setSesDurumu((prev) => ({ ...prev, duraklatildi: false }));
    } else {
      audioRef.current.pause();
      setSesDurumu((prev) => ({ ...prev, duraklatildi: true }));
    }
  }

  function sesTamamenDurdur() {
    sesOturumRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    sesKuyrukRef.current.forEach((val) => {
      if (typeof val === 'string' && val.startsWith('blob:')) {
        URL.revokeObjectURL(val);
      }
    });
    sesKuyrukRef.current.clear();
    sesCumlelerRef.current = [];
    sesIndeksRef.current = 0;
    setSesDurumu({
      aktif: false,
      duraklatildi: false,
      hazirlaniyor: false,
      durumMetni: '',
      tur: null,
      baslik: '',
      metin: '',
    });
  }

  function sesHiziDegistir() {
    const hizlar = [1, 1.1, 1.25];
    const sonrakiHiz = hizlar.at((hizlar.indexOf(okumaHiziRef.current) + 1) % hizlar.length);
    okumaHiziRef.current = sonrakiHiz;
    setOkumaHizi(sonrakiHiz);
    if (audioRef.current) {
      audioRef.current.playbackRate = sonrakiHiz;
    }
  }

  async function sabahBrifingiBaslat(sadeceMetinAc = false, zorlaYenile = false) {
    if (!sadeceMetinAc && !zorlaYenile && sesDurumu.aktif && sesDurumu.tur === 'brifing') {
      sesDuraklatDevam();
      return;
    }

    if (brifingMetni && !zorlaYenile) {
      setBrifingAcik(true);
      if (!sadeceMetinAc) {
        sesliMetinOku(brifingMetni, 'brifing', brifingKisiselMi ? 'Kişisel Sabah Brifingi' : 'Sabah Brifingi (09:00)');
      }
      return;
    }

    setBrifingYukleniyor(true);
    try {
      const kisiselMod = Boolean(
        kullanici &&
          (dosyamKlasorleri.length > 1 || ilgiProfili.aktif || takipEdilenIdler.length > 0)
      );
      let res;

      if (kisiselMod) {
        const oncelikliKategoriler = Object.entries(ilgiProfili.kategoriler || {})
          .sort((a, b) => b.at(1) - a.at(1))
          .slice(0, 3)
          .map(([k]) => k);

        // Takip edilen uzmanların son görüşleri brifinge girer.
        let uzmanGorusleri = [];
        if (takipEdilenIdler.length > 0) {
          try {
            const akisRes = await fetch('/api/takip/akis', {
              headers: await yetkiBasligi(),
              cache: 'no-store',
            });
            if (akisRes.ok) {
              const akisVeri = await akisRes.json();
              uzmanGorusleri = (akisVeri.akis || []).slice(0, 3).map((s) => ({
                uzman: s.yazar_adi || 'Uzman',
                unvan: s.yazar_unvan || '',
                baslik: s.haberler?.baslik || '',
                gorus: (s.kisisel_not || s.alinti_metni || '').slice(0, 220),
              }));
            }
          } catch {
            // Akış alınamazsa brifing yine hazırlanır.
          }
        }

        res = await fetch('/api/sabah-brifingi', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kisiselBaglam: {
              adSoyad: kullaniciAdSoyad || '',
              klasorler: dosyamKlasorleri.filter((k) => k !== 'Genel'),
              kategoriler: oncelikliKategoriler,
              aktorler: Array.from(ilgiProfili.aktorler || []).slice(0, 5),
              uzmanGorusleri,
            },
          }),
        });
      } else {
        res = await fetch('/api/sabah-brifingi');
      }

      const data = await res.json();
      if (res.ok && data.metin) {
        setBrifingMetni(data.metin);
        setBrifingKisiselMi(Boolean(data.kisisellestirildi));
        setBrifingAcik(true);
        if (!sadeceMetinAc) {
          sesliMetinOku(
            data.metin,
            'brifing',
            data.kisisellestirildi ? 'Kişisel Sabah Brifingi' : 'Sabah Brifingi (09:00)'
          );
        }
      } else {
        uyari(data.error || 'Brifing hazırlanamadı.');
      }
    } catch {
      uyari('Brifing bağlantısı kurulamadı.');
    }
    setBrifingYukleniyor(false);
  }

  async function krizZamanTuneliAc(birinciKonu, kaynakHaber = null, ikinciKonu = '') {
    const hedef1 = (birinciKonu || gununNabzi?.topAktorler?.at(0) || 'Türkiye').split('(').at(0).trim();
    const hedef2 = (ikinciKonu || '').split('(').at(0).trim();

    setSekme('tunel');
    setTunelKonu(hedef1);
    setTunelIkinciAktor(hedef2);
    if (!hedef2) setKiyasSeciciAcik(false);
    setTunelYukleniyor(true);

    try {
      const kolonlar = ['baslik', 'net_bilgi', 'arka_plan'];
      const orSorgusu = [
        aramaFiltresiOlustur(hedef1, kolonlar),
        hedef2 ? aramaFiltresiOlustur(hedef2, kolonlar) : null,
      ]
        .filter(Boolean)
        .join(',');

      const { data } = orSorgusu
        ? await supabase
            .from('haberler')
            .select('*')
            .or(orSorgusu)
            .order('created_at', { ascending: true })
            .limit(45)
        : { data: [] };

      const sonuc = data && data.length > 0 ? data : kaynakHaber ? [kaynakHaber] : [];
      setTunelHaberler(sonuc);
    } catch {
      setTunelHaberler(kaynakHaber ? [kaynakHaber] : []);
    }
    setTunelYukleniyor(false);
  }

  const aktorProfilAnalizi = useMemo(() => {
    if (!tunelKonu || tunelHaberler.length === 0) return null;
    const h1Lower = tunelKonu.toLocaleLowerCase('tr-TR');
    const h2Lower = tunelIkinciAktor.toLocaleLowerCase('tr-TR');

    const birinciHaberler = [];
    const ortakHaberler = [];
    const iliskiliAktorSayac = {};
    const temaSayac = {};
    let toplamPuan = 0;

    tunelHaberler.forEach((h) => {
      const metin = `${h.baslik || ''} ${h.net_bilgi || ''} ${h.arka_plan || ''} ${(h.kilit_aktorler || []).join(' ')}`.toLocaleLowerCase('tr-TR');
      const birinciVar = metin.includes(h1Lower);
      const ikinciVar = h2Lower ? metin.includes(h2Lower) : false;

      if (birinciVar) {
        birinciHaberler.push(h);
        toplamPuan += h.onem_puani || 6;
        const tema = haberTemasiBul(h);
        temaSayac[tema.ad] = (temaSayac[tema.ad] || 0) + 1;

        (h.kilit_aktorler || []).forEach((a) => {
          const temiz = a.split('(').at(0).trim();
          if (temiz.length > 1 && temiz.toLocaleLowerCase('tr-TR') !== h1Lower) {
            iliskiliAktorSayac[temiz] = (iliskiliAktorSayac[temiz] || 0) + 1;
          }
        });
      }

      if (birinciVar && ikinciVar) {
        ortakHaberler.push(h);
      }
    });

    const baskinTema = Object.entries(temaSayac).sort((a, b) => b.at(1) - a.at(1)).at(0)?.at(0) || 'Siyaset & Diplomasi';
    const baglantiliAktorler = Object.entries(iliskiliAktorSayac)
      .sort((a, b) => b.at(1) - a.at(1))
      .slice(0, 6)
      .map(([isim, sayi]) => ({ isim, sayi }));

    const ortPuan = birinciHaberler.length > 0 ? (toplamPuan / birinciHaberler.length).toFixed(1) : '0.0';

    return {
      vakaSayisi: birinciHaberler.length,
      ortPuan,
      baskinTema,
      baglantiliAktorler,
      ortakHaberler,
    };
  }, [tunelKonu, tunelIkinciAktor, tunelHaberler]);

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
      setKullaniciOngoruOyu(null);
      setOngoruOylari((prev) => ({ ...prev, [secim]: Math.max(0, prev[secim] - 1) }));
      const { error } = await supabase
        .from('ongoru_oylari')
        .delete()
        .eq('haber_id', detay.id)
        .eq('user_id', kullanici.id);
      if (error) {
        uyari('Oy silinemedi: ' + error.message);
        ongoruOylariGetir(detay.id, kullanici.id);
      }
    } else {
      setKullaniciOngoruOyu(secim);
      setOngoruOylari((prev) => ({
        katiliyorum: prev.katiliyorum + (secim === 'katiliyorum' ? 1 : 0) - (oncekiOy === 'katiliyorum' ? 1 : 0),
        gerceklesmez: prev.gerceklesmez + (secim === 'gerceklesmez' ? 1 : 0) - (oncekiOy === 'gerceklesmez' ? 1 : 0),
      }));
      const { error } = await supabase.from('ongoru_oylari').upsert(
        { haber_id: detay.id, user_id: kullanici.id, oy: secim },
        { onConflict: 'haber_id,user_id' }
      );
      if (error) {
        uyari('Oy kaydedilemedi: ' + error.message);
        ongoruOylariGetir(detay.id, kullanici.id);
      } else {
        uyari('Öngörü oyunuz kaydedildi.');
      }
    }
    setOyIsleniyor(false);
  }

  const gununNabzi = useMemo(() => {
    if (!haberler || haberler.length === 0) return null;
    const sonHaberler = haberler.slice(0, 25);
    const aktorSayac = {};
    let kritikSayisi = 0;

    sonHaberler.forEach((h) => {
      if ((h.onem_puani || 0) >= 8) kritikSayisi++;
      (h.kilit_aktorler || []).forEach((a) => {
        const isim = a.split('(').at(0).trim();
        if (isim.length > 1) {
          aktorSayac[isim] = (aktorSayac[isim] || 0) + 1;
        }
      });
    });

    const topAktorler = Object.entries(aktorSayac)
      .sort((a, b) => b.at(1) - a.at(1))
      .slice(0, 8)
      .map(([isim]) => isim);

    return { topAktorler, kritikSayisi };
  }, [haberler]);

  const tahminKarnesi = useMemo(() => {
    let tuttu = 0;
    let degisti = 0;
    let bekliyor = 0;
    let sonDogrulananHaber = null;

    haberler.forEach((h) => {
      const durum = h.ongoruler?.durum;
      if (durum === 'tuttu') {
        tuttu++;
        if (!sonDogrulananHaber) sonDogrulananHaber = h;
      } else if (durum === 'degisti') {
        degisti++;
      } else if (h.ongoruler?.tahmin) {
        bekliyor++;
      }
    });

    const sonuclanan = tuttu + degisti;
    const oran = sonuclanan > 0 ? Math.round((tuttu / sonuclanan) * 100) : null;
    return { tuttu, degisti, bekliyor, oran, sonDogrulananHaber };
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
    arsivHaberler.forEach((h) => {
      if (kayitlarMap[h.id]?.kisisel_not?.trim()) notluSayisi++;
    });
    return { toplam: arsivHaberler.length, notluSayisi };
  }, [arsivHaberler, kayitlarMap]);

  const filtrelenmisDosyam = useMemo(() => {
    return arsivHaberler.filter((h) => {
      const kayit = kayitlarMap[h.id] || {};
      const klasor = kayit.klasor || 'Genel';

      if (dosyamKlasorFiltre !== 'Tümü' && klasor !== dosyamKlasorFiltre) return false;
      if (dosyamDurumFiltre === 'notlu' && !kayit.kisisel_not?.trim()) return false;
      if (dosyamDurumFiltre === 'kritik' && (h.onem_puani || 0) < 8) return false;

      if (dosyamArama.trim()) {
        const q = dosyamArama.toLocaleLowerCase('tr-TR');
        const metinHavuzu = `${h.baslik} ${h.net_bilgi} ${kayit.kisisel_not || ''} ${(h.kilit_aktorler || []).join(' ')}`.toLocaleLowerCase('tr-TR');
        if (!metinHavuzu.includes(q)) return false;
      }

      return true;
    });
  }, [arsivHaberler, kayitlarMap, dosyamKlasorFiltre, dosyamDurumFiltre, dosyamArama]);

  const iliskiliGecmisHaberler = useMemo(() => {
    if (!detay || haberler.length < 2) return [];
    const hedefAktorler = new Set(
      (detay.kilit_aktorler || []).map((a) => a.split('(').at(0).trim().toLocaleLowerCase('tr-TR')).filter((x) => x.length > 2)
    );
    const hedefKelimeler = new Set(kelimeCikar(detay.baslik));

    return haberler
      .filter((h) => h.id !== detay.id)
      .map((h) => {
        let skor = 0;
        const hAktorler = (h.kilit_aktorler || []).map((a) => a.split('(').at(0).trim().toLocaleLowerCase('tr-TR'));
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
    if (!metin) return null;
    const terimler = Object.keys(KAVRAM_SOZLUGU);
    const regex = new RegExp(`(?<![\\p{L}\\p{N}])(${terimler.join('|')})(?![\\p{L}\\p{N}])`, 'giu');
    const parcalar = metin.split(regex);

    return parcalar.map((parca, idx) => {
      const kucuk = parca.toLocaleLowerCase('tr-TR');
      if (KAVRAM_SOZLUGU[kucuk]) {
        return (
          <button
            key={idx}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSeciliKavram({ terim: parca, aciklama: KAVRAM_SOZLUGU[kucuk] });
            }}
            className={`underline decoration-dotted underline-offset-4 font-medium px-1 rounded-xs transition cursor-help ${
              karanlik
                ? 'decoration-amber-400 bg-amber-400/15 hover:bg-amber-400/25 text-amber-200'
                : 'decoration-blue-700/80 bg-blue-50/70 hover:bg-blue-100 text-slate-950'
            }`}
            title="Kavram tanımını gör"
          >
            {parca}
          </button>
        );
      }
      return <React.Fragment key={idx}>{parca}</React.Fragment>;
    });
  }

  function haberSesliOkumaDegistir() {
    if (!detay) return;
    if (sesDurumu.aktif && sesDurumu.tur === 'haber') {
      sesDuraklatDevam();
      return;
    }

    const korNoktaMetin = detay.karsit_tezler?.kor_nokta ? `Perde arkası kör nokta: ${detay.karsit_tezler.kor_nokta}. ` : '';
    const turkiyeMetin = detay.somut_etki?.turkiye_etkisi ? `Türkiye'ye etkisi: ${detay.somut_etki.turkiye_etkisi}. ` : '';
    const okunacakMetin = `${detay.baslik}. ${detay.net_bilgi}. ${detay.arka_plan || ''}. ${korNoktaMetin}${turkiyeMetin}`;
    sesliMetinOku(okunacakMetin, 'haber', detay.baslik);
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
      if (h.karsit_tezler?.kor_nokta) md += `- **Kör Nokta:** ${h.karsit_tezler.kor_nokta}\n`;
      if (h.somut_etki?.turkiye_etkisi) md += `- **Türkiye Etkisi:** ${h.somut_etki.turkiye_etkisi}\n`;
      if (kayit.alinti_metni?.trim()) md += `\n> **Alıntı:** "${kayit.alinti_metni.trim()}"\n`;
      if (kayit.kisisel_not?.trim()) md += `\n> **Araştırmacı Notu / Şerhi:** ${kayit.kisisel_not.trim()}\n`;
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

  async function dosyaSenteziUret(hedefKlasorParam) {
    const aktifKlasorSecim = typeof hedefKlasorParam === 'string' ? hedefKlasorParam : dosyamKlasorFiltre;
    const hedefListe = aktifKlasorSecim !== 'Tümü'
      ? arsivHaberler.filter((h) => (kayitlarMap[h.id]?.klasor || 'Genel') === aktifKlasorSecim)
      : filtrelenmisDosyam.length > 0
      ? filtrelenmisDosyam
      : arsivHaberler;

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
          klasorAdi: aktifKlasorSecim !== 'Tümü' ? aktifKlasorSecim : 'Kişisel Araştırma Dosyası',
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
        uyari('VAPID anahtarı eksik.');
        setBildirimIslemde(false);
        return;
      }

      const reg = await navigator.serviceWorker.ready;
      const eskiSub = await reg.pushManager.getSubscription();
      if (eskiSub) await eskiSub.unsubscribe();

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });

      const res = await fetch('/api/bildirim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(await yetkiBasligi()) },
        body: JSON.stringify({ subscription: sub.toJSON() }),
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
            headers: { 'Content-Type': 'application/json', ...(await yetkiBasligi()) },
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
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    const gorunenAd =
      profil?.ad_soyad ||
      userObj.user_metadata?.ad_soyad ||
      (userObj.email ? userObj.email.split('@').at(0) : 'Okuyucu');
    setKullaniciAdSoyad(gorunenAd);
    setKullaniciProfil(
      profiliNormallestir(profil) || {
        id: userId,
        ad_soyad: gorunenAd,
        meslek: userObj.user_metadata?.meslek || '',
        unvan: userObj.user_metadata?.unvan || '',
        kurum: userObj.user_metadata?.kurum || '',
        uzmanlik_alanlari: userObj.user_metadata?.uzmanlik_alanlari || [],
      }
    );

    await takipOzetiniYenile();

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
          id: item.id,
          haber_id: item.haber_id,
          kayitli: item.kayitli,
          okundu: item.okundu,
          kisisel_not: item.kisisel_not || '',
          alinti_metni: item.alinti_metni || '',
          herkese_acik: Boolean(item.herkese_acik),
          klasor: item.klasor || 'Genel',
          klasor_adi: item.klasor || 'Genel',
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
          const isim = a.split('(').at(0).trim().toLocaleLowerCase('tr-TR');
          if (isim.length > 2) aktorler.add(isim);
        });
      }
    });

    return { aktif: true, kategoriler: kategoriSayac, kelimeler, aktorler, ilgilenilenIdler };
  }, [kullaniciBegenileri, kayitlarMap, haberler, arsivHaberler]);

  function ilginiziCekebilirMi(haber) {
    if (!kullanici) return false;
    if (okunanlar.includes(haber.id)) return false;

    const uzmanliklar = kullaniciProfil?.uzmanlik_alanlari || [];
    if (uzmanliklar.length > 0) {
      const metin = `${haber.baslik || ''} ${haber.net_bilgi || ''} ${haber.kategori || ''}`.toLocaleLowerCase('tr-TR');
      const uzmanlikEslesmesi = uzmanliklar.some((u) => {
        const parcalar = u.toLocaleLowerCase('tr-TR').split('&').map((p) => p.trim());
        return parcalar.some((p) => p.length > 2 && metin.includes(p));
      });
      if (uzmanlikEslesmesi) return true;
    }

    if (!ilgiProfili.aktif || ilgiProfili.ilgilenilenIdler.has(haber.id)) return false;

    let skor = 0;
    if ((ilgiProfili.kategoriler[haber.kategori] || 0) >= 2) skor += 1;

    const baslikKelimeleri = kelimeCikar(haber.baslik);
    let ortakKelime = 0;
    baslikKelimeleri.forEach((k) => {
      if (ilgiProfili.kelimeler.has(k)) ortakKelime++;
    });
    if (ortakKelime >= 1) skor += 2;

    const haberAktorleri = (haber.kilit_aktorler || []).map((a) => a.split('(').at(0).trim().toLocaleLowerCase('tr-TR'));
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
      if (wData?.at(0)) setHaftalik(wData.at(0));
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

  function bolumeGit(bolumId) {
    setAktifBolum(bolumId);
    const el = document.getElementById(`bolum-${bolumId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function cekmeceKaydirildi(e) {
    const konteyner = e.currentTarget;
    const bolumler = ['analiz', 'perspektif', 'etki', 'notlar'];
    for (let i = bolumler.length - 1; i >= 0; i--) {
      const el = document.getElementById(`bolum-${bolumler.at(i)}`);
      if (el && el.offsetTop - konteyner.offsetTop - 90 <= konteyner.scrollTop) {
        setAktifBolum(bolumler.at(i));
        break;
      }
    }
  }

  async function haberiAc(h, hedefBolum = 'analiz') {
    setSeciliKavram(null);
    setAktifBolum(hedefBolum);
    setDetay(h);
    setAktifNot(kayitlarMap[h.id]?.kisisel_not || '');
    setAktifAlinti(kayitlarMap[h.id]?.alinti_metni || '');
    setAktifHerkeseAcik(Boolean(kayitlarMap[h.id]?.herkese_acik));
    setAktifKlasor(kayitlarMap[h.id]?.klasor || 'Genel');
    setYeniKlasorInputAcik(false);
    setYeniKlasorAdi('');
    setAktifYorumlar([]);
    setAktifUzmanSerhleri([]);
    setYeniYorum('');

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setModalAcik(true);
      });
    });

    if (hedefBolum !== 'analiz') {
      setTimeout(() => bolumeGit(hedefBolum), 330);
    }

    ongoruOylariGetir(h.id, kullanici?.id);

    const [{ data: yData }, { data: serhData }] = await Promise.all([
      supabase
        .from('haber_yorumlari')
        .select('*')
        .eq('haber_id', h.id)
        .order('created_at', { ascending: true }),
      supabase
        .from('kullanici_kayitlari')
        .select('id, user_id, kisisel_not, alinti_metni, yazar_adi, yazar_unvan, yazar_uzmanlik, updated_at')
        .eq('haber_id', h.id)
        .eq('herkese_acik', true)
        .order('updated_at', { ascending: false }),
    ]);
    if (yData) setAktifYorumlar(yData);
    if (serhData) setAktifUzmanSerhleri(serhData);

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
    setSeciliKavram(null);
    setModalAcik(false);
    setTimeout(() => setDetay(null), 320);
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
    const yazarAdi = kullaniciAdSoyad || (kullanici.email ? kullanici.email.split('@').at(0) : 'Okuyucu');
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
      uyari('Değerlendirmeniz eklendi.');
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

  // Takip listesini, takipçi sayılarını ve takip edilen uzmanların şerh
  // düştüğü haberleri sunucudan tazeler. Tarayıcıdaki RLS / tablo izni
  // sorunları takibi bozmasın diye okuma API üzerinden yapılır.
  async function takipOzetiniYenile() {
    const basliklar = await yetkiBasligi();
    if (!basliklar.Authorization) return;

    try {
      const res = await fetch('/api/takip', { headers: basliklar, cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Takip listeniz okunamadı.');

      setTakipEdilenIdler(data.takipEdilenIdler || []);
      setTakipSayilari(data.sayilar || {});
      setUzmanSerhliHaberIdler(new Set(data.serhliHaberIdler || []));
    } catch (err) {
      uyari('Takip listeniz okunamadı: ' + err.message);
    }
  }

  async function uzmanTakipDegistir(hedefUserId) {
    if (!kullanici) {
      setAuthModal(true);
      uyari('Uzmanları takip etmek için giriş yapın.');
      return;
    }
    if (!hedefUserId || hedefUserId === kullanici.id) return;

    const takipEdiyor = takipEdilenIdler.includes(hedefUserId);
    const basliklar = await yetkiBasligi();

    if (!basliklar.Authorization) {
      setAuthModal(true);
      uyari('Uzmanları takip etmek için giriş yapın.');
      return;
    }

    try {
      const res = await fetch('/api/takip', {
        method: 'POST',
        headers: { ...basliklar, 'Content-Type': 'application/json' },
        body: JSON.stringify({ hedefUserId, takip: !takipEdiyor }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Takip güncellenemedi.');

      setTakipEdilenIdler(data.takipEdilenIdler || []);
      setTakipSayilari(data.sayilar || {});
      setUzmanSerhliHaberIdler(new Set(data.serhliHaberIdler || []));
      uyari(takipEdiyor ? 'Takip bırakıldı.' : 'Uzman takip edilmeye başlandı.');
    } catch (err) {
      uyari('Takip güncellenemedi: ' + err.message);
    }
  }

  async function arsivDurumuDegistir(e, haber) {
    if (e) e.stopPropagation();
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
        alinti_metni: aktifAlinti,
        herkese_acik: aktifHerkeseAcik,
        klasor: temizKlasor,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,haber_id' }
    );

    if (!error) {
      setKayitlarMap((prev) => ({
        ...prev,
        [detay.id]: {
          ...mevcut,
          kayitli: true,
          kisisel_not: aktifNot,
          alinti_metni: aktifAlinti,
          herkese_acik: aktifHerkeseAcik,
          klasor: temizKlasor,
          klasor_adi: temizKlasor,
        },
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
    const yeniKayitli = aktifNot.trim().length > 0 || aktifAlinti.trim().length > 0 ? true : mevcut.kayitli;
    const hedefKlasor = aktifKlasor || mevcut.klasor || 'Genel';
    const akademisyenMi = akademisyenMiKontrol(kullaniciProfil);
    const izinliUnvanlar = meslekUnvanlari(kullaniciProfil?.meslek);
    const guvenliUnvan =
      kullaniciProfil?.unvan && izinliUnvanlar.includes(kullaniciProfil.unvan)
        ? kullaniciProfil.unvan
        : '';
    // Uzman şerhi yalnızca akademisyen kimliğiyle yayınlanabilir.
    const yayinla = aktifHerkeseAcik && akademisyenMi;

    const yazarUnvanBilgi =
      (guvenliUnvan && guvenliUnvan !== 'Belirtmek İstemiyorum' ? guvenliUnvan : '') ||
      kullaniciProfil?.meslek ||
      '';

    const kayitVerisi = {
      user_id: kullanici.id,
      haber_id: detay.id,
      kayitli: yeniKayitli,
      okundu: true,
      kisisel_not: aktifNot,
      alinti_metni: aktifAlinti,
      herkese_acik: yayinla,
      yazar_adi: kullaniciAdSoyad || kullanici.email?.split('@').at(0),
      yazar_unvan: yazarUnvanBilgi,
      yazar_uzmanlik: kullaniciProfil?.uzmanlik_alanlari || [],
      klasor: hedefKlasor,
      updated_at: new Date().toISOString(),
    };

    const { data: guncelKayit, error } = await supabase
      .from('kullanici_kayitlari')
      .upsert(kayitVerisi, { onConflict: 'user_id,haber_id' })
      .select()
      .maybeSingle();

    setNotKaydediliyor(false);
    if (error) {
      uyari('Not kaydedilemedi: ' + error.message);
      return;
    }

    setKayitlarMap((prev) => ({
      ...prev,
      [detay.id]: {
        ...mevcut,
        id: guncelKayit?.id || mevcut.id,
        haber_id: detay.id,
        kayitli: yeniKayitli,
        kisisel_not: aktifNot,
        alinti_metni: aktifAlinti,
        herkese_acik: aktifHerkeseAcik,
        klasor: hedefKlasor,
        klasor_adi: hedefKlasor,
      },
    }));

    if (yeniKayitli && !arsivHaberler.some((x) => x.id === detay.id)) {
      setArsivHaberler((prev) => [detay, ...prev]);
    }

    // Şerh yeni yayınlandıysa ya da yayındaki metni değiştiyse takipçilere
    // push gönder; sonucu kullanıcıya açıkça söyle.
    const icerikDegisti =
      (mevcut.kisisel_not || '') !== aktifNot || (mevcut.alinti_metni || '') !== aktifAlinti;
    let bildirimNotu = '';

    if (
      yayinla &&
      (!mevcut.herkese_acik || icerikDegisti) &&
      (aktifNot.trim() || aktifAlinti.trim())
    ) {
      try {
        const basliklar = await yetkiBasligi();
        const bildirimRes = await fetch('/api/takip/bildirim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...basliklar },
          body: JSON.stringify({ haberId: detay.id, baslik: detay.baslik }),
        });
        const bildirimVeri = await bildirimRes.json().catch(() => ({}));

        if (bildirimVeri.gonderilen > 0) {
          bildirimNotu = ` ${bildirimVeri.gonderilen} takipçinize bildirim gönderildi.`;
        } else if (bildirimVeri.takipci === 0) {
          bildirimNotu = ' Sizi henüz takip eden olmadığı için bildirim gönderilmedi.';
        } else if (bildirimVeri.hata) {
          bildirimNotu = ` Bildirim gönderilemedi: ${bildirimVeri.hata}`;
        } else if (bildirimVeri.abonelik === 0) {
          bildirimNotu = ` ${bildirimVeri.takipci} takipçiniz var ama hiçbirinde bildirim izni açık değil.`;
        } else if (bildirimRes.ok) {
          bildirimNotu = ` ${bildirimVeri.takipci} takipçiniz var ama bildirimi açık cihaz bulunamadı.`;
        } else {
          bildirimNotu = ` Bildirim gönderilemedi: ${bildirimVeri.error || 'bilinmeyen hata'}`;
        }
      } catch {
        bildirimNotu = ' Bildirim durumu doğrulanamadı.';
      }
    }

    if (yayinla && (aktifNot.trim() || aktifAlinti.trim())) {
      setAktifUzmanSerhleri((prev) => [
        {
          id: guncelKayit?.id || `${kullanici.id}-${detay.id}`,
          user_id: kullanici.id,
          kisisel_not: aktifNot,
          alinti_metni: aktifAlinti,
          yazar_adi: kayitVerisi.yazar_adi,
          yazar_unvan: kayitVerisi.yazar_unvan,
          yazar_uzmanlik: kayitVerisi.yazar_uzmanlik,
          updated_at: kayitVerisi.updated_at,
        },
        ...prev.filter((s) => s.user_id !== kullanici.id),
      ]);
      uyari('Uzman şerhiniz yayınlandı ve öğrencilerinize açıldı.' + bildirimNotu);
    } else {
      setAktifUzmanSerhleri((prev) => prev.filter((s) => s.user_id !== kullanici.id));
      uyari(
        aktifHerkeseAcik && !akademisyenMi
          ? 'Uzman şerhi yalnızca akademisyen kimliğiyle yayınlanabilir; notunuz kaydedildi.'
          : 'Araştırma notunuz kaydedildi.'
      );
    }
  }

  // Yayınlanmış uzman şerhini kamuya kapatır (kişisel not korunur).
  async function serhYayindanKaldir(serh) {
    if (!kullanici || !serh) return;

    const hedefHaberId = serh.haber_id || detay?.id;
    let kayitId = serh.id;

    // Profil listesinden gelen kayıtta id yoksa haber üzerinden bul.
    if (!kayitId && hedefHaberId) {
      kayitId = kayitlarMap[hedefHaberId]?.id;
    }
    if (!kayitId && hedefHaberId) {
      const { data } = await supabase
        .from('kullanici_kayitlari')
        .select('id')
        .eq('user_id', kullanici.id)
        .eq('haber_id', hedefHaberId)
        .maybeSingle();
      kayitId = data?.id;
    }
    if (!kayitId) {
      uyari('Şerh kaydı bulunamadı.');
      return;
    }

    const { error } = await supabase
      .from('kullanici_kayitlari')
      .update({ herkese_acik: false })
      .eq('id', kayitId)
      .eq('user_id', kullanici.id);

    if (error) {
      uyari('Şerh kaldırılamadı: ' + error.message);
      return;
    }

    setAktifUzmanSerhleri((prev) => prev.filter((s) => s.id !== kayitId));
    setKayitlarMap((prev) => {
      const mevcut = prev[hedefHaberId];
      if (!mevcut) return prev;
      return { ...prev, [hedefHaberId]: { ...mevcut, herkese_acik: false } };
    });
    uyari('Uzman şerhi yayından kaldırıldı.');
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
            data: {
              ad_soyad: temizAd,
              dogum_tarihi: dogumTarihi || null,
              meslek: kayitMeslek || null,
              unvan: kayitUnvan || null,
              kurum: kayitKurum.trim() || null,
              uzmanlik_alanlari: kayitUzmanliklar,
            },
          },
        });
        if (error) throw error;

        if (data?.user) {
          const profilVeri = {
            id: data.user.id,
            ad_soyad: temizAd,
            dogum_tarihi: dogumTarihi || null,
            meslek: kayitMeslek || null,
            unvan: kayitUnvan || null,
            kurum: kayitKurum.trim() || null,
            uzmanlik_alanlari: kayitUzmanliklar,
          };
          await supabase.from('profiller').upsert(profilVeri);
          setKullaniciAdSoyad(temizAd);
          setKullaniciProfil(profilVeri);
        }

        uyari(`Hoş geldiniz, ${temizAd}. Akademik profiliniz oluşturuldu.`);
        setAuthModal(false);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password: sifre });
        if (error) throw error;
        uyari('Hoş geldiniz.');
        setAuthModal(false);
      }
      setAdSoyad('');
      setDogumTarihi('');
      setKayitMeslek('');
      setKayitUnvan('');
      setKayitKurum('');
      setKayitUzmanliklar([]);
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
    setProfilMerkeziAcik(false);
    setProfilModalId(null);
    uyari('Çıkış yapıldı.');
  }

  async function yetkiBasligi() {
    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      return token ? { Authorization: `Bearer ${token}` } : {};
    } catch {
      return {};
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
    const basliklar = await yetkiBasligi();
    if (!basliklar.Authorization) {
      uyari('Akışı elle yenilemek için giriş yapmalısınız.');
      return;
    }
    setGuncelleniyor(true);
    try {
      const res = await fetch('/api/cron/guncelle', { headers: basliklar });
      const data = await res.json();
      if (!res.ok || data.ok === false) {
        uyari(data.hata || data.error || 'Tarama tamamlanamadı, lütfen tekrar deneyin.');
      } else if (data.bekleme) {
        uyari(data.mesaj || 'Akış zaten güncel.');
      } else {
        localStorage.setItem('perspektif_son_tarama', String(Date.now()));
        await verileriGetir();

        if (data.eklenen > 0) {
          const bildirimNotu = data.bildirim
            ? ` Bildirim: ${data.bildirim.gonderilen}/${data.bildirim.abonelik} cihaz.`
            : '';
          uyari(`${data.eklenen} yeni önemli analiz eklendi.${bildirimNotu}`);
        } else {
          uyari(data.detay || 'Yeni kritik gelişme bulunamadı.');
        }
      }
    } catch { uyari('Bağlantı kontrol ediliyor...'); }
    setGuncelleniyor(false);
  }

  const liste = useMemo(() => {
    if (sekme === 'dosyam') return filtrelenmisDosyam;
    if (aramaMetni.trim().length > 0) {
      return arsivAramaSonuclari || [];
    }

    const filtreAktif = kategori !== 'Tümü' || tematikEksen !== 'Tümü' || sadeceKritik;
    const kaynakListe = filtreAktif && filtreliArsivHaberler !== null ? filtreliArsivHaberler : haberler;

    return kaynakListe.filter((h) => {
      if (sadeceTakipEdilenUzmanlar && !uzmanSerhliHaberIdler.has(h.id)) return false;
      if (kategori !== 'Tümü' && h.kategori !== kategori) return false;
      const tema = haberTemasiBul(h);
      if (tematikEksen !== 'Tümü' && tema.id !== tematikEksen) return false;
      if (sadeceKritik && (h.onem_puani || 0) < 8) return false;
      return true;
    });
  }, [sekme, filtrelenmisDosyam, aramaMetni, arsivAramaSonuclari, kategori, tematikEksen, sadeceKritik, haberler, filtreliArsivHaberler, sadeceTakipEdilenUzmanlar, uzmanSerhliHaberIdler]);

  const gunlukGorunum = useMemo(() => {
    const ogeler = [];
    let sonGun = null;
    liste.forEach((h) => {
      const gun = gunAnahtari(h.created_at);
      if (gun !== sonGun) {
        ogeler.push({ tip: 'gun', anahtar: `gun-${gun}`, gun });
        sonGun = gun;
      }
      ogeler.push({ tip: 'haber', anahtar: h.id, haber: h });
    });
    return ogeler;
  }, [liste]);

  const aktifFiltreSayisi = (kategori !== 'Tümü' ? 1 : 0) + (tematikEksen !== 'Tümü' ? 1 : 0) + (sadeceKritik ? 1 : 0);

  const toplamOy = ongoruOylari.katiliyorum + ongoruOylari.gerceklesmez;
  const katiliyorumYuzde = toplamOy > 0 ? Math.round((ongoruOylari.katiliyorum / toplamOy) * 100) : 50;
  const gerceklesmezYuzde = 100 - katiliyorumYuzde;

  const brifingCalisiyor = sesDurumu.aktif && sesDurumu.tur === 'brifing' && !sesDurumu.duraklatildi;
  const haberCalisiyor = sesDurumu.aktif && sesDurumu.tur === 'haber' && !sesDurumu.duraklatildi;

  const perspektifVar = Boolean(
    detay?.karsit_tezler &&
      (detay.karsit_tezler.bati_okumasi ||
        detay.karsit_tezler.bolgesel_okuma ||
        detay.karsit_tezler.kor_nokta)
  );

  const cekmeceSekmeleri = [
    { id: 'analiz', ad: '01. Analiz & Arka Plan' },
    ...(perspektifVar ? [{ id: 'perspektif', ad: '02. Çoklu Perspektif' }] : []),
    { id: 'etki', ad: `${perspektifVar ? '03' : '02'}. Somut Etki & Öngörü` },
    { id: 'notlar', ad: `${perspektifVar ? '04' : '03'}. Notlar & Şerhler (${aktifUzmanSerhleri.length + aktifYorumlar.length})` },
  ];

  return (
    <div
      className={`min-h-screen font-sans antialiased transition-colors duration-200 ${
        sesDurumu.aktif ? 'pb-32 lg:pb-24' : 'pb-16 lg:pb-8'
      } ${
        karanlik ? 'bg-[#0C0E12] text-slate-100' : 'bg-[#F5F4F0] text-slate-900'
      }`}
    >
      {mesaj && (
        <div
          className={`fixed right-6 z-50 bg-slate-950 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-2xl border border-slate-800 flex items-center gap-2 ${
            sesDurumu.aktif ? 'bottom-32 lg:bottom-20' : 'bottom-16 lg:bottom-6'
          }`}
        >
          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>{mesaj}</span>
        </div>
      )}

      <header
        className={`sticky top-0 z-30 backdrop-blur-md border-b transition-colors ${
          karanlik ? 'bg-[#12151C]/95 border-slate-800/90' : 'bg-[#FDFDFB]/95 border-slate-200/90'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2 sm:py-0 sm:h-14 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => { setSekme('gunluk'); setKategori('Tümü'); setTematikEksen('Tümü'); setSadeceKritik(false); setSadeceTakipEdilenUzmanlar(false); setAramaMetni(''); }}
              style={SERIF}
              className={`text-lg sm:text-2xl font-bold tracking-tight ${karanlik ? 'text-white' : 'text-slate-950'}`}
            >
              PERSPEKTİF
            </button>
            <span
              className={`hidden lg:inline-block text-[11px] font-medium border-l pl-3 ${
                karanlik ? 'text-slate-400 border-slate-800' : 'text-slate-400 border-slate-200'
              }`}
            >
              Stratejik İstihbarat & Analiz Bülteni
            </span>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 order-2 sm:order-3">
            <button
              type="button"
              onClick={temaDegistir}
              title={karanlik ? 'Aydınlık Moda Geç' : 'Karanlık Moda Geç'}
              className={`p-1.5 sm:p-2 rounded-xl transition ${
                karanlik
                  ? 'text-amber-300 bg-slate-800/90 hover:bg-slate-800'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {karanlik ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={simdiTara}
              disabled={guncelleniyor}
              title="Kaynakları Tara"
              className={`p-1.5 sm:p-2 rounded-xl transition active:scale-95 disabled:opacity-50 ${
                karanlik ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <RefreshCw className={`w-4 h-4 ${guncelleniyor ? 'animate-spin text-blue-500' : ''}`} />
            </button>
            <button
              type="button"
              onClick={bildirimTiklandi}
              disabled={bildirimIslemde}
              title={bildirimAktif ? 'Bildirimler Açık' : 'Bildirimleri Aç'}
              className={`p-1.5 sm:p-2 rounded-xl transition disabled:opacity-50 ${
                bildirimAktif
                  ? karanlik
                    ? 'text-blue-400 bg-blue-500/15 hover:bg-blue-500/25'
                    : 'text-blue-700 bg-blue-50/80 hover:bg-blue-100'
                  : karanlik
                  ? 'text-slate-300 hover:bg-slate-800'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {bildirimAktif ? <BellRing className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
            </button>
            {kullanici ? (
              <div className="relative flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setHesapMenuAcik((acik) => !acik)}
                  aria-haspopup="menu"
                  aria-expanded={hesapMenuAcik}
                  title="Hesabım"
                  className={`flex items-center gap-1.5 px-2 py-1.5 text-[11px] font-bold rounded-xl transition border ${
                    karanlik
                      ? 'text-amber-300 bg-amber-400/10 border-amber-400/30 hover:bg-amber-400/20'
                      : 'text-slate-900 bg-amber-50 border-amber-300/70 hover:bg-amber-100'
                  }`}
                >
                  {kullaniciProfil?.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={kullaniciProfil.avatar_url}
                      alt=""
                      className="w-5 h-5 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <User className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="max-w-[75px] sm:max-w-[130px] truncate">
                    {kullaniciProfil?.unvan && kullaniciProfil.unvan !== 'Belirtmek İstemiyorum'
                      ? `${kullaniciProfil.unvan} `
                      : ''}
                    {kullaniciProfil?.ad_soyad || kullaniciAdSoyad || kullanici.email.split('@').at(0)}
                  </span>
                  <ChevronDown
                    className={`w-3 h-3 shrink-0 transition-transform ${hesapMenuAcik ? 'rotate-180' : ''}`}
                  />
                </button>

                {hesapMenuAcik && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setHesapMenuAcik(false)}
                      aria-hidden="true"
                    />
                    <div
                      role="menu"
                      className={`absolute right-0 top-full mt-2 z-50 w-64 rounded-2xl border shadow-2xl overflow-hidden ${
                        karanlik
                          ? 'bg-[#161A22] border-slate-800 text-slate-100'
                          : 'bg-white border-slate-200 text-slate-900'
                      }`}
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setHesapMenuAcik(false);
                          setProfilModalId(kullanici.id);
                        }}
                        className={`w-full flex items-center gap-3 px-3.5 py-3 text-left border-b transition ${
                          karanlik ? 'border-slate-800 hover:bg-slate-800/60' : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {kullaniciProfil?.avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={kullaniciProfil.avatar_url}
                            alt=""
                            className="w-9 h-9 rounded-full object-cover shrink-0"
                          />
                        ) : (
                          <span
                            className={`w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-xs font-black ${
                              karanlik ? 'bg-slate-800 text-slate-300' : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            <User className="w-4 h-4" />
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="block text-xs font-bold truncate">
                            {kullaniciProfil?.ad_soyad || kullaniciAdSoyad || 'Okuyucu'}
                          </span>
                          <span
                            className={`block text-[10.5px] truncate ${
                              karanlik ? 'text-slate-400' : 'text-slate-500'
                            }`}
                          >
                            {profilKullaniciAdi(kullaniciProfil, kullaniciAdSoyad)}
                          </span>
                        </span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setHesapMenuAcik(false);
                          setProfilModalId(kullanici.id);
                        }}
                        className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-semibold text-left transition ${
                          karanlik ? 'hover:bg-slate-800/60' : 'hover:bg-slate-50'
                        }`}
                      >
                        <User className="w-3.5 h-3.5 shrink-0" />
                        Profilime Git
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setHesapMenuAcik(false);
                          setProfilMerkeziAcik(true);
                        }}
                        className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-semibold text-left transition ${
                          karanlik ? 'hover:bg-slate-800/60' : 'hover:bg-slate-50'
                        }`}
                      >
                        <Bookmark className="w-3.5 h-3.5 shrink-0" />
                        Profil &amp; Dosya Yönetimi
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setHesapMenuAcik(false);
                          cikisYap();
                        }}
                        className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-semibold text-left transition border-t ${
                          karanlik
                            ? 'border-slate-800 text-rose-300 hover:bg-rose-500/10'
                            : 'border-slate-200 text-rose-700 hover:bg-rose-50'
                        }`}
                      >
                        <LogOut className="w-3.5 h-3.5 shrink-0" />
                        Çıkış Yap
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModal(true)}
                className={`flex items-center gap-1 px-2.5 sm:px-3 py-1.5 text-xs font-bold rounded-xl transition ${
                  karanlik ? 'bg-amber-400 text-slate-950 hover:bg-amber-300' : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Giriş</span>
              </button>
            )}
          </div>

          <div className="w-full sm:w-auto sm:flex-1 sm:max-w-md order-3 sm:order-2">
            <div
              onClick={() => aramaInputRef.current?.focus()}
              className={`flex items-center gap-2 focus-within:ring-2 border rounded-xl px-3 py-1.5 transition cursor-text ${
                karanlik
                  ? 'bg-[#181C25] focus-within:bg-[#1E232E] focus-within:ring-amber-400/20 border-slate-800'
                  : 'bg-slate-100/90 focus-within:bg-white focus-within:ring-slate-900/10 border-slate-200/80'
              }`}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  aramaInputRef.current?.focus();
                }}
                aria-label="Arama Yap"
                className="text-slate-400 hover:text-slate-600 shrink-0 p-0.5"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
              <input
                ref={aramaInputRef}
                type="search"
                enterKeyHint="search"
                value={aramaMetni}
                onChange={(e) => {
                  if (sekme !== 'gunluk') setSekme('gunluk');
                  setAramaMetni(e.target.value);
                }}
                placeholder="Arşivde ülke, aktör, kriz veya kavram ara..."
                className={`w-full min-w-0 bg-transparent text-xs placeholder:text-slate-400 focus:outline-none ${
                  karanlik ? 'text-slate-100' : 'text-slate-900'
                }`}
              />
              {aramaMetni && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setAramaMetni('');
                    aramaInputRef.current?.focus();
                  }}
                  className="text-slate-400 hover:text-slate-600 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {bildirimOnayModal && (
        <div onClick={() => !bildirimIslemde && setBildirimOnayModal(false)} className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-xs rounded-2xl p-5 shadow-2xl border ${
              karanlik ? 'bg-[#161A22] border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2 mb-2.5">
              <BellRing className={`w-4 h-4 ${karanlik ? 'text-blue-400' : 'text-blue-700'}`} />
              <h3 style={SERIF} className="text-base font-bold">Bildirim Tercihi</h3>
            </div>
            <p className={`text-xs leading-relaxed mb-4 ${karanlik ? 'text-slate-300' : 'text-slate-600'}`}>
              Bu cihazda kritik gelişme ve sabah 09:00 brifing bildirimleri şu an açık. Kapatmak istediğinize emin misiniz?
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setBildirimOnayModal(false)}
                disabled={bildirimIslemde}
                className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition ${
                  karanlik ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
                }`}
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

      <div className="max-w-7xl mx-auto px-3 sm:px-4 pt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="hidden lg:block lg:col-span-2 sticky top-20 space-y-6">
          <nav className="space-y-1">
            <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              BÜLTEN
            </div>
            {[
              { id: 'gunluk', ad: 'Günlük Akış', ikon: LayoutList },
              { id: 'tunel', ad: 'Aktör & Tünel', ikon: GitCommit, onClick: () => krizZamanTuneliAc('', null) },
              { id: 'haftalik', ad: 'Pazar Dosyası', ikon: Calendar },
              { id: 'kisiler', ad: 'Kişiler & Uzmanlar', ikon: Users },
              {
                id: 'dosyam',
                ad: 'Profil & Dosyam',
                ikon: User,
                sayi: arsivHaberler.length,
                onClick: () => (kullanici ? setProfilMerkeziAcik(true) : setAuthModal(true)),
              },
            ].map((item) => {
              const Ikon = item.ikon;
              const aktif = sekme === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => (item.onClick ? item.onClick() : setSekme(item.id))}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition ${
                    aktif
                      ? karanlik
                        ? 'bg-amber-400 text-slate-950 shadow-xs'
                        : 'bg-slate-900 text-white shadow-xs'
                      : karanlik
                      ? 'text-slate-400 hover:bg-[#161A22] hover:text-white'
                      : 'text-slate-600 hover:bg-white hover:text-slate-950'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Ikon className={`w-3.5 h-3.5 ${aktif ? (karanlik ? 'text-slate-950' : 'text-amber-300') : 'text-slate-400'}`} />
                    <span>{item.ad}</span>
                  </span>
                  {item.sayi > 0 && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-md ${
                        aktif
                          ? karanlik ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-amber-300'
                          : karanlik ? 'bg-slate-800 text-slate-300' : 'bg-slate-200/70 text-slate-600'
                      }`}
                    >
                      {item.sayi}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="space-y-1">
            <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              MASALAR (COĞRAFYA)
            </div>
            {kategoriler.map((kat) => {
              const aktif = sekme === 'gunluk' && kategori === kat;
              const stil = KATEGORI_STIL[kat];
              return (
                <button
                  key={kat}
                  onClick={() => { setSekme('gunluk'); setKategori(kat); setAramaMetni(''); }}
                  className={`w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs transition ${
                    aktif
                      ? karanlik ? 'bg-[#161A22] font-bold text-white' : 'bg-white font-bold text-slate-950 shadow-2xs'
                      : karanlik ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${stil ? stil.dot : 'bg-slate-400'}`} />
                  <span className="truncate">{kat}</span>
                </button>
              );
            })}
          </div>

          <div className={`space-y-1 pt-2 border-t ${karanlik ? 'border-slate-800/90' : 'border-slate-200/80'}`}>
            <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              KONU EKSENİ
            </div>
            {TEMATIK_EKSENLER.map((eksen) => {
              const aktif = sekme === 'gunluk' && tematikEksen === eksen.id;
              return (
                <button
                  key={eksen.id}
                  onClick={() => { setSekme('gunluk'); setTematikEksen(eksen.id); setAramaMetni(''); }}
                  className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs transition ${
                    aktif
                      ? karanlik ? 'bg-amber-400/15 text-amber-300 font-bold' : 'bg-amber-50 text-amber-950 font-bold'
                      : karanlik ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  <span className="truncate">{eksen.ad}</span>
                  {aktif && <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />}
                </button>
              );
            })}
          </div>

          {kullanici && dosyamKlasorleri.length > 0 && (
            <div className={`space-y-1 pt-2 border-t ${karanlik ? 'border-slate-800/90' : 'border-slate-200/80'}`}>
              <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                KLASÖRLERİM
              </div>
              {dosyamKlasorleri.map((k) => (
                <button
                  key={k}
                  onClick={() => { setSekme('dosyam'); setDosyamKlasorFiltre(k); setDosyaSentezRaporu(null); }}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs transition ${
                    sekme === 'dosyam' && dosyamKlasorFiltre === k
                      ? karanlik ? 'bg-blue-500/20 text-blue-300 font-bold' : 'bg-blue-50 text-blue-900 font-bold'
                      : karanlik ? 'text-slate-400 hover:bg-[#161A22]' : 'text-slate-600 hover:bg-white'
                  }`}
                >
                  <Folder className={`w-3.5 h-3.5 shrink-0 ${karanlik ? 'text-blue-400' : 'text-blue-700'}`} />
                  <span className="truncate">{k}</span>
                </button>
              ))}
            </div>
          )}
        </aside>

        <main className="lg:col-span-6 space-y-4">
          {sekme === 'gunluk' && !aramaMetni && (
            <div
              className={`rounded-2xl border overflow-hidden transition-colors ${
                karanlik ? 'bg-[#141820] border-slate-800' : 'bg-white border-slate-200/90'
              }`}
            >
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0 text-[11.5px] truncate">
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      KATEGORI_STIL[kategori]?.dot || (karanlik ? 'bg-amber-400' : 'bg-slate-800')
                    }`}
                  />
                  <span className={`font-bold truncate ${karanlik ? 'text-slate-100' : 'text-slate-900'}`}>
                    {kategori}
                  </span>
                  <span className="text-slate-500">•</span>
                  <span className={`truncate ${karanlik ? 'text-slate-400' : 'text-slate-600'}`}>
                    {TEMATIK_EKSENLER.find((x) => x.id === tematikEksen)?.ad}
                  </span>
                  {sadeceKritik && (
                    <>
                      <span className="text-slate-500">•</span>
                      <span className={`font-bold shrink-0 ${karanlik ? 'text-amber-300' : 'text-amber-800'}`}>
                        Kritik (8+)
                      </span>
                    </>
                  )}
                  {aktifFiltreSayisi > 0 && (
                    <span className="text-[10.5px] text-slate-400 shrink-0">
                      ({filtreYukleniyor ? '...' : liste.length})
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {kullanici && (
                    <button
                      type="button"
                      onClick={() => setSadeceTakipEdilenUzmanlar((prev) => !prev)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold border transition ${
                        sadeceTakipEdilenUzmanlar
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : karanlik
                          ? 'bg-[#1A1F2A] text-amber-300 border-amber-500/30 hover:bg-amber-500/10'
                          : 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                      }`}
                    >
                      <Users className="w-3 h-3" />
                      <span className="hidden sm:inline">Uzman Akışı</span>
                    </button>
                  )}

                  {aktifFiltreSayisi > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setKategori('Tümü');
                        setTematikEksen('Tümü');
                        setSadeceKritik(false);
                      }}
                      className={`text-[11px] font-semibold transition ${
                        karanlik ? 'text-slate-400 hover:text-amber-300' : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      Sıfırla
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setFiltrePanelAcik((prev) => !prev)}
                    aria-expanded={filtrePanelAcik}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold border transition ${
                      filtrePanelAcik || aktifFiltreSayisi > 0
                        ? karanlik
                          ? 'bg-amber-400/15 text-amber-300 border-amber-400/35'
                          : 'bg-slate-900 text-white border-slate-900'
                        : karanlik
                        ? 'bg-[#1A1F2A] text-slate-300 border-slate-700/80 hover:border-slate-600'
                        : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    <Filter className="w-3 h-3" />
                    <span>Filtrele</span>
                    {aktifFiltreSayisi > 0 && (
                      <span
                        className={`text-[9.5px] px-1.5 py-0.2 rounded-full font-extrabold ${
                          karanlik ? 'bg-amber-400 text-slate-950' : 'bg-amber-300 text-slate-950'
                        }`}
                      >
                        {aktifFiltreSayisi}
                      </span>
                    )}
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-300 ${filtrePanelAcik ? 'rotate-180' : ''}`} />
                  </button>
                </div>
              </div>

              <div
                style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
                className={`grid transition-[grid-template-rows,opacity] duration-300 ${
                  filtrePanelAcik ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                }`}
              >
                <div className="overflow-hidden">
                  <div
                    className={`px-3.5 pb-3.5 pt-2.5 border-t space-y-3 ${
                      karanlik ? 'border-slate-800/90' : 'border-slate-100'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">
                        MASA (COĞRAFYA)
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {kategoriler.map((kat) => (
                          <button
                            key={kat}
                            type="button"
                            onClick={() => setKategori(kat)}
                            className={`text-[11px] px-2.5 py-1 rounded-lg font-semibold transition ${
                              kategori === kat
                                ? karanlik ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 text-white'
                                : karanlik ? 'bg-slate-800/90 text-slate-300 hover:bg-slate-800' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {kat}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">
                        KONU EKSENİ & ÖNCELİK
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {TEMATIK_EKSENLER.map((eksen) => (
                          <button
                            key={eksen.id}
                            type="button"
                            onClick={() => setTematikEksen(eksen.id)}
                            className={`text-[11px] px-2.5 py-1 rounded-lg font-semibold transition ${
                              tematikEksen === eksen.id
                                ? karanlik ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 text-white'
                                : karanlik ? 'bg-slate-800/90 text-slate-300 hover:bg-slate-800' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {eksen.ad}
                          </button>
                        ))}

                        <button
                          type="button"
                          onClick={() => setSadeceKritik(!sadeceKritik)}
                          className={`text-[11px] px-2.5 py-1 rounded-lg font-bold border transition ${
                            sadeceKritik
                              ? karanlik
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                : 'bg-amber-50 text-amber-900 border-amber-300'
                              : karanlik
                              ? 'border-slate-700 text-slate-400 hover:text-slate-200'
                              : 'border-slate-200 text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          {sadeceKritik ? '✓ Sadece Kritik (8+)' : 'Kritik (8+)'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {sekme === 'dosyam' && arsivHaberler.length > 0 && (
            <div className="space-y-3">
              <div
                className={`border rounded-2xl p-4 space-y-3 ${
                  karanlik ? 'bg-[#141820] border-slate-800' : 'bg-white border-slate-200/90'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className={`text-[10px] font-bold uppercase tracking-widest ${karanlik ? 'text-blue-400' : 'text-blue-700'}`}>
                      ARAŞTIRMA ARŞİVİ • {dosyamIstatistik?.toplam} KAYIT ({dosyamIstatistik?.notluSayisi} NOTLU)
                    </span>
                    <h2 style={SERIF} className={`text-lg font-bold ${karanlik ? 'text-white' : 'text-slate-950'}`}>
                      {dosyamKlasorFiltre === 'Tümü' ? 'Tüm Kayıtlı Analizler' : dosyamKlasorFiltre}
                    </h2>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => dosyaSenteziUret()}
                      disabled={sentezYukleniyor || filtrelenmisDosyam.length === 0}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl transition disabled:opacity-50 ${
                        karanlik ? 'bg-amber-400 text-slate-950 hover:bg-amber-300' : 'bg-slate-900 text-white hover:bg-slate-800'
                      }`}
                    >
                      <Sparkles className={`w-3.5 h-3.5 ${sentezYukleniyor ? 'animate-spin' : ''} ${karanlik ? 'text-slate-950' : 'text-amber-300'}`} />
                      <span>{sentezYukleniyor ? 'Sentezleniyor...' : 'AI Dosya Sentezi'}</span>
                    </button>
                    <button
                      onClick={dosyamiPanoyaKopyala}
                      title="Panoya Kopyala"
                      className={`p-2 rounded-xl transition ${
                        karanlik ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                      }`}
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={dosyamiMarkdownIndir}
                      title="Kaynakçalı Rapor İndir (.md)"
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-xl transition ${
                        karanlik ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                      }`}
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Rapor</span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <Folder className="w-3.5 h-3.5 text-slate-400 shrink-0 mr-0.5" />
                  {['Tümü', ...dosyamKlasorleri].map((k) => (
                    <button
                      key={k}
                      onClick={() => { setDosyamKlasorFiltre(k); setDosyaSentezRaporu(null); }}
                      className={`text-[11px] px-2.5 py-1 rounded-lg font-semibold whitespace-nowrap transition ${
                        dosyamKlasorFiltre === k
                          ? 'bg-blue-700 text-white'
                          : karanlik ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {k}
                    </button>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <div
                    className={`flex-1 flex items-center gap-1.5 border rounded-xl px-2.5 py-1.5 ${
                      karanlik ? 'bg-[#0F1218] border-slate-800' : 'bg-slate-50 border-slate-200/80'
                    }`}
                  >
                    <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <input
                      type="text"
                      value={dosyamArama}
                      onChange={(e) => setDosyamArama(e.target.value)}
                      placeholder="Kayıtlarda veya kişisel notlarda ara..."
                      className={`flex-1 bg-transparent text-xs placeholder:text-slate-400 focus:outline-none ${
                        karanlik ? 'text-slate-100' : 'text-slate-800'
                      }`}
                    />
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {[
                      { id: 'tumu', ad: 'Tümü' },
                      { id: 'notlu', ad: 'Notlular' },
                      { id: 'kritik', ad: 'Kritik (8+)' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setDosyamDurumFiltre(f.id)}
                        className={`text-[10.5px] px-2.5 py-1 rounded-lg font-semibold transition ${
                          dosyamDurumFiltre === f.id
                            ? karanlik ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-white'
                            : karanlik ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {f.ad}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {dosyaSentezRaporu && (
                <div
                  className={`border rounded-2xl p-5 space-y-3 shadow-xs ${
                    karanlik ? 'bg-[#191815] border-amber-500/40' : 'bg-[#FFFDF8] border-amber-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5 ${
                        karanlik ? 'text-amber-400' : 'text-amber-800'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>YAPAY ZEKA DOSYA SENTEZİ</span>
                    </span>
                    <button onClick={() => setDosyaSentezRaporu(null)} className="text-xs text-slate-400 hover:text-slate-600">✕</button>
                  </div>
                  <h3 style={SERIF} className={`text-lg font-bold ${karanlik ? 'text-white' : 'text-slate-950'}`}>
                    {dosyaSentezRaporu.rapor_basligi}
                  </h3>
                  <p className={`text-xs leading-relaxed ${karanlik ? 'text-slate-300' : 'text-slate-700'}`}>
                    {dosyaSentezRaporu.ana_tez}
                  </p>
                  <div className="space-y-2">
                    {(dosyaSentezRaporu.tematik_baglantilar || []).map((t, i) => (
                      <div
                        key={i}
                        className={`p-3 rounded-xl border ${
                          karanlik ? 'bg-[#12151C] border-slate-800' : 'bg-white border-amber-200/60'
                        }`}
                      >
                        <h4 style={SERIF} className={`text-sm font-bold mb-1 ${karanlik ? 'text-white' : 'text-slate-900'}`}>{t.alt_baslik}</h4>
                        <p className={`text-xs leading-relaxed ${karanlik ? 'text-slate-300' : 'text-slate-700'}`}>{t.analiz}</p>
                      </div>
                    ))}
                  </div>
                  {dosyaSentezRaporu.sonuc_ve_ongoru && (
                    <div
                      className={`p-3.5 rounded-xl border ${
                        karanlik ? 'bg-amber-500/10 border-amber-500/30' : 'bg-amber-50 border-amber-200'
                      }`}
                    >
                      <span className={`text-[10px] font-bold uppercase tracking-widest block mb-1 ${
                        karanlik ? 'text-amber-300' : 'text-amber-900'
                      }`}>
                        STRATEJİK ÖNGÖRÜ VE GÖSTERGELER
                      </span>
                      <p className={`text-xs leading-relaxed ${karanlik ? 'text-slate-200' : 'text-slate-800'}`}>
                        {dosyaSentezRaporu.sonuc_ve_ongoru}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {yukleniyor || filtreYukleniyor ? (
            <div className="space-y-3.5">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className={`rounded-2xl p-5 h-40 animate-pulse border ${
                    karanlik ? 'bg-[#141820] border-slate-800' : 'bg-white border-slate-200/60'
                  }`}
                />
              ))}
            </div>
          ) : sekme === 'kisiler' ? (
            <KisilerPaneli
              supabase={supabase}
              kullanici={kullanici}
              koyuTema={karanlik}
              takipEdilenIdler={takipEdilenIdler}
              takipSayilari={takipSayilari}
              uzmanTakipDegistir={uzmanTakipDegistir}
              kisiSec={(id) => setProfilModalId(id)}
              kendiProfil={() => setProfilMerkeziAcik(true)}
            />
          ) : sekme === 'gunluk' || sekme === 'dosyam' ? (
            <div className="space-y-3.5">
              {araniyor ? (
                <div
                  className={`rounded-2xl p-8 text-center text-xs border ${
                    karanlik ? 'bg-[#141820] border-slate-800 text-slate-400' : 'bg-white border-slate-200/60 text-slate-500'
                  }`}
                >
                  Arşiv taranıyor...
                </div>
              ) : liste.length === 0 ? (
                <div
                  className={`rounded-2xl p-8 text-center text-xs border ${
                    karanlik ? 'bg-[#141820] border-slate-800 text-slate-400' : 'bg-white border-slate-200/60 text-slate-500'
                  }`}
                >
                  {aramaMetni.trim()
                    ? `"${aramaMetni}" için eşleşen analiz bulunamadı.`
                    : sekme === 'dosyam'
                    ? 'Dosyanızda henüz kayıtlı analiz bulunmuyor.'
                    : 'Bu kategoride henüz haber bulunmuyor.'}
                </div>
              ) : (
                <>
                  {gunlukGorunum.map((oge) => {
                    if (oge.tip === 'gun') {
                      return (
                        <div key={oge.anahtar} className="flex items-center gap-3 pt-2 pb-0.5">
                          <span
                            style={SERIF}
                            className={`text-[15px] sm:text-base font-bold tracking-tight ${karanlik ? 'text-amber-300' : 'text-slate-900'}`}
                          >
                            {gunBasligi(oge.gun)}
                          </span>
                          <div className={`h-px flex-1 ${karanlik ? 'bg-slate-800' : 'bg-slate-200'}`} />
                        </div>
                      );
                    }
                    const h = oge.haber;
                    const okundu = sekme === 'gunluk' && okunanlar.includes(h.id);
                    const kritik = (h.onem_puani || 0) >= 8;
                    const secili = detay?.id === h.id;
                    const kayitliMi = kayitlarMap[h.id]?.kayitli;
                    const kayitKlasoru = kayitlarMap[h.id]?.klasor || 'Genel';
                    const notVarMi = Boolean(kayitlarMap[h.id]?.kisisel_not?.trim());
                    const onerilenMi = sekme === 'gunluk' && !aramaMetni && ilginiziCekebilirMi(h);
                    const ongoruDurum = h.ongoruler?.durum;
                    const begenildi = kullaniciBegenileri.has(h.id);
                    const bSayi = begeniSayilari[h.id] || 0;
                    const ySayi = yorumSayilari[h.id] || 0;
                    const stil = KATEGORI_STIL[h.kategori] || { dot: 'bg-slate-600', badge: 'bg-slate-100 text-slate-800' };
                    const kaynak = kaynakAdiBul(h.kaynak_url);
                    const tema = haberTemasiBul(h);

                    return (
                      <article
                        key={h.id}
                        onClick={() => haberiAc(h, 'analiz')}
                        className={`group rounded-2xl p-4 sm:p-5 transition-all cursor-pointer border ${
                          secili
                            ? karanlik
                              ? 'bg-[#181D27] border-amber-400 ring-2 ring-amber-400/15 shadow-md'
                              : 'bg-white border-slate-900 ring-2 ring-slate-900/10 shadow-md'
                            : okundu
                            ? karanlik
                              ? 'bg-[#141820]/60 border-slate-800/70 opacity-70 hover:opacity-100'
                              : 'bg-white/75 border-slate-200/70 opacity-70 hover:opacity-100'
                            : karanlik
                            ? 'bg-[#141820] border-slate-800/90 hover:border-slate-700 shadow-2xs'
                            : 'bg-white border-slate-200/90 hover:border-slate-300 shadow-2xs hover:shadow-sm'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                                karanlik ? 'bg-slate-800/90 text-slate-200 border-slate-700' : stil.badge
                              }`}
                            >
                              {h.kategori}
                            </span>
                            {h.kategori !== 'Ekonomi' && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSekme('gunluk');
                                  setTematikEksen(tema.id);
                                }}
                                title="Bu konu eksenindeki tüm haberleri filtrele"
                                className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border transition ${
                                  karanlik
                                    ? 'bg-[#0F1218] text-slate-300 border-slate-700/80 hover:border-amber-400/50'
                                    : 'bg-slate-50 text-slate-600 border-slate-200/80 hover:border-slate-400'
                                }`}
                              >
                                {tema.ad}
                              </button>
                            )}
                            {kritik && (
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                                  karanlik ? 'text-amber-300 bg-amber-500/15 border-amber-500/30' : 'text-amber-800 bg-amber-50 border-amber-200/80'
                                }`}
                              >
                                Kritik
                              </span>
                            )}
                            {uzmanSerhliHaberIdler.has(h.id) && (
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                                  karanlik
                                    ? 'text-amber-300 bg-amber-500/15 border-amber-500/30'
                                    : 'text-amber-900 bg-amber-100 border-amber-300'
                                }`}
                              >
                                🎓 Uzman Şerhi Var
                              </span>
                            )}
                            {ongoruDurum === 'tuttu' && (
                              <span
                                className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                                  karanlik ? 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30' : 'text-emerald-800 bg-emerald-50 border-emerald-200'
                                }`}
                              >
                                <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                                <span>Öngörü Tuttu</span>
                              </span>
                            )}
                            {ongoruDurum === 'degisti' && (
                              <span
                                className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md border ${
                                  karanlik ? 'text-slate-300 bg-slate-800 border-slate-700' : 'text-slate-600 bg-slate-100 border-slate-200'
                                }`}
                              >
                                <AlertCircle className="w-3 h-3" />
                                <span>Senaryo Değişti</span>
                              </span>
                            )}
                            {sekme === 'dosyam' && (
                              <span
                                className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                                  karanlik ? 'text-blue-300 bg-blue-500/20' : 'text-blue-800 bg-blue-50'
                                }`}
                              >
                                <Folder className="w-2.5 h-2.5" />
                                <span>{kayitKlasoru}</span>
                              </span>
                            )}
                            {onerilenMi && (
                              <span
                                className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                                  karanlik ? 'text-indigo-300 bg-indigo-500/20' : 'text-indigo-800 bg-indigo-50'
                                }`}
                              >
                                İlginizi çekebilir
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400 shrink-0">
                            {kaynak && `${kaynak} • `}
                            {new Date(h.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}{' '}
                            {new Date(h.created_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>

                        <h2
                          style={SERIF}
                          className={`text-[18.5px] sm:text-[20px] font-bold leading-snug tracking-tight mb-2 transition ${
                            karanlik ? 'text-white group-hover:text-amber-200' : 'text-slate-950 group-hover:text-blue-950'
                          }`}
                        >
                          {h.baslik}
                        </h2>
                        <p className={`text-[13.5px] leading-relaxed mb-3.5 ${karanlik ? 'text-slate-300' : 'text-slate-600'}`}>
                          {h.net_bilgi}
                        </p>

                        {h.karsit_tezler?.kor_nokta && (
                          <div
                            className={`mb-3.5 px-3 py-2 rounded-xl border flex items-start gap-2 ${
                              karanlik ? 'bg-[#0F1218] border-slate-800' : 'bg-[#F8F7F4] border-slate-200/70'
                            }`}
                          >
                            <EyeOff className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${karanlik ? 'text-amber-400' : 'text-amber-700'}`} />
                            <p className={`text-[11.5px] leading-snug line-clamp-2 ${karanlik ? 'text-slate-300' : 'text-slate-700'}`}>
                              <span className={`font-bold mr-1 ${karanlik ? 'text-amber-300' : 'text-slate-900'}`}>Kör Nokta:</span>
                              {h.karsit_tezler.kor_nokta}
                            </p>
                          </div>
                        )}

                        {notVarMi && (
                          <div
                            className={`mb-3.5 px-3 py-1.5 border-l-2 text-xs italic ${
                              karanlik ? 'border-blue-400 bg-blue-500/10 text-slate-300' : 'border-blue-700 bg-blue-50/40 text-slate-700'
                            }`}
                          >
                            Not: {kayitlarMap[h.id].kisisel_not}
                          </div>
                        )}

                        <div
                          className={`flex items-center justify-between pt-3 border-t text-xs ${
                            karanlik ? 'border-slate-800/80' : 'border-slate-100'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`font-bold inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform ${
                                karanlik ? 'text-slate-100' : 'text-slate-900'
                              }`}
                            >
                              <span>Dosyayı Aç</span>
                              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                            </span>
                            {h.karsit_tezler?.bati_okumasi && (
                              <button
                                onClick={(e) => { e.stopPropagation(); haberiAc(h, 'perspektif'); }}
                                className={`text-[11px] font-semibold px-2 py-0.5 rounded transition ${
                                  karanlik ? 'text-slate-300 bg-slate-800 hover:bg-slate-700' : 'text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-slate-200'
                                }`}
                              >
                                Karşıt Tezler
                              </button>
                            )}
                            {h.somut_etki?.turkiye_etkisi && (
                              <button
                                onClick={(e) => { e.stopPropagation(); haberiAc(h, 'etki'); }}
                                className={`hidden sm:inline-block text-[11px] font-semibold px-2 py-0.5 rounded transition ${
                                  karanlik ? 'text-slate-300 bg-slate-800 hover:bg-slate-700' : 'text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-slate-200'
                                }`}
                              >
                                Etki & Öngörü
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-3 text-slate-400">
                            <button
                              onClick={(e) => begeniDegistir(e, h.id)}
                              className={`inline-flex items-center gap-1 transition ${
                                begenildi ? 'text-rose-500 font-bold' : karanlik ? 'hover:text-slate-200' : 'hover:text-slate-700'
                              }`}
                            >
                              <Heart className={`w-3.5 h-3.5 ${begenildi ? 'fill-rose-500' : ''}`} />
                              {bSayi > 0 && <span className="text-[11px]">{bSayi}</span>}
                            </button>
                            <span className="inline-flex items-center gap-1">
                              <MessageSquare className="w-3.5 h-3.5" />
                              {ySayi > 0 && <span className="text-[11px]">{ySayi}</span>}
                            </span>
                            <button
                              onClick={(e) => arsivDurumuDegistir(e, h)}
                              className={`transition ${
                                kayitliMi ? (karanlik ? 'text-blue-400' : 'text-blue-700') : karanlik ? 'hover:text-slate-200' : 'hover:text-slate-700'
                              }`}
                            >
                              <Bookmark className={`w-3.5 h-3.5 ${kayitliMi ? (karanlik ? 'fill-blue-400' : 'fill-blue-700') : ''}`} />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}

                  {sekme === 'gunluk' && !aramaMetni && kategori === 'Tümü' && tematikEksen === 'Tümü' && !sadeceKritik && dahaFazlaVar && (
                    <div className="pt-2 pb-4 flex justify-center">
                      <button
                        onClick={eskiHaberleriGetir}
                        disabled={dahaFazlaYukleniyor}
                        className={`w-full sm:w-auto px-6 py-2.5 text-xs font-bold border rounded-xl transition disabled:opacity-50 ${
                          karanlik
                            ? 'bg-[#141820] hover:bg-[#181D27] text-slate-200 border-slate-800'
                            : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300/90 shadow-2xs'
                        }`}
                      >
                        {dahaFazlaYukleniyor ? 'Arşiv Yükleniyor...' : 'Daha Eski Haberleri Gör'}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : sekme === 'tunel' ? (
            <div className="space-y-4">
              <div
                className={`border rounded-2xl p-5 sm:p-6 space-y-4 ${
                  karanlik ? 'bg-[#141820] border-slate-800' : 'bg-white border-slate-200/90'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span
                      className={`inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest ${
                        karanlik ? 'text-amber-400' : 'text-blue-700'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>AKTÖR İSTİHBARAT KARTI & İLİŞKİ AĞI</span>
                    </span>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <h2 style={SERIF} className={`text-xl sm:text-2xl font-bold ${karanlik ? 'text-white' : 'text-slate-950'}`}>
                        {tunelKonu}
                      </h2>
                      {tunelIkinciAktor && (
                        <>
                          <ArrowLeftRight className="w-4 h-4 text-amber-400" />
                          <h2 style={SERIF} className={`text-xl sm:text-2xl font-bold ${karanlik ? 'text-amber-300' : 'text-blue-800'}`}>
                            {tunelIkinciAktor}
                          </h2>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {tunelIkinciAktor ? (
                      <button
                        type="button"
                        onClick={() => krizZamanTuneliAc(tunelKonu, null, '')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                          karanlik ? 'bg-rose-500/15 text-rose-300 border-rose-500/30' : 'bg-rose-50 text-rose-800 border-rose-200'
                        }`}
                      >
                        <X className="w-3 h-3" />
                        <span>Kıyaslamayı Kapat</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setKiyasSeciciAcik(!kiyasSeciciAcik)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                          kiyasSeciciAcik
                            ? karanlik ? 'bg-amber-400 text-slate-950 border-amber-400' : 'bg-slate-900 text-white border-slate-900'
                            : karanlik ? 'bg-[#181C25] text-slate-200 border-slate-700 hover:border-amber-400/50' : 'bg-slate-100 text-slate-800 border-slate-200'
                        }`}
                      >
                        <ArrowLeftRight className="w-3 h-3" />
                        <span>İkinci Aktörle Kıyasla</span>
                      </button>
                    )}
                  </div>
                </div>

                {kiyasSeciciAcik && !tunelIkinciAktor && (
                  <div
                    className={`p-3 rounded-xl border space-y-2 ${
                      karanlik ? 'bg-[#0F1218] border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 block">
                      {tunelKonu} İLE KIYASLANACAK İKİNCİ AKTÖRÜ SEÇİN:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {(gununNabzi?.topAktorler || [])
                        .filter((a) => a.toLocaleLowerCase('tr-TR') !== tunelKonu.toLocaleLowerCase('tr-TR'))
                        .map((aktor) => (
                          <button
                            key={aktor}
                            type="button"
                            onClick={() => krizZamanTuneliAc(tunelKonu, null, aktor)}
                            className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg transition ${
                              karanlik ? 'bg-slate-800 text-amber-300 hover:bg-slate-700' : 'bg-white border border-slate-200 text-slate-800 hover:bg-blue-50'
                            }`}
                          >
                            + {aktor}
                          </button>
                        ))}
                    </div>
                  </div>
                )}

                {aktorProfilAnalizi && (
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className={`p-3 rounded-xl border ${karanlik ? 'bg-[#0F1218] border-slate-800' : 'bg-[#F8F7F4] border-slate-200/80'}`}>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">ARŞİV KAYDI</span>
                      <span style={SERIF} className={`text-lg font-bold ${karanlik ? 'text-white' : 'text-slate-950'}`}>
                        {aktorProfilAnalizi.vakaSayisi} Vaka
                      </span>
                    </div>
                    <div className={`p-3 rounded-xl border ${karanlik ? 'bg-[#0F1218] border-slate-800' : 'bg-[#F8F7F4] border-slate-200/80'}`}>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">KRİTİK SKOR</span>
                      <span style={SERIF} className={`text-lg font-bold ${karanlik ? 'text-amber-300' : 'text-amber-800'}`}>
                        {aktorProfilAnalizi.ortPuan} / 10
                      </span>
                    </div>
                    <div className={`p-3 rounded-xl border ${karanlik ? 'bg-[#0F1218] border-slate-800' : 'bg-[#F8F7F4] border-slate-200/80'}`}>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">BASKIN EKSEN</span>
                      <span className={`text-xs font-bold block mt-1 truncate ${karanlik ? 'text-slate-200' : 'text-slate-800'}`}>
                        {aktorProfilAnalizi.baskinTema}
                      </span>
                    </div>
                  </div>
                )}

                {aktorProfilAnalizi?.baglantiliAktorler?.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block">
                      EN SIK TEMAS HALİNDE OLDUĞU AKTÖRLER
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {aktorProfilAnalizi.baglantiliAktorler.map((b) => (
                        <button
                          key={b.isim}
                          type="button"
                          onClick={() => krizZamanTuneliAc(tunelKonu, null, b.isim)}
                          title={`${tunelKonu} ve ${b.isim} ortak gündemini incele`}
                          className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition ${
                            tunelIkinciAktor.toLocaleLowerCase('tr-TR') === b.isim.toLocaleLowerCase('tr-TR')
                              ? karanlik ? 'bg-amber-400 text-slate-950 border-amber-400' : 'bg-blue-700 text-white border-blue-700'
                              : karanlik ? 'bg-[#181C25] text-slate-200 border-slate-700 hover:border-amber-400/50' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50'
                          }`}
                        >
                          <span>{b.isim}</span>
                          <span className="text-[10px] opacity-60">({b.sayi})</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {gununNabzi?.topAktorler?.length > 0 && (
                  <div className={`pt-3 border-t flex flex-wrap items-center gap-1.5 ${karanlik ? 'border-slate-800' : 'border-slate-100'}`}>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">GÜNDEM:</span>
                    {gununNabzi.topAktorler.map((a) => (
                      <button
                        key={a}
                        onClick={() => krizZamanTuneliAc(a, null, '')}
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg transition ${
                          tunelKonu === a && !tunelIkinciAktor
                            ? karanlik ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 text-white'
                            : karanlik ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {a}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div
                className={`border rounded-2xl p-6 space-y-5 ${
                  karanlik ? 'bg-[#141820] border-slate-800' : 'bg-white border-slate-200/90'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[10.5px] font-bold uppercase tracking-widest ${karanlik ? 'text-blue-400' : 'text-blue-700'}`}>
                    {tunelIkinciAktor
                      ? `KARŞILAŞTIRMALI ZAMAN TÜNELİ (${aktorProfilAnalizi?.ortakHaberler?.length || 0} ORTAK GÜNDEM)`
                      : 'KRONOLOJİK OLAY ÖRGÜSÜ'}
                  </span>
                  <span className="text-[11px] text-slate-400">{tunelHaberler.length} kayıt</span>
                </div>

                {tunelYukleniyor ? (
                  <div className="py-10 text-center text-xs text-slate-400">Kronolojik akış oluşturuluyor...</div>
                ) : tunelHaberler.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400">Bu başlık için kronolojik kayıt bulunamadı.</div>
                ) : (
                  <div className={`relative border-l-2 ml-3 pl-6 space-y-6 ${karanlik ? 'border-slate-800' : 'border-slate-200'}`}>
                    {tunelHaberler.map((zh, idx) => {
                      const metin = `${zh.baslik || ''} ${zh.net_bilgi || ''} ${zh.arka_plan || ''} ${(zh.kilit_aktorler || []).join(' ')}`.toLocaleLowerCase('tr-TR');
                      const birinciVar = metin.includes(tunelKonu.toLocaleLowerCase('tr-TR'));
                      const ikinciVar = tunelIkinciAktor ? metin.includes(tunelIkinciAktor.toLocaleLowerCase('tr-TR')) : false;
                      const ortakMi = birinciVar && ikinciVar;

                      return (
                        <div
                          key={zh.id}
                          onClick={() => haberiAc(zh, 'analiz')}
                          className="relative cursor-pointer group"
                        >
                          <span
                            className={`w-3 h-3 rounded-full absolute -left-[31px] top-1.5 ring-4 ${
                              karanlik ? 'ring-[#141820]' : 'ring-white'
                            } ${
                              ortakMi
                                ? 'bg-emerald-400'
                                : idx === tunelHaberler.length - 1
                                ? 'bg-amber-500'
                                : 'bg-blue-600'
                            }`}
                          />
                          <div className="flex items-center flex-wrap gap-2 text-[11px] text-slate-400 mb-1">
                            <span className={`font-bold ${karanlik ? 'text-slate-200' : 'text-slate-700'}`}>
                              {new Date(zh.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
                            </span>
                            <span>•</span>
                            <span>{zh.kategori}</span>
                            {tunelIkinciAktor && (
                              <span
                                className={`text-[10px] font-bold px-2 py-0.2 rounded ${
                                  ortakMi
                                    ? karanlik ? 'bg-emerald-500/20 text-emerald-300' : 'bg-emerald-100 text-emerald-900'
                                    : birinciVar
                                    ? karanlik ? 'bg-blue-500/20 text-blue-300' : 'bg-blue-100 text-blue-900'
                                    : karanlik ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-100 text-amber-900'
                                }`}
                              >
                                {ortakMi ? `Ortak Gündem (${tunelKonu} & ${tunelIkinciAktor})` : birinciVar ? tunelKonu : tunelIkinciAktor}
                              </span>
                            )}
                            {idx === tunelHaberler.length - 1 && (
                              <span
                                className={`text-[10px] font-bold px-2 py-0.2 rounded ${
                                  karanlik ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-100 text-amber-900'
                                }`}
                              >
                                Son Durum
                              </span>
                            )}
                          </div>
                          <h3
                            style={SERIF}
                            className={`text-base font-bold mb-1 transition ${
                              karanlik ? 'text-white group-hover:text-amber-300' : 'text-slate-950 group-hover:text-blue-800'
                            }`}
                          >
                            {zh.baslik}
                          </h3>
                          <p className={`text-xs leading-relaxed ${karanlik ? 'text-slate-300' : 'text-slate-600'}`}>{zh.net_bilgi}</p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : haftalik ? (
            <div
              className={`border rounded-2xl p-6 sm:p-8 space-y-5 ${
                karanlik ? 'bg-[#141820] border-slate-800' : 'bg-white border-slate-200/90'
              }`}
            >
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">PAZAR DOSYASI • HAFTALIK SENTEZ</span>
                <h2 style={SERIF} className={`text-2xl font-bold leading-snug mt-1 ${karanlik ? 'text-white' : 'text-slate-950'}`}>
                  {haftalik.hafta_basligi}
                </h2>
              </div>
              <p
                className={`text-sm leading-relaxed pb-4 border-b ${
                  karanlik ? 'text-slate-300 border-slate-800' : 'text-slate-700 border-slate-200'
                }`}
              >
                {haftalik.ozet}
              </p>
              <div className="space-y-4">
                {haftalik.temalar?.map((t, i) => (
                  <div
                    key={i}
                    className={`p-4 rounded-xl border ${
                      karanlik ? 'bg-[#0F1218] border-slate-800' : 'bg-[#F8F7F4] border-slate-200/70'
                    }`}
                  >
                    <h3 style={SERIF} className={`font-bold text-base mb-1.5 ${karanlik ? 'text-white' : 'text-slate-950'}`}>{t.baslik}</h3>
                    <p className={`text-[13.5px] leading-relaxed ${karanlik ? 'text-slate-300' : 'text-slate-700'}`}>{t.detay}</p>
                  </div>
                ))}
              </div>
              {haftalik.gelecek_hafta && (
                <div className={`pt-4 border-t ${karanlik ? 'border-slate-800' : 'border-slate-200'}`}>
                  <h4 className={`text-xs font-bold uppercase tracking-wider mb-1 ${karanlik ? 'text-amber-300' : 'text-slate-900'}`}>Gelecek Hafta Gündemi</h4>
                  <p className={`text-[13.5px] leading-relaxed ${karanlik ? 'text-slate-300' : 'text-slate-700'}`}>{haftalik.gelecek_hafta}</p>
                </div>
              )}
            </div>
          ) : (
            <div
              className={`rounded-2xl p-8 text-center text-xs border ${
                karanlik ? 'bg-[#141820] border-slate-800 text-slate-400' : 'bg-white border-slate-200/60 text-slate-500'
              }`}
            >
              Haftalık analiz henüz yayınlanmadı.
            </div>
          )}
        </main>

        <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          <div
            className={`rounded-2xl p-5 shadow-sm space-y-3.5 border ${
              karanlik ? 'bg-[#161B24] border-slate-800 text-white' : 'bg-slate-900 border-slate-900 text-white'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center shrink-0">
                  <Headphones className="w-4 h-4 text-amber-300" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300 block">
                    {kullanici && (dosyamKlasorleri.length > 1 || ilgiProfili.aktif)
                      ? 'KİŞİSEL ODAK • 09:00'
                      : 'SABAH BRİFİNGİ • 09:00'}
                  </span>
                  <h3 style={SERIF} className="text-base font-bold text-white leading-snug">
                    {kullanici && (dosyamKlasorleri.length > 1 || ilgiProfili.aktif)
                      ? 'Size Özel Stratejik Özet'
                      : 'Günün Stratejik Özeti'}
                  </h3>
                </div>
              </div>
              {brifingMetni && (
                <button
                  type="button"
                  onClick={() => sabahBrifingiBaslat(false, true)}
                  disabled={brifingYukleniyor}
                  title="Brifingi Yeniden Oluştur"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-slate-800 transition"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${brifingYukleniyor ? 'animate-spin' : ''}`} />
                </button>
              )}
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              {kullanici && (dosyamKlasorleri.length > 1 || ilgiProfili.aktif)
                ? 'Çalışma klasörleriniz ve takip ettiğiniz masalar önceliklendirilerek hazırlanan 2 dakikalık spiker özeti.'
                : 'Son 24 saatin en kritik gelişmelerini, perde arkasındaki kör noktaları ve Türkiye piyasalarına etkisini 2 dakikada dinleyin.'}
            </p>

            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={() => sabahBrifingiBaslat(false, false)}
                disabled={brifingYukleniyor}
                className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition disabled:opacity-60 ${
                  brifingCalisiyor
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                }`}
              >
                {brifingCalisiyor ? (
                  <Pause className="w-3.5 h-3.5 fill-slate-950" />
                ) : sesDurumu.aktif && sesDurumu.tur === 'brifing' && sesDurumu.duraklatildi ? (
                  <Play className="w-3.5 h-3.5 fill-slate-950" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
                <span>
                  {brifingYukleniyor
                    ? 'Hazırlanıyor...'
                    : brifingCalisiyor
                    ? 'Duraklat'
                    : sesDurumu.aktif && sesDurumu.tur === 'brifing' && sesDurumu.duraklatildi
                    ? 'Devam Et'
                    : 'Brifingi Dinle'}
                </span>
              </button>
              {brifingMetni && (
                <button
                  onClick={() => setBrifingAcik(!brifingAcik)}
                  className="px-3 py-2.5 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
                >
                  {brifingAcik ? 'Gizle' : 'Metin'}
                </button>
              )}
            </div>

            {brifingAcik && brifingMetni && (
              <div className="pt-3 border-t border-slate-800 text-xs text-slate-300 leading-relaxed max-h-56 overflow-y-auto">
                {brifingMetni}
              </div>
            )}
          </div>

          {gununNabzi && gununNabzi.topAktorler.length > 0 && (
            <div
              className={`border rounded-2xl p-5 space-y-3.5 ${
                karanlik ? 'bg-[#141820] border-slate-800' : 'bg-white border-slate-200/90'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-widest text-slate-400">
                  <Activity className="w-3.5 h-3.5 text-amber-500" />
                  <span>GÜNDEM NABZI</span>
                </span>
                {gununNabzi.kritikSayisi > 0 && (
                  <span
                    className={`text-[10.5px] font-bold px-2 py-0.5 rounded-md ${
                      karanlik ? 'text-amber-300 bg-amber-500/15' : 'text-amber-800 bg-amber-50'
                    }`}
                  >
                    {gununNabzi.kritikSayisi} Kritik Eşik
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {gununNabzi.topAktorler.slice(0, 6).map((aktor) => (
                  <button
                    key={aktor}
                    onClick={() => krizZamanTuneliAc(aktor, null)}
                    title={`${aktor} İstihbarat Kartını Aç`}
                    className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg transition ${
                      karanlik ? 'text-slate-200 bg-slate-800/90 hover:bg-slate-800' : 'text-slate-700 bg-slate-100 hover:bg-slate-200'
                    }`}
                  >
                    <span>{aktor}</span>
                    <ArrowUpRight className="w-3 h-3 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div
            className={`border rounded-2xl p-5 space-y-3 ${
              karanlik ? 'bg-[#141820] border-slate-800' : 'bg-white border-slate-200/90'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-bold uppercase tracking-widest text-slate-400">
                TAHMİN KARNESİ (30 GÜN)
              </span>
              {tahminKarnesi.oran !== null ? (
                <span className={`text-xs font-bold ${karanlik ? 'text-emerald-400' : 'text-emerald-700'}`}>
                  %{tahminKarnesi.oran} İsabet
                </span>
              ) : (
                <span className={`text-xs font-bold ${karanlik ? 'text-amber-300' : 'text-amber-800'}`}>
                  {tahminKarnesi.bekliyor} Takipte
                </span>
              )}
            </div>
            <p className={`text-xs leading-relaxed ${karanlik ? 'text-slate-300' : 'text-slate-600'}`}>
              {tahminKarnesi.tuttu + tahminKarnesi.degisti > 0
                ? `Son 30 günde sonuçlanan ${tahminKarnesi.tuttu + tahminKarnesi.degisti} öngörüden ${tahminKarnesi.tuttu} tanesi gerçekleşti; ${tahminKarnesi.bekliyor} öngörü takip ediliyor.`
                : `Sistem şu an ${tahminKarnesi.bekliyor} aktif 30 günlük stratejik öngörüyü yeni gelişmelerle otomatik karşılaştırıyor.`}
            </p>
            {tahminKarnesi.sonDogrulananHaber && (
              <button
                onClick={() => haberiAc(tahminKarnesi.sonDogrulananHaber, 'etki')}
                className={`w-full py-2 text-xs font-bold rounded-xl transition ${
                  karanlik ? 'text-slate-200 bg-slate-800 hover:bg-slate-700' : 'text-slate-800 bg-slate-100 hover:bg-slate-200'
                }`}
              >
                Son Doğrulanan Öngörüyü İncele →
              </button>
            )}
          </div>
        </aside>
      </div>

      {sesDurumu.aktif && (
        <div
          className={`fixed inset-x-0 z-40 border-t backdrop-blur-md shadow-2xl transition-all bottom-14 lg:bottom-0 ${
            karanlik
              ? 'bg-[#161B24]/95 border-slate-800 text-slate-100'
              : 'bg-slate-900/95 border-slate-800 text-white'
          }`}
        >
          <div className="max-w-7xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-amber-400/15 border border-amber-400/30 flex items-center justify-center shrink-0">
                <Headphones className={`w-4 h-4 text-amber-300 ${sesDurumu.hazirlaniyor ? 'animate-pulse' : ''}`} />
              </div>
              <div className="min-w-0">
                <span className="text-[9.5px] font-bold uppercase tracking-widest text-amber-300 block truncate">
                  {sesDurumu.hazirlaniyor
                    ? sesDurumu.durumMetni
                    : sesDurumu.duraklatildi
                    ? 'DURAKLATILDI'
                    : 'META MMS-TTS TÜRKÇE AKTİF'}
                </span>
                <p className="text-xs font-bold truncate text-white">
                  {sesDurumu.baslik}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={sesHiziDegistir}
                title="Okuma Hızını Değiştir"
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-slate-800 hover:bg-slate-700 text-amber-300 transition"
              >
                {okumaHizi}x
              </button>

              <button
                type="button"
                onClick={sesDuraklatDevam}
                disabled={sesDurumu.hazirlaniyor}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 transition disabled:opacity-50"
              >
                {sesDurumu.duraklatildi ? (
                  <>
                    <Play className="w-3.5 h-3.5 fill-slate-950" />
                    <span className="hidden sm:inline">Devam</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5 fill-slate-950" />
                    <span className="hidden sm:inline">Duraklat</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={sesTamamenDurdur}
                title="Yayını Kapat"
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <nav
        className={`fixed bottom-0 inset-x-0 z-30 lg:hidden backdrop-blur-md border-t flex items-center justify-around h-14 px-2 ${
          karanlik ? 'bg-[#12151C]/95 border-slate-800' : 'bg-white/95 border-slate-200'
        }`}
      >
        {[
          { id: 'gunluk', ad: 'Akış', ikon: LayoutList },
          { id: 'tunel', ad: 'Aktör', ikon: GitCommit, onClick: () => krizZamanTuneliAc('', null) },
          { id: 'haftalik', ad: 'Haftalık', ikon: Calendar },
          { id: 'kisiler', ad: 'Kişiler', ikon: Users },
          { id: 'dosyam', ad: 'Profilim', ikon: User, onClick: () => (kullanici ? setProfilMerkeziAcik(true) : setAuthModal(true)) },
        ].map((item) => {
          const Ikon = item.ikon;
          const aktif = sekme === item.id;
          return (
            <button
              key={item.id}
              onClick={() => (item.onClick ? item.onClick() : setSekme(item.id))}
              className={`flex flex-col items-center justify-center gap-0.5 py-1 px-3 rounded-lg text-[10px] font-bold transition ${
                aktif ? (karanlik ? 'text-white' : 'text-slate-950') : 'text-slate-500'
              }`}
            >
              <Ikon className={`w-4 h-4 ${aktif ? (karanlik ? 'text-amber-400' : 'text-blue-700') : ''}`} />
              <span>{item.ad}</span>
            </button>
          );
        })}
      </nav>

      {authModal && (
        <div onClick={() => setAuthModal(false)} className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md rounded-2xl p-6 shadow-2xl border my-auto max-h-[90vh] overflow-y-auto ${
              karanlik ? 'bg-[#161A22] border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <span style={SERIF} className="text-xl font-bold">
                {authMod === 'giris' ? 'Okuyucu Girişi' : 'Hesap Oluştur'}
              </span>
              <button onClick={() => setAuthModal(false)} className="text-xs text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <p className={`text-xs mb-4 leading-relaxed ${karanlik ? 'text-slate-300' : 'text-slate-500'}`}>
              {authMod === 'giris'
                ? 'Kişisel dosyanıza erişmek, öngörü oylamak ve uzman şerhi düşmek için giriş yapın.'
                : 'Size özel analiz önerileri almak ve akademik araştırma arşivinizi oluşturmak için bilgilerinizi girin.'}
            </p>
            <form onSubmit={authIslem} className="space-y-3">
              {authMod === 'kayit' && (
                <>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">İsim Soyisim</label>
                    <input
                      type="text"
                      required
                      placeholder="Örn: Ahmet Yılmaz"
                      value={adSoyad}
                      onChange={(e) => setAdSoyad(e.target.value)}
                      className={`w-full px-3.5 py-2 text-sm border rounded-xl focus:outline-none ${
                        karanlik ? 'bg-[#12151C] border-slate-700 text-white focus:border-amber-400' : 'border-slate-200 focus:border-slate-900'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">Doğum Tarihi</label>
                    <input
                      type="date"
                      required
                      value={dogumTarihi}
                      onChange={(e) => setDogumTarihi(e.target.value)}
                      className={`w-full px-3.5 py-2 text-sm border rounded-xl focus:outline-none ${
                        karanlik ? 'bg-[#12151C] border-slate-700 text-white focus:border-amber-400' : 'border-slate-200 focus:border-slate-900 text-slate-700'
                      }`}
                    />
                  </div>
                  <AkademikKimlikFormu
                    meslek={kayitMeslek}
                    setMeslek={setKayitMeslek}
                    unvan={kayitUnvan}
                    setUnvan={setKayitUnvan}
                    kurum={kayitKurum}
                    setKurum={setKayitKurum}
                    uzmanliklar={kayitUzmanliklar}
                    setUzmanliklar={setKayitUzmanliklar}
                    koyuTema={karanlik}
                  />
                </>
              )}
              <div>
                <input
                  type="email"
                  required
                  placeholder="E-posta adresiniz"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full px-3.5 py-2 text-sm border rounded-xl focus:outline-none ${
                    karanlik ? 'bg-[#12151C] border-slate-700 text-white focus:border-amber-400' : 'border-slate-200 focus:border-slate-900'
                  }`}
                />
              </div>
              <div>
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Şifreniz (en az 6 karakter)"
                  value={sifre}
                  onChange={(e) => setSifre(e.target.value)}
                  className={`w-full px-3.5 py-2 text-sm border rounded-xl focus:outline-none ${
                    karanlik ? 'bg-[#12151C] border-slate-700 text-white focus:border-amber-400' : 'border-slate-200 focus:border-slate-900'
                  }`}
                />
              </div>
              <button
                type="submit"
                disabled={authYukleniyor}
                className={`w-full py-2.5 text-xs font-bold rounded-xl transition disabled:opacity-50 mt-1 ${
                  karanlik ? 'bg-amber-400 text-slate-950 hover:bg-amber-300' : 'bg-slate-900 hover:bg-slate-800 text-white'
                }`}
              >
                {authYukleniyor ? 'İşleniyor...' : authMod === 'giris' ? 'Giriş Yap' : 'Kayıt Ol'}
              </button>
            </form>
            <div className={`mt-4 pt-3 border-t text-center ${karanlik ? 'border-slate-800' : 'border-slate-100'}`}>
              <button
                onClick={() => setAuthMod(authMod === 'giris' ? 'kayit' : 'giris')}
                className={`text-xs font-semibold ${karanlik ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-950'}`}
              >
                {authMod === 'giris' ? 'Hesabınız yok mu? Hemen oluşturun' : 'Zaten hesabınız var mı? Giriş yapın'}
              </button>
            </div>
          </div>
        </div>
      )}

      {detay && (
        <div
          onClick={haberiKapat}
          className={`fixed inset-0 z-50 flex items-end sm:items-stretch justify-end overscroll-none transition-all duration-300 ${
            modalAcik
              ? 'bg-slate-950/65 backdrop-blur-xs opacity-100'
              : 'bg-slate-950/0 backdrop-blur-none opacity-0 pointer-events-none'
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
            className={`w-full sm:max-w-2xl h-[91vh] sm:h-full rounded-t-[28px] sm:rounded-none shadow-2xl border-t sm:border-t-0 sm:border-l flex flex-col overflow-hidden transition-transform duration-300 will-change-transform ${
              modalAcik
                ? 'translate-y-0 sm:translate-x-0'
                : 'translate-y-full sm:translate-y-0 sm:translate-x-full'
            } ${
              karanlik ? 'bg-[#12151C] border-slate-800 text-slate-100' : 'bg-[#FDFDFB] border-slate-200/90 text-slate-900'
            }`}
          >
            <div className={`sm:hidden pt-2.5 pb-1 flex justify-center shrink-0 ${karanlik ? 'bg-[#161A22]' : 'bg-white'}`}>
              <div className={`w-10 h-1 rounded-full ${karanlik ? 'bg-slate-700' : 'bg-slate-300/90'}`} />
            </div>

            <div
              className={`px-5 sm:px-6 h-12 sm:h-14 border-b flex items-center justify-between gap-2 shrink-0 ${
                karanlik ? 'bg-[#161A22] border-slate-800' : 'bg-white border-slate-200/80'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 truncate">
                <span>{detay.kategori}</span>
                {kaynakAdiBul(detay.kaynak_url) && <span>• {kaynakAdiBul(detay.kaynak_url)}</span>}
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <button
                  onClick={haberSesliOkumaDegistir}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                    haberCalisiyor
                      ? 'bg-amber-400 text-slate-950'
                      : karanlik ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {haberCalisiyor ? <Pause className="w-3 h-3 fill-slate-950" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">
                    {haberCalisiyor ? 'Duraklat' : 'Dinle'}
                  </span>
                </button>
                <button
                  onClick={(e) => begeniDegistir(e, detay.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                    kullaniciBegenileri.has(detay.id)
                      ? 'bg-rose-500/15 text-rose-500'
                      : karanlik ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${kullaniciBegenileri.has(detay.id) ? 'fill-rose-500' : ''}`} />
                  <span>{begeniSayilari[detay.id] || 0}</span>
                </button>
                <button
                  onClick={(e) => arsivDurumuDegistir(e, detay)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                    kayitlarMap[detay.id]?.kayitli
                      ? karanlik ? 'bg-blue-500/20 text-blue-300' : 'bg-blue-50 text-blue-700'
                      : karanlik ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${kayitlarMap[detay.id]?.kayitli ? (karanlik ? 'fill-blue-300' : 'fill-blue-700') : ''}`} />
                  <span className="hidden sm:inline">{kayitlarMap[detay.id]?.kayitli ? 'Kayıtlı' : 'Kaydet'}</span>
                </button>
                <button
                  onClick={haberiKapat}
                  className={`p-1.5 rounded-lg transition ${
                    karanlik ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-950 hover:bg-slate-100'
                  }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              className={`px-5 sm:px-6 pt-4 pb-0 border-b shrink-0 ${
                karanlik ? 'bg-[#0E1117] border-slate-800' : 'bg-[#F8F7F4] border-slate-200'
              }`}
            >
              <h2
                style={SERIF}
                className={`text-lg sm:text-2xl font-bold leading-snug mb-3 ${
                  karanlik ? 'text-white' : 'text-slate-950'
                }`}
              >
                {detay.baslik}
              </h2>

              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {cekmeceSekmeleri.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => bolumeGit(tab.id)}
                    className={`px-3 py-2 text-xs font-bold whitespace-nowrap border-b-2 transition ${
                      aktifBolum === tab.id
                        ? karanlik
                          ? 'border-amber-400 text-amber-300 bg-[#12151C] rounded-t-lg'
                          : 'border-slate-950 text-slate-950 bg-white rounded-t-lg'
                        : 'border-transparent text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.ad}
                  </button>
                ))}
              </div>
            </div>

            <div
              onScroll={cekmeceKaydirildi}
              className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-8 space-y-10 scroll-smooth"
            >
              <section id="bolum-analiz" className="scroll-mt-4 space-y-5">
                <div className="flex items-center gap-3">
                  <span
                    className={`text-[11px] font-black tracking-widest uppercase px-2.5 py-1 rounded ${
                      karanlik ? 'bg-amber-400 text-slate-950' : 'bg-slate-900 text-white'
                    }`}
                  >
                    01
                  </span>
                  <span className={`text-xs font-bold uppercase tracking-widest ${karanlik ? 'text-slate-200' : 'text-slate-900'}`}>
                    Analiz & Jeopolitik Arka Plan
                  </span>
                  <div className={`h-px flex-1 ${karanlik ? 'bg-slate-800' : 'bg-slate-200'}`} />
                </div>

                <div
                  className={`border rounded-xl p-4 ${
                    karanlik ? 'bg-[#181C25] border-slate-800' : 'bg-[#F8F7F4] border-slate-200/80'
                  }`}
                >
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block mb-1">
                    NET BİLGİ / ÖZET
                  </span>
                  <p style={SERIF} className={`text-[15px] italic leading-relaxed ${karanlik ? 'text-slate-100' : 'text-slate-900'}`}>
                    {detay.net_bilgi}
                  </p>
                </div>

                {seciliKavram && (
                  <div
                    className={`p-4 border rounded-xl text-xs ${
                      karanlik ? 'bg-amber-500/10 border-amber-500/30' : 'bg-blue-50/90 border-blue-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={`font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                          karanlik ? 'text-amber-300' : 'text-blue-950'
                        }`}
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Kavram Sözlüğü: {seciliKavram.terim}</span>
                      </span>
                      <button onClick={() => setSeciliKavram(null)} className="font-bold">✕</button>
                    </div>
                    <p className={`leading-relaxed ${karanlik ? 'text-slate-200' : 'text-slate-700'}`}>{seciliKavram.aciklama}</p>
                  </div>
                )}

                {detay.arka_plan && (
                  <div className={`space-y-4 text-[15px] leading-[1.8] ${karanlik ? 'text-slate-300' : 'text-slate-800'}`}>
                    {detay.arka_plan.split('\n\n').map((paragraf, idx) => {
                      const temiz = paragraf.trim();
                      return (
                        <p key={idx}>
                          {idx === 0 && temiz.length > 0 && (
                            <span
                              style={SERIF}
                              className={`float-left text-[46px] leading-[0.82] font-bold mr-3 mt-1 select-none ${
                                karanlik ? 'text-white' : 'text-slate-950'
                              }`}
                            >
                              {temiz.charAt(0)}
                            </span>
                          )}
                          {kavramliMetinRender(idx === 0 ? temiz.slice(1) : temiz)}
                        </p>
                      );
                    })}
                  </div>
                )}

                {detay.olasi_etkiler?.length > 0 && (
                  <div className="pt-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block mb-2">
                      STRATEJİK YANSIMALAR
                    </span>
                    <ul className={`space-y-1.5 text-[13.5px] leading-relaxed ${karanlik ? 'text-slate-300' : 'text-slate-700'}`}>
                      {detay.olasi_etkiler.map((e, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-slate-400 font-bold">—</span>
                          <span>{e}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {detay.kilit_aktorler?.length > 0 && (
                  <div className="pt-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block mb-2">
                      KİLİT AKTÖRLER (İSTİHBARAT KARTINI AÇMAK İÇİN TIKLAYIN)
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {detay.kilit_aktorler.slice(0, 5).map((a, i) => {
                        const { isim, rol } = aktorKisalt(a);
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => {
                              haberiKapat();
                              krizZamanTuneliAc(isim, detay);
                            }}
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition ${
                              karanlik
                                ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                                : 'bg-slate-100 hover:bg-blue-50 hover:text-blue-900 text-slate-800'
                            }`}
                          >
                            <GitCommit className="w-3 h-3 text-blue-500" />
                            <span>{isim}</span>
                            {rol && <span className="text-[10.5px] text-slate-400">({rol})</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>

              {perspektifVar && (
                <section
                  id="bolum-perspektif"
                  className={`scroll-mt-4 pt-6 border-t-2 space-y-4 ${
                    karanlik ? 'border-slate-800' : 'border-slate-200/80'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-black tracking-widest uppercase px-2.5 py-1 rounded bg-amber-400 text-slate-950">
                      02
                    </span>
                    <span className={`text-xs font-bold uppercase tracking-widest ${karanlik ? 'text-slate-200' : 'text-slate-900'}`}>
                      Çoklu Perspektif & Medyanın Kör Noktası
                    </span>
                    <div className={`h-px flex-1 ${karanlik ? 'bg-slate-800' : 'bg-slate-200'}`} />
                  </div>

                  {detay.karsit_tezler.kor_nokta && (
                    <div
                      className={`rounded-2xl p-5 sm:p-6 space-y-2.5 border ${
                        karanlik ? 'bg-[#181D27] border-amber-500/30 text-white' : 'bg-slate-900 border-slate-900 text-white'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-widest text-amber-300">
                        <EyeOff className="w-4 h-4" />
                        <span>MEDYANIN KÖR NOKTASI — PERDE ARKASI</span>
                      </span>
                      <p style={SERIF} className="text-[15px] sm:text-base text-slate-100 leading-relaxed">
                        {detay.karsit_tezler.kor_nokta}
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {detay.karsit_tezler.bati_okumasi && (
                      <div
                        className={`p-4 rounded-2xl border space-y-1.5 ${
                          karanlik ? 'bg-[#181C25] border-slate-800' : 'bg-[#F8F7F4] border-slate-200/90'
                        }`}
                      >
                        <div className={`text-[10.5px] font-bold uppercase tracking-wider ${karanlik ? 'text-blue-400' : 'text-blue-900'}`}>
                          Batı & Küresel Piyasa Okuması
                        </div>
                        <p className={`text-xs sm:text-[13px] leading-relaxed ${karanlik ? 'text-slate-300' : 'text-slate-700'}`}>
                          {detay.karsit_tezler.bati_okumasi}
                        </p>
                      </div>
                    )}
                    {detay.karsit_tezler.bolgesel_okuma && (
                      <div
                        className={`p-4 rounded-2xl border space-y-1.5 ${
                          karanlik ? 'bg-[#181C25] border-slate-800' : 'bg-[#F8F7F4] border-slate-200/90'
                        }`}
                      >
                        <div className={`text-[10.5px] font-bold uppercase tracking-wider ${karanlik ? 'text-amber-300' : 'text-amber-900'}`}>
                          Bölgesel & Karşı Blok Perspektifi
                        </div>
                        <p className={`text-xs sm:text-[13px] leading-relaxed ${karanlik ? 'text-slate-300' : 'text-slate-700'}`}>
                          {detay.karsit_tezler.bolgesel_okuma}
                        </p>
                      </div>
                    )}
                  </div>
                </section>
              )}

              <section
                id="bolum-etki"
                className={`scroll-mt-4 pt-6 border-t-2 space-y-4 ${
                  karanlik ? 'border-slate-800' : 'border-slate-200/80'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-black tracking-widest uppercase px-2.5 py-1 rounded bg-rose-700 text-white">
                    {perspektifVar ? '03' : '02'}
                  </span>
                  <span className={`text-xs font-bold uppercase tracking-widest ${karanlik ? 'text-slate-200' : 'text-slate-900'}`}>
                    Somut Etki Analizi & 30 Günlük Öngörü
                  </span>
                  <div className={`h-px flex-1 ${karanlik ? 'bg-slate-800' : 'bg-slate-200'}`} />
                </div>

                {detay.somut_etki && (detay.somut_etki.turkiye_etkisi || detay.somut_etki.cuzdan_etkisi) && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {detay.somut_etki.turkiye_etkisi && (
                        <div
                          className={`p-4 rounded-2xl border ${
                            karanlik ? 'bg-rose-500/10 border-rose-500/25' : 'bg-rose-50/60 border-rose-200/80'
                          }`}
                        >
                          <span className={`text-[10.5px] font-bold uppercase tracking-wider block mb-1.5 ${karanlik ? 'text-rose-300' : 'text-rose-800'}`}>
                            TÜRKİYE & DIŞ POLİTİKA ETKİSİ
                          </span>
                          <p className={`text-xs sm:text-[13px] leading-relaxed ${karanlik ? 'text-slate-200' : 'text-slate-800'}`}>
                            {detay.somut_etki.turkiye_etkisi}
                          </p>
                        </div>
                      )}
                      {detay.somut_etki.cuzdan_etkisi && (
                        <div
                          className={`p-4 rounded-2xl border ${
                            karanlik ? 'bg-emerald-500/10 border-emerald-500/25' : 'bg-emerald-50/60 border-emerald-200/80'
                          }`}
                        >
                          <span className={`text-[10.5px] font-bold uppercase tracking-wider block mb-1.5 ${karanlik ? 'text-emerald-300' : 'text-emerald-800'}`}>
                            CÜZDAN & GÜNDELİK HAYAT YANSIMASI
                          </span>
                          <p className={`text-xs sm:text-[13px] leading-relaxed ${karanlik ? 'text-slate-200' : 'text-slate-800'}`}>
                            {detay.somut_etki.cuzdan_etkisi}
                          </p>
                        </div>
                      )}
                    </div>

                    {(detay.somut_etki.kazananlar?.length > 0 || detay.somut_etki.kaybedenler?.length > 0) && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {detay.somut_etki.kazananlar?.length > 0 && (
                          <div className={`p-4 rounded-2xl border ${karanlik ? 'bg-[#181C25] border-slate-800' : 'bg-white border-slate-200/90'}`}>
                            <div className={`flex items-center gap-1.5 text-xs font-bold mb-2 ${karanlik ? 'text-emerald-400' : 'text-emerald-800'}`}>
                              <TrendingUp className="w-4 h-4" />
                              <span>Kazananlar</span>
                            </div>
                            <ul className={`space-y-1.5 text-xs ${karanlik ? 'text-slate-300' : 'text-slate-700'}`}>
                              {detay.somut_etki.kazananlar.map((k, i) => (
                                <li key={i} className="flex items-start gap-2">
                                  <span className="text-emerald-500 font-bold">+</span>
                                  <span>{k}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {detay.somut_etki.kaybedenler?.length > 0 && (
                          <div className={`p-4 rounded-2xl border ${karanlik ? 'bg-[#181C25] border-slate-800' : 'bg-white border-slate-200/90'}`}>
                            <div className={`flex items-center gap-1.5 text-xs font-bold mb-2 ${karanlik ? 'text-rose-400' : 'text-rose-800'}`}>
                              <TrendingDown className="w-4 h-4" />
                              <span>Kaybedenler</span>
                            </div>
                            <ul className={`space-y-1.5 text-xs ${karanlik ? 'text-slate-300' : 'text-slate-700'}`}>
                              {detay.somut_etki.kaybedenler.map((k, i) => (
                                <li key={i} className="flex items-start gap-2">
                                  <span className="text-rose-500 font-bold">−</span>
                                  <span>{k}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}

                {detay.ongoruler?.tahmin && (
                  <div
                    className={`p-5 rounded-2xl border space-y-4 ${
                      karanlik ? 'bg-[#1A1916] border-amber-500/35' : 'bg-[#FFFDF9] border-amber-300/90'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-[10.5px] font-bold uppercase tracking-widest ${karanlik ? 'text-amber-300' : 'text-amber-900'}`}>
                        30 GÜNLÜK STRATEJİK ÖNGÖRÜ
                      </span>
                      <span
                        className={`text-[10.5px] font-bold px-2.5 py-0.5 rounded-full ${
                          detay.ongoruler.durum === 'tuttu'
                            ? 'bg-emerald-600 text-white'
                            : detay.ongoruler.durum === 'degisti'
                            ? 'bg-slate-700 text-white'
                            : karanlik ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {detay.ongoruler.durum === 'tuttu' ? 'Öngörü Tuttu' : detay.ongoruler.durum === 'degisti' ? 'Senaryo Değişti' : 'Takipte'}
                      </span>
                    </div>

                    <p style={SERIF} className={`text-[15px] font-bold leading-relaxed ${karanlik ? 'text-white' : 'text-slate-950'}`}>
                      “{detay.ongoruler.tahmin}”
                    </p>

                    <div className={`pt-3 border-t space-y-2.5 ${karanlik ? 'border-slate-800' : 'border-amber-200/70'}`}>
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400">
                        <span>OKUYUCU NABZI OYLAMASI</span>
                        <span>{toplamOy > 0 ? `${toplamOy} oy` : 'İlk oyu sen ver'}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => ongoruOyVer('katiliyorum')}
                          disabled={oyIsleniyor}
                          className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold border transition ${
                            kullaniciOngoruOyu === 'katiliyorum'
                              ? 'bg-emerald-700 text-white border-emerald-700'
                              : karanlik
                              ? 'bg-[#12151C] text-slate-200 border-slate-700 hover:border-emerald-500/50'
                              : 'bg-white text-slate-800 border-amber-200 hover:bg-emerald-50'
                          }`}
                        >
                          <span className="flex items-center gap-1.5">
                            <ThumbsUp className="w-3.5 h-3.5" />
                            <span>Katılıyorum</span>
                          </span>
                          {toplamOy > 0 && <span>%{katiliyorumYuzde}</span>}
                        </button>
                        <button
                          type="button"
                          onClick={() => ongoruOyVer('gerceklesmez')}
                          disabled={oyIsleniyor}
                          className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold border transition ${
                            kullaniciOngoruOyu === 'gerceklesmez'
                              ? 'bg-rose-700 text-white border-rose-700'
                              : karanlik
                              ? 'bg-[#12151C] text-slate-200 border-slate-700 hover:border-rose-500/50'
                              : 'bg-white text-slate-800 border-amber-200 hover:bg-rose-50'
                          }`}
                        >
                          <span className="flex items-center gap-1.5">
                            <ThumbsDown className="w-3.5 h-3.5" />
                            <span>Gerçekleşmez</span>
                          </span>
                          {toplamOy > 0 && <span>%{gerceklesmezYuzde}</span>}
                        </button>
                      </div>
                    </div>

                    {detay.ongoruler.kanit && (
                      <p className={`text-xs pt-2 border-t italic ${karanlik ? 'border-slate-800 text-slate-300' : 'border-amber-200/70 text-slate-700'}`}>
                        Doğrulama Notu: {detay.ongoruler.kanit}
                      </p>
                    )}
                  </div>
                )}

                {iliskiliGecmisHaberler.length > 0 && (
                  <div className="pt-2">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                      <History className="w-3.5 h-3.5" />
                      <span>SÜRECİN ÖNCEKİ ADIMLARI</span>
                    </span>
                    <div className={`space-y-2 border-l-2 pl-3 ml-1 ${karanlik ? 'border-slate-800' : 'border-slate-200'}`}>
                      {iliskiliGecmisHaberler.map((gh) => (
                        <div key={gh.id} onClick={() => haberiAc(gh, 'analiz')} className="cursor-pointer group">
                          <span className="text-[10px] text-slate-400 block">
                            {new Date(gh.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })} • {gh.kategori}
                          </span>
                          <p style={SERIF} className={`text-xs font-bold transition ${karanlik ? 'text-slate-200 group-hover:text-amber-300' : 'text-slate-800 group-hover:text-blue-800'}`}>
                            {gh.baslik}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              <section
                id="bolum-notlar"
                className={`scroll-mt-4 pt-6 border-t-2 space-y-5 ${
                  karanlik ? 'border-slate-800' : 'border-slate-200/80'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-black tracking-widest uppercase px-2.5 py-1 rounded bg-blue-700 text-white">
                    {perspektifVar ? '04' : '03'}
                  </span>
                  <span className={`text-xs font-bold uppercase tracking-widest ${karanlik ? 'text-slate-200' : 'text-slate-900'}`}>
                    Araştırma Notu, Uzman Şerhleri & Tartışma
                  </span>
                  <div className={`h-px flex-1 ${karanlik ? 'bg-slate-800' : 'bg-slate-200'}`} />
                </div>

                <div
                  className={`p-5 rounded-2xl border space-y-3 ${
                    karanlik ? 'bg-[#181C25] border-slate-800' : 'bg-[#F8F7F4] border-slate-200/90'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-bold uppercase tracking-widest text-slate-400">
                      KİŞİSEL ARAŞTIRMA NOTU & KLASÖR
                    </span>
                    {kullanici && (
                      <div className="flex items-center gap-1.5">
                        <Folder className={`w-3.5 h-3.5 ${karanlik ? 'text-blue-400' : 'text-blue-700'}`} />
                        <select
                          value={aktifKlasor}
                          onChange={(e) => {
                            if (e.target.value === '__yeni__') {
                              setYeniKlasorInputAcik(true);
                            } else {
                              klasorDegistir(e.target.value);
                            }
                          }}
                          className={`text-xs font-bold border rounded-lg px-2.5 py-1 focus:outline-none ${
                            karanlik ? 'bg-[#12151C] border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-800'
                          }`}
                        >
                          {dosyamKlasorleri.map((k) => (
                            <option key={k} value={k}>{k}</option>
                          ))}
                          {!dosyamKlasorleri.includes(aktifKlasor) && (
                            <option value={aktifKlasor}>{aktifKlasor}</option>
                          )}
                          <option value="__yeni__">+ Yeni Klasör...</option>
                        </select>
                      </div>
                    )}
                  </div>

                  {kullanici && yeniKlasorInputAcik && (
                    <div className="flex items-center gap-1.5">
                      <FolderPlus className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                      <input
                        type="text"
                        value={yeniKlasorAdi}
                        onChange={(e) => setYeniKlasorAdi(e.target.value)}
                        placeholder="Örn: Ortadoğu Krizi, Tez Kaynakları..."
                        className={`flex-1 px-2.5 py-1 text-xs border rounded-lg focus:outline-none ${
                          karanlik ? 'bg-[#12151C] border-slate-700 text-white' : 'bg-white border-slate-300'
                        }`}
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
                      <button type="button" onClick={() => setYeniKlasorInputAcik(false)} className="text-xs text-slate-400 px-1">✕</button>
                    </div>
                  )}

                  {kullanici ? (
                    <>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-slate-400">Haberden Alıntı (İsteğe bağlı)</span>
                          {detay?.net_bilgi && (
                            <button
                              type="button"
                              onClick={() => setAktifAlinti(detay.net_bilgi)}
                              className="text-[10.5px] text-amber-400 hover:underline"
                            >
                              + Özeti Alıntıla
                            </button>
                          )}
                        </div>
                        <input
                          type="text"
                          value={aktifAlinti}
                          onChange={(e) => setAktifAlinti(e.target.value)}
                          placeholder="Üzerine şerh düşmek istediğiniz cümleyi veya alıntıyı yapıştırın..."
                          className={`w-full px-3 py-2 text-xs italic border rounded-xl focus:outline-none ${
                            karanlik
                              ? 'bg-[#12151C] border-slate-700 text-amber-200/90 focus:border-amber-400'
                              : 'bg-white border-slate-200 text-slate-800 focus:border-slate-900'
                          }`}
                        />
                      </div>

                      <textarea
                        rows={3}
                        value={aktifNot}
                        onChange={(e) => setAktifNot(e.target.value)}
                        placeholder="Bu analizle ilgili akademik şerh, tez, makale veya ders notunuzu buraya yazın..."
                        className={`w-full p-3 text-xs sm:text-[13px] border rounded-xl focus:outline-none ${
                          karanlik
                            ? 'bg-[#12151C] border-slate-700 text-slate-100 focus:border-amber-400'
                            : 'bg-white border-slate-200 text-slate-900 focus:border-slate-900'
                        }`}
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        {akademisyenMiKontrol(kullaniciProfil) ? (
                          <label className="inline-flex items-center gap-2 cursor-pointer select-none text-xs">
                            <input
                              type="checkbox"
                              checked={aktifHerkeseAcik}
                              onChange={(e) => setAktifHerkeseAcik(e.target.checked)}
                              className="rounded border-slate-600 text-amber-500 focus:ring-amber-500"
                            />
                            <span className={karanlik ? 'text-slate-300 font-medium' : 'text-slate-700 font-medium'}>
                              🎓 Uzman Şerhi Olarak Yayınla (Öğrenciler ve takipçiler görebilsin)
                            </span>
                          </label>
                        ) : (
                          <span className={`text-[10.5px] ${karanlik ? 'text-slate-500' : 'text-slate-400'}`}>
                            🔒 Uzman şerhi yalnızca akademisyen kimliğiyle yayınlanabilir.
                          </span>
                        )}

                        <button
                          onClick={notuKaydet}
                          disabled={notKaydediliyor}
                          className={`px-4 py-2 text-xs font-bold rounded-xl transition ${
                            karanlik ? 'bg-amber-400 text-slate-950 hover:bg-amber-300' : 'bg-slate-900 hover:bg-slate-800 text-white'
                          }`}
                        >
                          {notKaydediliyor ? 'Kaydediliyor...' : aktifHerkeseAcik ? 'Şerhi Yayınla' : 'Notu Kaydet'}
                        </button>
                      </div>
                    </>
                  ) : (
                    <button
                      onClick={() => setAuthModal(true)}
                      className="text-xs text-slate-400 hover:text-amber-400 underline underline-offset-4"
                    >
                      Bu habere özel not almak, şerh düşmek ve klasörlemek için giriş yapın.
                    </button>
                  )}
                </div>

                {aktifUzmanSerhleri.length > 0 && (
                  <div className="space-y-3 pb-2">
                    <span className="text-[10.5px] font-bold uppercase tracking-widest text-amber-400 block">
                      🎓 UZMAN & AKADEMİSYEN ŞERHLERİ ({aktifUzmanSerhleri.length})
                    </span>
                    <div className="space-y-2.5">
                      {aktifUzmanSerhleri.map((serh) => {
                        const takipEdiyor = takipEdilenIdler.includes(serh.user_id);
                        return (
                          <div
                            key={serh.id}
                            className={`p-4 rounded-xl border space-y-2 ${
                              karanlik
                                ? 'bg-amber-500/5 border-amber-500/30'
                                : 'bg-amber-50/70 border-amber-300/80'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {serh.yazar_unvan && (
                                  <span className="px-2 py-0.5 rounded text-[10.5px] font-bold bg-amber-500/20 text-amber-400">
                                    {serh.yazar_unvan}
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setProfilModalId(serh.user_id)}
                                  className={`text-xs font-bold hover:underline underline-offset-2 ${karanlik ? 'text-white' : 'text-slate-900'}`}
                                >
                                  {serh.yazar_adi || 'Uzman'}
                                </button>
                                {Array.isArray(serh.yazar_uzmanlik) && serh.yazar_uzmanlik.slice(0, 2).map((u) => (
                                  <span key={u} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800/80 text-slate-300">
                                    #{u}
                                  </span>
                                ))}
                              </div>

                              {kullanici?.id !== serh.user_id && (
                                <button
                                  type="button"
                                  onClick={() => uzmanTakipDegistir(serh.user_id)}
                                  className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold transition ${
                                    takipEdiyor
                                      ? 'bg-slate-800 text-slate-300'
                                      : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                                  }`}
                                >
                                  {takipEdiyor ? 'Takip Ediliyor' : '+ Takip Et'}
                                </button>
                              )}

                              {kullanici?.id === serh.user_id && (
                                <button
                                  type="button"
                                  onClick={() => serhYayindanKaldir(serh)}
                                  title="Şerhi yayından kaldır"
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            {serh.alinti_metni && (
                              <blockquote className="border-l-2 border-amber-500 pl-3 py-1 text-xs italic opacity-90">
                                "{serh.alinti_metni}"
                              </blockquote>
                            )}

                            {serh.kisisel_not && (
                              <p className={`text-xs sm:text-[13px] leading-relaxed ${karanlik ? 'text-slate-200' : 'text-slate-800'}`}>
                                {serh.kisisel_not}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="space-y-3 pb-4">
                  <span className="text-[10.5px] font-bold uppercase tracking-widest text-slate-400 block">
                    OKUYUCU DEĞERLENDİRMELERİ ({aktifYorumlar.length})
                  </span>

                  <div className="space-y-2.5">
                    {aktifYorumlar.length === 0 ? (
                      <p className="text-xs text-slate-500 py-1">Henüz değerlendirme yapılmamış. İlk yorumu siz ekleyin.</p>
                    ) : (
                      aktifYorumlar.map((y) => (
                        <div
                          key={y.id}
                          className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                            karanlik ? 'bg-[#181C25] border-slate-800' : 'bg-white border-slate-200/80'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => setProfilModalId(y.user_id)}
                              className={`font-bold hover:underline underline-offset-2 ${karanlik ? 'text-white' : 'text-slate-900'}`}
                            >
                              {y.yazar_adi}
                            </button>
                            <div className="flex items-center gap-2 text-[10.5px] text-slate-400">
                              <span>{new Date(y.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}</span>
                              {kullanici?.id === y.user_id && (
                                <button onClick={() => yorumSil(y.id)} title="Sil" className="text-slate-400 hover:text-rose-500">
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                          <p className={`leading-relaxed ${karanlik ? 'text-slate-300' : 'text-slate-700'}`}>{y.yorum}</p>
                        </div>
                      ))
                    )}
                  </div>

                  {kullanici ? (
                    <form onSubmit={yorumEkle} className="flex gap-2 pt-2">
                      <input
                        type="text"
                        value={yeniYorum}
                        onChange={(e) => setYeniYorum(e.target.value)}
                        placeholder="Analiz hakkında görüşünüzü paylaşın..."
                        className={`flex-1 px-3.5 py-2.5 text-xs border rounded-xl focus:outline-none ${
                          karanlik
                            ? 'bg-[#181C25] border-slate-700 text-slate-100 focus:border-amber-400'
                            : 'bg-white border-slate-200 text-slate-900 focus:border-slate-900'
                        }`}
                      />
                      <button
                        type="submit"
                        disabled={yorumGonderiliyor || !yeniYorum.trim()}
                        className={`px-4 py-2.5 text-xs font-bold rounded-xl transition disabled:opacity-40 ${
                          karanlik ? 'bg-amber-400 text-slate-950 hover:bg-amber-300' : 'bg-slate-900 text-white hover:bg-slate-800'
                        }`}
                      >
                        Gönder
                      </button>
                    </form>
                  ) : (
                    <button
                      onClick={() => setAuthModal(true)}
                      className="text-xs text-slate-400 hover:text-amber-400 underline underline-offset-4"
                    >
                      Yorum yapmak ve beğenmek için giriş yapın.
                    </button>
                  )}
                </div>

                {detay.kaynak_url && (
                  <div className={`pt-4 border-t flex justify-end ${karanlik ? 'border-slate-800' : 'border-slate-200'}`}>
                    <a
                      href={detay.kaynak_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-4 ${
                        karanlik ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-950'
                      }`}
                    >
                      <span>Orijinal Kaynak</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>
      )}

      <KullaniciProfilModal
        acik={Boolean(profilModalId)}
        kapat={() => setProfilModalId(null)}
        supabase={supabase}
        hedefUserId={profilModalId}
        mevcutKullanici={kullanici}
        takipEdilenIdler={takipEdilenIdler}
        takipSayilari={takipSayilari}
        uzmanTakipDegistir={uzmanTakipDegistir}
        haberiAc={(h) => haberiAc(h, 'analiz')}
        serhKaldir={serhYayindanKaldir}
        profilSec={(id) => setProfilModalId(id)}
        profilDuzenle={() => setProfilMerkeziAcik(true)}
        koyuTema={karanlik}
      />

      {!supabaseYapilandirildi && (
        <div className="fixed bottom-3 left-1/2 z-[90] w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-center text-[11px] font-semibold text-amber-900 shadow-lg">
          Supabase bağlantısı yapılandırılmamış. .env.local içinde NEXT_PUBLIC_SUPABASE_URL ve
          NEXT_PUBLIC_SUPABASE_ANON_KEY tanımlanmalı.
        </div>
      )}

      <ProfilMerkeziModal
        acik={profilMerkeziAcik}
        kapat={() => setProfilMerkeziAcik(false)}
        supabase={supabase}
        kullanici={kullanici}
        profil={kullaniciProfil}
        setProfil={setKullaniciProfil}
        kayitlar={Object.values(kayitlarMap).filter((k) => k.kayitli)}
        setKayitlar={(updater) => {
          setKayitlarMap((prev) => {
            const mevcutListe = Object.values(prev).filter((k) => k.kayitli);
            const yeniListe = typeof updater === 'function' ? updater(mevcutListe) : updater;
            const guncelMap = { ...prev };
            yeniListe.forEach((item) => {
              if (item.haber_id && guncelMap[item.haber_id]) {
                guncelMap[item.haber_id] = { ...guncelMap[item.haber_id], ...item };
              }
            });
            return guncelMap;
          });
        }}
        haberler={[...haberler, ...arsivHaberler]}
        haberiAc={(h) => haberiAc(h, 'analiz')}
        dosyaSentezCalistir={(klasor) => {
          setDosyamKlasorFiltre(klasor);
          dosyaSenteziUret(klasor);
        }}
        sentezYukleniyor={sentezYukleniyor}
        sentezSonucu={
          dosyaSentezRaporu
            ? `${dosyaSentezRaporu.rapor_basligi}\n\n${dosyaSentezRaporu.ana_tez}\n\n${dosyaSentezRaporu.sonuc_ve_ongoru || ''}`
            : ''
        }
        koyuTema={karanlik}
        takipEdilenIdler={takipEdilenIdler}
        takipSayilari={takipSayilari}
        uzmanTakipDegistir={uzmanTakipDegistir}
        serhYayindanKaldir={serhYayindanKaldir}
      />
    </div>
  );
}
