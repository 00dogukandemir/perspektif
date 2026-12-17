'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  UserCheck,
  GraduationCap,
  Building2,
  Bookmark,
  Folder,
  Sparkles,
  Trash2,
  ExternalLink,
  Check,
  MessageSquare,
  Award,
  EyeOff,
  ArrowLeft,
  Calendar,
  Heart,
  BadgeCheck,
  Pencil,
  UserPlus,
  Camera,
  AtSign,
  BookOpen,
  Bell,
  Search,
  FolderPlus,
} from 'lucide-react';
import { KONULAR } from '../lib/konular';

export const MESLEK_SECENEKLERI = [
  'Akademisyen',
  'Öğrenci',
  'Diplomat / Kamu Görevlisi',
  'Gazeteci / Yazar',
  'Araştırmacı / Analist',
  'Hukukçu',
  'Özel Sektör / Finans',
  'Diğer',
];

export const MESLEK_UNVAN_HARITASI = {
  Akademisyen: ['Prof. Dr.', 'Doç. Dr.', 'Dr. Öğr. Üyesi', 'Öğr. Gör.', 'Arş. Gör.'],
  Öğrenci: ['Lisans Öğrencisi', 'Yüksek Lisans Öğrencisi', 'Doktora Adayı'],
  'Diplomat / Kamu Görevlisi': ['Büyükelçi (E)', 'Diplomat', 'Uzman / Müşavir', 'Kamu Yöneticisi'],
  'Gazeteci / Yazar': ['Köşe Yazarı', 'Dış Haberler Editörü', 'Muhabir', 'Araştırmacı Gazeteci'],
  'Araştırmacı / Analist': ['Kıdemli Analist', 'Araştırma Direktörü', 'Politika Analisti', 'Araştırmacı'],
  Hukukçu: ['Avukat', 'Uluslararası Hukuk Uzmanı', 'Hakim / Savcı (E)'],
  'Özel Sektör / Finans': ['Ekonomist', 'Strateji Direktörü', 'Yönetici', 'Danışman'],
  Diğer: ['Araştırmacı', 'Okuyucu'],
};

export const UZMANLIK_ETIKETLERI = [
  'Dış Politika',
  'Ortadoğu & Avrasya',
  'Uluslararası İlişkiler',
  'Güvenlik & Savunma',
  'Ekonomi & Finans',
  'Enerji & Koridorlar',
  'Avrupa Birliği',
  'Siyaset Bilimi',
  'Uluslararası Hukuk',
];

export const AKADEMIK_UNVANLAR = ['Prof. Dr.', 'Doç. Dr.', 'Dr. Öğr. Üyesi', 'Öğr. Gör.', 'Arş. Gör.'];

export function akademisyenMiKontrol(profil) {
  if (!profil) return false;
  if (profil.meslek === 'Akademisyen') return true;
  return AKADEMIK_UNVANLAR.includes(profil.unvan);
}

/** Uzman şerhi yayınlayabilir mi? Akademik kimlik + yönetici onayı gerekir. */
export function onayliUzmanMi(profil) {
  return akademisyenMiKontrol(profil) && Boolean(profil?.onayli);
}

/** Profilde tek tek gizlenebilen bölümler. Gizli = başkaları göremez. */
export const GIZLILIK_ALANLARI = [
  { id: 'avatar', ad: 'Profil fotoğrafı' },
  { id: 'bio', ad: 'Kısa bio' },
  { id: 'meslek', ad: 'Meslek ve unvan' },
  { id: 'kurum', ad: 'Kurum' },
  { id: 'uzmanliklar', ad: 'Uzmanlık alanları' },
  { id: 'katilim', ad: 'Katılım tarihi' },
  { id: 'gonderiler', ad: 'Gönderiler' },
  { id: 'serhler', ad: 'Uzman şerhleri' },
  { id: 'yorumlar', ad: 'Değerlendirmeler' },
  { id: 'begeniler', ad: 'Beğeniler' },
  { id: 'takipciler', ad: 'Takipçiler' },
  { id: 'takip', ad: 'Takip listesi' },
  { id: 'makaleler', ad: 'Okuma makaleleri' },
  { id: 'alintilar', ad: 'Paylaşılan alıntılar' },
];

/** Bir bölümün başka kullanıcılara gizli olup olmadığını söyler. */
export function alanGizliMi(profil, alan) {
  const ayar = profil?.gizlilik;
  if (!ayar || typeof ayar !== 'object') return false;
  return ayar[alan] === true;
}

/** Seçilen mesleğe ait geçerli unvanlar. */
export function meslekUnvanlari(meslek) {
  return MESLEK_UNVAN_HARITASI[meslek] || [];
}

/** Unvan gerçekten o mesleğe ait mi? (Öğrenci + Arş. Gör. gibi tutarsızlıkları yakalar.) */
export function unvanMeslegeUygunMu(meslek, unvan) {
  if (!unvan) return true;
  const izinli = meslekUnvanlari(meslek);
  if (izinli.length === 0) return false;
  return izinli.includes(unvan);
}

/** Kayıtlı profildeki tutarsız unvanı mesleğe uygun hale getirir. */
export function profiliNormallestir(profil) {
  if (!profil) return profil;
  if (unvanMeslegeUygunMu(profil.meslek, profil.unvan)) return profil;
  const izinli = meslekUnvanlari(profil.meslek);
  return { ...profil, unvan: izinli[0] || '' };
}

export function AkademikKimlikFormu({
  meslek,
  setMeslek,
  unvan,
  setUnvan,
  kurum,
  setKurum,
  uzmanliklar,
  setUzmanliklar,
  koyuTema = true,
}) {
  const gecerliUnvanlar = useMemo(() => {
    if (!meslek) return [];
    return MESLEK_UNVAN_HARITASI[meslek] || ['Okuyucu'];
  }, [meslek]);

  // Kayıttan gelen unvan o mesleğe ait değilse (ör. Öğrenci + Arş. Gör.) düzelt.
  useEffect(() => {
    if (meslek && unvan && !gecerliUnvanlar.includes(unvan)) {
      setUnvan(gecerliUnvanlar[0] || '');
    }
  }, [meslek, unvan, gecerliUnvanlar, setUnvan]);

  function meslekDegisti(yeniMeslek) {
    setMeslek(yeniMeslek);
    const izinli = MESLEK_UNVAN_HARITASI[yeniMeslek] || [];
    if (!izinli.includes(unvan)) {
      setUnvan(izinli[0] || '');
    }
  }

  function etiketDegistir(etiket) {
    if (uzmanliklar.includes(etiket)) {
      setUzmanliklar(uzmanliklar.filter((e) => e !== etiket));
    } else if (uzmanliklar.length < 4) {
      setUzmanliklar([...uzmanliklar, etiket]);
    }
  }

  const inputClass = `w-full min-h-10 rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/10 ${
    koyuTema
      ? 'bg-[#0B1018] border-slate-700 text-white'
      : 'bg-slate-50 border-slate-200 text-slate-900'
  }`;

  return (
    <div className="space-y-3 pt-1">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-[11px] font-semibold text-slate-400">Meslek / Rol</label>
          <select
            value={meslek}
            onChange={(e) => meslekDegisti(e.target.value)}
            className={inputClass}
          >
            <option value="">Seçiniz...</option>
            {MESLEK_SECENEKLERI.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs2 font-semibold text-slate-400 mb-1">Unvan / Derece</label>
          <select
            value={unvan}
            onChange={(e) => setUnvan(e.target.value)}
            disabled={!meslek}
            className={`${inputClass} disabled:opacity-50`}
          >
            <option value="">{meslek ? 'Seçiniz...' : 'Önce meslek seçin'}</option>
            {gecerliUnvanlar.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs2 font-semibold text-slate-400 mb-1">
          Üniversite / Kurum (İsteğe bağlı)
        </label>
        <input
          type="text"
          value={kurum}
          onChange={(e) => setKurum(e.target.value)}
          placeholder="Örn: Kırklareli Üniversitesi, Dışişleri Bakanlığı..."
          className={inputClass}
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-[11px] font-semibold text-slate-400">
            Uzmanlık & İlgi Alanları (En fazla 4)
          </label>
          <span className="text-2xs text-slate-500">{uzmanliklar.length}/4</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {UZMANLIK_ETIKETLERI.map((etiket) => {
            const secili = uzmanliklar.includes(etiket);
            return (
              <button
                key={etiket}
                type="button"
                onClick={() => etiketDegistir(etiket)}
                className={`rounded-full border px-3 py-1.5 text-[10px] font-semibold transition ${
                  secili
                    ? 'bg-amber-400 text-slate-950 border-amber-400'
                    : koyuTema
                    ? 'bg-[#12151C] text-slate-300 border-slate-700 hover:border-slate-500'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400'
                }`}
              >
                {secili ? `✓ ${etiket}` : `+ ${etiket}`}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function profilSlug(ad) {
  return (
    (ad || 'okuyucu')
      .replace(/İ/g, 'i')
      .replace(/I/g, 'i')
      .replace(/[ıİ]/g, 'i')
      .replace(/ş/gi, 's')
      .replace(/ğ/gi, 'g')
      .replace(/ü/gi, 'u')
      .replace(/ö/gi, 'o')
      .replace(/ç/gi, 'c')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 24) || 'okuyucu'
  );
}

function profilBasHarfleri(ad) {
  return (ad || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p.at(0))
    .join('')
    .toLocaleUpperCase('tr-TR');
}

function uzunTarih(deger) {
  if (!deger) return '';
  const t = new Date(deger);
  if (Number.isNaN(t.getTime())) return '';
  return t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
}

function goreliZaman(deger) {
  if (!deger) return '';
  const t = new Date(deger);
  if (Number.isNaN(t.getTime())) return '';
  const dk = Math.floor((Date.now() - t.getTime()) / 60000);
  if (dk < 1) return 'şimdi';
  if (dk < 60) return `${dk} dk`;
  const saat = Math.floor(dk / 60);
  if (saat < 24) return `${saat} sa`;
  const gun = Math.floor(saat / 24);
  if (gun < 7) return `${gun} g`;
  return t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

/**
 * Profilde gösterilecek kullanıcı adı: gerçek handle varsa o, yoksa
 * isimden türetilen eski görünüm korunur (alan boşsa arayüz bozulmasın).
 */
export function profilKullaniciAdi(profil, adSoyad) {
  const kayitli = (profil?.handle || '').trim();
  return `@${kayitli || profilSlug(profil?.ad_soyad || adSoyad)}`;
}

function ProfilAvatar({ ad, url, boyut = 'md', koyuTema, halka = true }) {
  const boyutlar = {
    sm: 'w-9 h-9 text-xs2',
    md: 'w-12 h-12 text-sm',
    lg: 'w-24 h-24 sm:w-28 sm:h-28 text-2xl',
  };
  const halkaSinifi = halka
    ? koyuTema
      ? 'ring-4 ring-[#0B0E14]'
      : 'ring-4 ring-white'
    : '';

  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={url}
        alt={ad ? `${ad} avatarı` : 'Profil avatarı'}
        loading="lazy"
        className={`${boyutlar[boyut]} shrink-0 rounded-full object-cover bg-slate-800 ${halkaSinifi}`}
      />
    );
  }

  return (
    <div
      className={`${boyutlar[boyut]} shrink-0 rounded-full flex items-center justify-center font-black tracking-tight ${
        halka
          ? koyuTema
            ? 'bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 ring-4 ring-[#0B0E14]'
            : 'bg-gradient-to-br from-amber-400 to-amber-600 text-white ring-4 ring-white'
          : koyuTema
          ? 'bg-slate-800 text-slate-300'
          : 'bg-slate-200 text-slate-700'
      }`}
    >
      {profilBasHarfleri(ad)}
    </div>
  );
}

export function KullaniciProfilModal({
  acik,
  kapat,
  supabase,
  hedefUserId,
  mevcutKullanici,
  takipEdilenIdler = [],
  takipSayilari = {},
  takipIstekIdler = [],
  uzmanTakipDegistir,
  haberiAc,
  serhKaldir,
  koyuTema = true,
  profilSec,
  profilDuzenle,
  haberUstte = false,
  kayitlar = [],
  kayitlarMap = {},
}) {
  const [profilBilgi, setProfilBilgi] = useState(null);
  const [serhler, setSerhler] = useState([]);
  const [yorumlar, setYorumlar] = useState([]);
  const [sayilar, setSayilar] = useState({ serh: 0, yorum: 0, takipci: 0, takip: 0 });
  const [takipciListesi, setTakipciListesi] = useState([]);
  const [takipListesi, setTakipListesi] = useState([]);
  const [takipciArama, setTakipciArama] = useState('');
  const [takipciIslemde, setTakipciIslemde] = useState(null);
  const [takipAkisi, setTakipAkisi] = useState([]);
  const [takipAkisiYukleniyor, setTakipAkisiYukleniyor] = useState(false);
  const [sekme, setSekme] = useState('gonderiler');
  const [icerikFiltresi, setIcerikFiltresi] = useState('gonderiler');
  const [yukleniyor, setYukleniyor] = useState(false);
  const [begenilenHaberler, setBegenilenHaberler] = useState([]);
  const [makaleKayitlari, setMakaleKayitlari] = useState([]);
  const [paylasilanAlintilar, setPaylasilanAlintilar] = useState([]);
  const [haberKlasorleri, setHaberKlasorleri] = useState([]);
  const [klasorAlintilari, setKlasorAlintilari] = useState([]);
  const [yeniHaberKlasoru, setYeniHaberKlasoru] = useState('');
  const [klasorHatasi, setKlasorHatasi] = useState('');
  const [klasorOlusturuluyor, setKlasorOlusturuluyor] = useState(false);

  useEffect(() => {
    if (!acik) return;
    const tusDinle = (e) => {
      if (e.key === 'Escape') kapat();
    };
    const eskiTasma = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', tusDinle);
    return () => {
      document.body.style.overflow = eskiTasma;
      document.removeEventListener('keydown', tusDinle);
    };
  }, [acik, kapat]);

  useEffect(() => {
    if (!acik || !hedefUserId || mevcutKullanici?.id !== hedefUserId) return;
    let iptal = false;
    setTakipAkisiYukleniyor(true);
    (async () => {
      try {
        const { data: oturum } = await supabase.auth.getSession();
        const token = oturum?.session?.access_token;
        if (!token) return;
        const res = await fetch('/api/takip/akis', {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        const veri = await res.json().catch(() => ({}));
        if (!iptal && res.ok) setTakipAkisi(Array.isArray(veri.akis) ? veri.akis : []);
      } catch {
        if (!iptal) setTakipAkisi([]);
      } finally {
        if (!iptal) setTakipAkisiYukleniyor(false);
      }
    })();
    return () => { iptal = true; };
  }, [acik, hedefUserId, mevcutKullanici?.id, supabase]);

  useEffect(() => {
    if (!acik || !hedefUserId) return;
    let iptal = false;
    (async () => {
      try {
        const response = await fetch(`/api/profil-alintilari?userId=${encodeURIComponent(hedefUserId)}`, { cache: 'no-store' });
        const result = await response.json().catch(() => ({}));
        if (!iptal && response.ok) setPaylasilanAlintilar(result.alintilar || []);
      } catch {
        if (!iptal) setPaylasilanAlintilar([]);
      }
    })();
    return () => { iptal = true; };
  }, [acik, hedefUserId]);

  useEffect(() => {
    if (!acik || !hedefUserId) return;
    let iptal = false;
    setSekme('gonderiler');
    setIcerikFiltresi('gonderiler');
    setYukleniyor(true);
    setProfilBilgi(null);
    setSerhler([]);
    setYorumlar([]);
    setTakipciListesi([]);
    setTakipListesi([]);
    setBegenilenHaberler([]);
    setMakaleKayitlari([]);
    setPaylasilanAlintilar([]);
    setHaberKlasorleri([]);
    setKlasorAlintilari([]);

    async function profilDetayYukle() {
      try {
        const [
          { data: pData },
          { data: sHam, count: sCount },
          { data: yData, count: yCount },
          { data: takipciBag, count: takipciCount },
          { data: takipBag, count: takipCount },
        ] = await Promise.all([
          supabase.from('profiller_herkese_acik').select('*').eq('id', hedefUserId).maybeSingle(),
          // Yayınlanmış şerhler sunucu rotasından: kişisel not yanıta girmez.
          fetch(`/api/serhler?userId=${encodeURIComponent(hedefUserId)}`, {
            cache: 'no-store',
          })
            .then((res) => (res.ok ? res.json() : { serhler: [] }))
            .catch(() => ({ serhler: [] }))
            .then((sonuc) => {
              const liste = sonuc?.serhler || [];
              return { data: liste, count: liste.length };
            }),
          supabase
            .from('haber_yorumlari')
            .select(
              'id, haber_id, yorum, yazar_adi, created_at, haberler(id, baslik, kategori, net_bilgi, created_at)',
              { count: 'exact' }
            )
            .eq('user_id', hedefUserId)
            .order('created_at', { ascending: false })
            .limit(40),
          supabase
            .from('takip_iliskileri')
            .select('takip_eden_id', { count: 'exact' })
            .eq('takip_edilen_id', hedefUserId)
            .limit(100),
          supabase
            .from('takip_iliskileri')
            .select('takip_edilen_id', { count: 'exact' })
            .eq('takip_eden_id', hedefUserId)
            .limit(40),
        ]);

        if (iptal) return;

        const sData = sHam || [];

        const yedekAd = sData?.[0]?.yazar_adi || yData?.[0]?.yazar_adi || 'PERSPEKTİF Okuyucusu';
        setProfilBilgi(
          pData || {
            id: hedefUserId,
            ad_soyad: yedekAd,
            meslek: '',
            unvan: sData?.[0]?.yazar_unvan || '',
            kurum: '',
            uzmanlik_alanlari: [],
          }
        );
        setSerhler(sData || []);
        setYorumlar(yData || []);
        setSayilar({
          serh: sCount ?? (sData || []).length,
          yorum: yCount ?? (yData || []).length,
          takipci: takipciCount ?? (takipciBag || []).length,
          takip: takipCount ?? (takipBag || []).length,
        });

        // Beğenilen haberler
        try {
          const { data: bData } = await supabase
            .from('haber_begenileri')
            .select('haber_id')
            .eq('user_id', hedefUserId);
          const begenilenIds = (bData || []).map((b) => b.haber_id).filter(Boolean);
          if (begenilenIds.length > 0) {
            const { data: begenilenHaberVerisi } = await supabase
              .from('haberler')
              .select('id, baslik, kategori, net_bilgi, created_at')
              .in('id', begenilenIds)
              .limit(40);
            if (!iptal) setBegenilenHaberler(begenilenHaberVerisi || []);
          }
        } catch {
          // Beğeniler yüklenemezse sekme boş kalır.
        }

        // Kişisel klasörler gizlidir. Yalnızca profil sahibi kendi
        // klasörlerini okur; başka kullanıcıların klasörleri hiç sorgulanmaz.
        if (mevcutKullanici?.id === hedefUserId) {
          try {
            const { data: kData } = await supabase
              .from('haber_klasorleri')
              .select('id, ad')
              .eq('user_id', hedefUserId)
              .order('ad');
            // Alıntılar kişisel kayıt API'sinden alınır; tabloya tarayıcıdan
            // doğrudan SELECT izni varsayılmaz.
            let aData = [];
            try {
              const { data: oturum } = await supabase.auth.getSession();
              const token = oturum?.session?.access_token;
              if (token) {
                const yanit = await fetch('/api/kayitlarim', {
                  headers: { Authorization: `Bearer ${token}` },
                  cache: 'no-store',
                });
                const sonuc = await yanit.json().catch(() => ({}));
                if (yanit.ok) aData = sonuc.alintilar || [];
              }
            } catch (error) {
              console.error('Kişisel alıntı klasörleri yüklenemedi:', error);
            }
            const birlesik = new Map((kData || []).map((k) => [k.ad, k]));
            (aData || []).forEach((a) => {
              const ad = String(a.klasor || '').trim();
              if (ad && !birlesik.has(ad)) birlesik.set(ad, { id: `alinti-klasoru-${ad}`, ad, alintiKlasoru: true });
            });
            if (!iptal) {
              setHaberKlasorleri(Array.from(birlesik.values()).sort((x, y) => x.ad.localeCompare(y.ad, 'tr')));
              setKlasorAlintilari(aData);
            }
          } catch {
            // Klasörler yüklenemezse sekme boş kalır.
          }
        }

        // Okuma Zamanı'ndan profile eklenen makaleler.
        // RLS yalnızca kendi kayıtlarını okumaya izin verir.
        if (mevcutKullanici?.id === hedefUserId) {
          try {
            const { data: mData } = await supabase
              .from('makale_kayitlari')
              .select('id, title, url, pdf_url, authors, year, journal, kategori, not_metni, citation_count, created_at')
              .eq('user_id', hedefUserId)
              .order('created_at', { ascending: false })
              .limit(60);
            if (!iptal) setMakaleKayitlari(mData || []);
          } catch {
            // Makale kayıtları yüklenemezse sekme boş kalır.
          }
        }

        const kisiIdleri = Array.from(
          new Set([
            ...(takipciBag || []).map((b) => b.takip_eden_id),
            ...(takipBag || []).map((b) => b.takip_edilen_id),
          ])
        );
        let kisiMap = new Map();
        if (kisiIdleri.length > 0) {
          const { data: kisiData } = await supabase
            .from('profiller_herkese_acik')
            .select('id, ad_soyad, unvan, kurum, meslek, uzmanlik_alanlari, handle, avatar_url')
            .in('id', kisiIdleri);
          kisiMap = new Map((kisiData || []).map((k) => [k.id, k]));
        }
        if (iptal) return;
        setTakipciListesi(
          (takipciBag || []).map((b) => ({
            id: b.takip_eden_id,
            ...(kisiMap.get(b.takip_eden_id) || { ad_soyad: 'PERSPEKTİF Okuyucusu' }),
          }))
        );
        setTakipListesi(
          (takipBag || []).map((b) => ({
            id: b.takip_edilen_id,
            ...(kisiMap.get(b.takip_edilen_id) || { ad_soyad: 'PERSPEKTİF Okuyucusu' }),
          }))
        );
      } catch (e) {
        console.error(e);
      }
      if (!iptal) setYukleniyor(false);
    }

    profilDetayYukle();
    return () => {
      iptal = true;
    };
  }, [acik, hedefUserId, supabase]);

  const etkinlik = useMemo(() => {
    const kayitlar = [
      ...serhler.map((s) => ({ tip: 'serh', anahtar: `s-${s.id}`, tarih: s.updated_at, veri: s })),
      ...yorumlar.map((y) => ({ tip: 'yorum', anahtar: `y-${y.id}`, tarih: y.created_at, veri: y })),
    ];
    return kayitlar.sort((a, b) => new Date(b.tarih || 0) - new Date(a.tarih || 0));
  }, [serhler, yorumlar]);

  if (!acik || !hedefUserId) return null;

  const takipEdiyor = takipEdilenIdler.includes(hedefUserId);
  const takipIstegiGonderildi = takipIstekIdler.includes(hedefUserId);
  const kendisiMi = mevcutKullanici?.id === hedefUserId;
  const akademisyen = akademisyenMiKontrol(profilBilgi);
  const adSoyad = profilBilgi?.ad_soyad || 'PERSPEKTİF Okuyucusu';
  const kullaniciAdi = profilKullaniciAdi(profilBilgi, adSoyad);
  // Kullanıcı kendi profilinde her şeyi görür; gizlilik yalnızca başkalarına uygulanır.
  const gizli = (alan) => !kendisiMi && alanGizliMi(profilBilgi, alan);
  const profilGizli = Boolean(profilBilgi?.gizli_profil) && !kendisiMi && !takipEdiyor;
  const avatarAdresi = gizli('avatar') ? null : profilBilgi?.avatar_url || null;

  const takipciSayisi = sayilar.takipci ?? takipSayilari[hedefUserId] ?? 0;
  const katilim = gizli('katilim') ? '' : uzunTarih(profilBilgi?.created_at);
  const uzmanliklar =
    !gizli('uzmanliklar') && Array.isArray(profilBilgi?.uzmanlik_alanlari)
      ? profilBilgi.uzmanlik_alanlari
      : [];

  const zemin = koyuTema ? 'bg-[#0B0E14] text-slate-100' : 'bg-[#F6F6F4] text-slate-900';
  const cizgi = koyuTema ? 'border-slate-800' : 'border-slate-200';
  const kart = koyuTema ? 'bg-[#12151C] border-slate-800' : 'bg-white border-slate-200';
  const ikincilMetin = koyuTema ? 'text-slate-400' : 'text-slate-500';
  const sekmeler = [
    ...(gizli('gonderiler') ? [] : [{ id: 'gonderiler', ad: 'İçerikler', sayi: etkinlik.length + begenilenHaberler.length }]),
    ...(kendisiMi ? [{ id: 'klasorler', ad: 'Klasörler', sayi: haberKlasorleri.length }] : []),
    ...(kendisiMi && !gizli('makaleler')
      ? [{ id: 'makaleler', ad: 'Okuma Makaleleri', sayi: makaleKayitlari.length }]
      : []),
    ...(paylasilanAlintilar.length > 0 && !gizli('alintilar') ? [{ id: 'alintilar', ad: 'Alıntılar', sayi: paylasilanAlintilar.length }] : []),
    ...(kendisiMi ? [{ id: 'takipAkisi', ad: 'Takip Akışı', sayi: takipAkisi.length }] : []),
    ...(onayliUzmanMi(profilBilgi) && !gizli('serhler')
      ? [{ id: 'serhler', ad: 'Uzman Şerhleri', sayi: sayilar.serh }]
      : []),
  ];

  // Tamamen gizli profil: sahibi dışında kimse içeriği görmez.
  if (profilGizli) {
    return (
      <div className={`fixed inset-0 ${haberUstte ? 'z-[40]' : 'z-[60]'} flex justify-center ${zemin}`}>
        <div className={`w-full max-w-5xl h-full flex flex-col border-x ${cizgi}`}>
          <div
            className={`h-12 shrink-0 flex items-center gap-4 px-3 sm:px-4 border-b ${
              koyuTema ? 'bg-[#0B0E14]/90 border-slate-800' : 'bg-white/90 border-slate-200'
            }`}
          >
            <button
              type="button"
              onClick={kapat}
              aria-label="Profili kapat"
              className={`p-2 rounded-full transition ${
                koyuTema ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-700'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <p className="text-sm font-black truncate">{adSoyad}</p>
            <button
              type="button"
              onClick={kapat}
              aria-label="Kapat"
              className={`ml-auto p-2 rounded-full transition ${
                koyuTema ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-700'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 grid place-items-center p-6">
            <div className={`max-w-sm text-center space-y-2 p-6 rounded-2xl border ${kart}`}>
              <EyeOff className="w-8 h-8 mx-auto text-amber-500" />
              <p className="text-sm font-bold">Bu profil gizli</p>
              <p className={`text-xs leading-relaxed ${ikincilMetin}`}>
                Bu kullanıcı profilini gizli tutuyor. Profil içeriklerini görmek için takip isteği gönderebilirsiniz.
              </p>
              {!kendisiMi && uzmanTakipDegistir && (
                <button type="button" onClick={() => uzmanTakipDegistir(hedefUserId)}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold ${takipIstegiGonderildi ? 'border border-rose-400/60 text-rose-400 hover:bg-rose-400/10' : 'bg-amber-400 text-slate-950 hover:bg-amber-300'}`}>
                  <UserPlus className="w-3.5 h-3.5" />
                  {takipIstegiGonderildi ? 'İsteği Geri Çek' : 'Takip İsteği Gönder'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  function habereGit(haber) {
    if (!haber) return;
    // Profil modalını kapatma: haber üstte açılır, geri gelindiğinde
    // profil ve mevcut kaydırma konumu aynen altta kalır.
    haberiAc(haber);
  }

  async function takipciyiKaldir(kisi) {
    if (!kendisiMi || !kisi?.id || takipciIslemde) return;
    const onay = window.confirm(`${kisi.ad_soyad || 'Bu kullanıcı'} takipçilerinizden kaldırılsın mı? Kullanıcı daha sonra yeniden takip isteği gönderebilir.`);
    if (!onay) return;
    setTakipciIslemde(kisi.id);
    try {
      const { data: oturum } = await supabase.auth.getSession();
      const token = oturum?.session?.access_token;
      if (!token) throw new Error('Oturum bulunamadı. Yeniden giriş yapın.');
      const res = await fetch('/api/takip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ hedefUserId: kisi.id, takipciKaldir: true }),
      });
      const sonuc = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(sonuc.error || 'Takipçi kaldırılamadı.');
      setTakipciListesi((onceki) => onceki.filter((x) => x.id !== kisi.id));
      setSayilar((onceki) => ({ ...onceki, takipci: Math.max(0, (onceki.takipci || 0) - 1) }));
    } catch (err) {
      window.alert(err?.message || 'Takipçi kaldırılamadı.');
    } finally {
      setTakipciIslemde(null);
    }
  }

  function kisiSatiri(kisi) {
    const takip = takipEdilenIdler.includes(kisi.id);
    const ben = mevcutKullanici?.id === kisi.id;
    return (
      <div
        key={kisi.id}
        className={`flex items-center gap-3 p-3 rounded-xl border transition ${kart} ${
          koyuTema ? 'hover:border-slate-700' : 'hover:border-slate-300'
        }`}
      >
        <button
          type="button"
          onClick={() => profilSec?.(kisi.id)}
          className="flex items-center gap-3 flex-1 min-w-0 text-left"
        >
          <ProfilAvatar ad={kisi.ad_soyad} url={kisi.avatar_url} boyut="sm" koyuTema={koyuTema} halka={false} />
          <div className="min-w-0">
            <p className="text-xs font-bold truncate">{kisi.ad_soyad}</p>
            <p className={`text-2xs truncate ${ikincilMetin}`}>
              {[kisi.unvan, kisi.kurum].filter(Boolean).join(' • ') || 'Okuyucu'}
            </p>
          </div>
        </button>
        {kendisiMi && sekme === 'takipciler' ? (
          <button
            type="button"
            disabled={takipciIslemde === kisi.id}
            onClick={() => takipciyiKaldir(kisi)}
            className="shrink-0 px-3 py-1 rounded-full text-2xs font-bold border border-rose-500/40 text-rose-400 hover:bg-rose-500/10 transition disabled:opacity-50"
            title="Takipçilerimden kaldır"
          >
            {takipciIslemde === kisi.id ? 'Kaldırılıyor…' : 'Kaldır'}
          </button>
        ) : !ben && uzmanTakipDegistir && (
          <button
            type="button"
            onClick={() => uzmanTakipDegistir(kisi.id)}
            className={`shrink-0 px-3 py-1 rounded-full text-2xs font-bold border transition ${
              takip
                ? koyuTema
                  ? 'border-slate-700 text-slate-300 hover:border-rose-400/60 hover:text-rose-300'
                  : 'border-slate-300 text-slate-600 hover:border-rose-400 hover:text-rose-600'
                : 'bg-amber-400 border-amber-400 text-slate-950 hover:bg-amber-300'
            }`}
          >
            {takip ? 'Takibi Bırak' : '+ Takip Et'}
          </button>
        )}
      </div>
    );
  }

  function serhKarti(serh) {
    return (
      <article
        key={`s-${serh.id}`}
        onClick={() => habereGit(serh.haberler)}
        className={`p-4 rounded-xl border cursor-pointer transition space-y-2.5 ${kart} ${
          koyuTema ? 'hover:border-amber-400/40' : 'hover:border-amber-400/70'
        }`}
      >
        <div className="flex items-start gap-3">
          <ProfilAvatar ad={serh.anonim ? 'Anonim Uzman' : adSoyad} url={serh.anonim ? null : avatarAdresi} boyut="sm" koyuTema={koyuTema} halka={false} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-1.5 text-xs">
              <span className="font-bold truncate">{serh.anonim ? 'Anonim Uzman' : adSoyad}</span>
              {!gizli('meslek') && !serh.anonim && profilBilgi?.unvan && (
                <span className={`truncate ${ikincilMetin}`}>· {profilBilgi.unvan}</span>
              )}
              {!serh.anonim && <span className={`truncate ${ikincilMetin}`}>{kullaniciAdi}</span>}
              <span className={ikincilMetin}>·</span>
              <span className={ikincilMetin}>{goreliZaman(serh.updated_at)}</span>
            </div>
            <span className="inline-flex items-center gap-1 mt-1 text-2xs font-bold uppercase tracking-wider text-amber-500">
              <Award className="w-3 h-3" />
              Uzman Şerhi
            </span>
          </div>
        </div>

        {serh.haberler?.baslik && (
          <p className={`text-xs2 font-bold flex items-center gap-1 ${koyuTema ? 'text-amber-400' : 'text-amber-600'}`}>
            <span className="truncate">{serh.haberler.baslik}</span>
            <ExternalLink className="w-3 h-3 shrink-0" />
          </p>
        )}

        {serh.alinti_metni && (
          <blockquote
            className={`pl-3 text-xs italic ${
              koyuTema
                ? 'border-l-2 border-amber-400/60 text-slate-300'
                : 'border-l-2 border-amber-500/60 text-slate-700'
            }`}
          >
            “{serh.alinti_metni}”
          </blockquote>
        )}

        {serh.kisisel_not && <p className="text-sm2 leading-relaxed">{serh.kisisel_not}</p>}

        <div className={`flex items-center justify-between pt-2 border-t text-2xs ${cizgi} ${ikincilMetin}`}>
          <span>{serh.haberler?.kategori || 'Analiz'}</span>
          <div className="flex items-center gap-3">
            {kendisiMi && serhKaldir && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  serhKaldir(serh);
                }}
                className="inline-flex items-center gap-1 font-semibold text-rose-400 hover:text-rose-300"
              >
                <EyeOff className="w-3 h-3" />
                <span>Yayından kaldır</span>
              </button>
            )}
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="w-3 h-3" />
              Haberi aç
            </span>
          </div>
        </div>
      </article>
    );
  }

  function yorumKarti(yorum) {
    return (
      <article
        key={`y-${yorum.id}`}
        onClick={() => habereGit(yorum.haberler)}
        className={`p-4 rounded-xl border cursor-pointer transition space-y-2 ${kart} ${
          koyuTema ? 'hover:border-slate-700' : 'hover:border-slate-300'
        }`}
      >
        <div className="flex items-start gap-3">
          <ProfilAvatar ad={adSoyad} url={avatarAdresi} boyut="sm" koyuTema={koyuTema} halka={false} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-1.5 text-xs">
              <span className="font-bold truncate">{adSoyad}</span>
              <span className={`truncate ${ikincilMetin}`}>{kullaniciAdi}</span>
              <span className={ikincilMetin}>·</span>
              <span className={ikincilMetin}>{goreliZaman(yorum.created_at)}</span>
            </div>
            <p className="text-sm2 leading-relaxed mt-1.5">{yorum.yorum}</p>
            {yorum.haberler?.baslik && (
              <p className={`mt-2 text-xs2 font-semibold flex items-center gap-1 ${koyuTema ? 'text-amber-400' : 'text-amber-600'}`}>
                <span className="truncate">↳ {yorum.haberler.baslik}</span>
              </p>
            )}
          </div>
        </div>
      </article>
    );
  }

  function begeniKarti(haber) {
    return (
      <article
        key={`b-${haber.id}`}
        onClick={() => habereGit(haber)}
        className={`p-4 rounded-xl border cursor-pointer transition space-y-2 ${kart} ${
          koyuTema ? 'hover:border-slate-700' : 'hover:border-slate-300'
        }`}
      >
        <div className="flex items-start gap-3">
          <Heart className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <p className={`text-xs2 font-bold uppercase tracking-wider ${ikincilMetin}`}>{haber.kategori || 'Analiz'}</p>
            <p className="text-sm2 font-semibold leading-snug mt-0.5">{haber.baslik}</p>
            {haber.net_bilgi && (
              <p className={`text-xs leading-relaxed mt-1.5 line-clamp-2 ${ikincilMetin}`}>
                {haber.net_bilgi}
              </p>
            )}
          </div>
        </div>
      </article>
    );
  }

  async function makaleKaydiSil(kayit) {
    const { error } = await supabase.from('makale_kayitlari').delete().eq('id', kayit.id);
    if (!error) setMakaleKayitlari((prev) => prev.filter((m) => m.id !== kayit.id));
  }

  function makaleKarti(makale) {
    const yazarlar = Array.isArray(makale.authors) ? makale.authors : [];
    return (
      <article
        key={`m-${makale.id}`}
        className={`p-4 rounded-xl border space-y-2 ${kart} ${
          koyuTema ? 'hover:border-amber-400/40' : 'hover:border-amber-400/70'
        }`}
      >
        <div className="flex items-start gap-3">
          <BookOpen className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1 space-y-1">
            <p className={`text-xs2 font-bold uppercase tracking-wider ${ikincilMetin}`}>
              {makale.kategori || 'Okuma'}
            </p>
            <a
              href={makale.url || makale.pdf_url || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="block text-sm2 font-semibold leading-snug hover:underline underline-offset-4"
            >
              {makale.title}
            </a>
            {(yazarlar.length > 0 || makale.journal || makale.year) && (
              <p className={`text-2xs ${ikincilMetin}`}>
                {yazarlar.join(', ')}
                {makale.journal ? ` · ${makale.journal}` : ''}
                {makale.year ? ` · ${makale.year}` : ''}
              </p>
            )}
            {makale.not_metni && (
              <p className="text-xs leading-relaxed pt-1">{makale.not_metni}</p>
            )}
          </div>
          {kendisiMi && (
            <button
              type="button"
              onClick={() => makaleKaydiSil(makale)}
              aria-label="Makaleyi profilden kaldır"
              className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-rose-400 transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </article>
    );
  }


  const gosterilecekler =
    sekme === 'serhler'
      ? serhler
      : sekme === 'makaleler'
      ? makaleKayitlari
      : sekme === 'alintilar'
      ? paylasilanAlintilar
      : sekme === 'gonderiler'
      ? (icerikFiltresi === 'begeniler' ? (gizli('begeniler') ? [] : begenilenHaberler) : etkinlik.filter((oge) => oge.tip === 'serh' ? !gizli('serhler') : !gizli('yorumlar')))
      : [];


  return (
    <div className={`fixed inset-0 ${haberUstte ? 'z-[40]' : 'z-[60]'} flex justify-center ${zemin}`}>
      <div className={`w-full max-w-5xl h-full flex flex-col border-x ${cizgi}`}>
        <div
          className={`h-12 shrink-0 flex items-center gap-4 px-3 sm:px-4 border-b backdrop-blur ${
            koyuTema ? 'bg-[#0B0E14]/90 border-slate-800' : 'bg-white/90 border-slate-200'
          }`}
        >
          <button
            type="button"
            onClick={kapat}
            aria-label="Profili kapat"
            className={`p-2 rounded-full transition ${
              koyuTema ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-700'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <p className="text-sm font-black leading-tight truncate">{adSoyad}</p>
            <p className={`text-2xs leading-tight ${ikincilMetin}`}>{etkinlik.length} gönderi</p>
          </div>
          <button
            type="button"
            onClick={kapat}
            aria-label="Kapat"
            className={`ml-auto p-2 rounded-full transition ${
              koyuTema ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-700'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="h-32 sm:h-44 relative bg-gradient-to-br from-slate-800 via-slate-900 to-slate-800 overflow-hidden">
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(135deg, rgba(255,255,255,0.35) 0 1px, transparent 1px 14px)',
              }}
            />
            <div className="absolute -bottom-10 -right-6 w-40 h-40 rounded-full bg-amber-400/20 blur-2xl" />
          </div>

          <div className="px-4 sm:px-6">
            <div className="relative z-10 flex items-end justify-between -mt-12 sm:-mt-14 mb-3">
              <ProfilAvatar ad={adSoyad} url={avatarAdresi} boyut="lg" koyuTema={koyuTema} />
              <div className="flex items-center gap-2 pb-1">
                {kendisiMi ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (profilDuzenle) profilDuzenle();
                      else kapat();
                    }}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold border transition ${
                      koyuTema
                        ? 'border-slate-600 text-slate-100 hover:bg-slate-800'
                        : 'border-slate-300 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Profili Düzenle
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => uzmanTakipDegistir?.(hedefUserId)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition ${
                      takipEdiyor || takipIstegiGonderildi
                        ? koyuTema
                          ? 'border border-slate-600 text-slate-200 hover:border-rose-400/70 hover:text-rose-300'
                          : 'border border-slate-300 text-slate-700 hover:border-rose-400 hover:text-rose-600'
                        : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                    }`}
                  >
                    {takipEdiyor ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                    {takipEdiyor ? 'Takip Ediliyor' : takipIstegiGonderildi ? 'İsteği Geri Çek' : 'Takip Et'}
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-1">
                <h2 style={{ fontFamily: 'Georgia, serif' }} className="text-xl sm:text-2xl font-bold leading-tight">
                  {adSoyad}
                </h2>
                {!gizli('meslek') && profilBilgi?.unvan && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-2xs font-bold bg-amber-400/15 text-amber-500 border border-amber-400/30">
                    <BadgeCheck className="w-3 h-3" />
                    {profilBilgi.unvan}
                  </span>
                )}
                {profilBilgi?.onayli && akademisyen && (
                  <span
                    title="Onaylı uzman"
                    className="inline-flex items-center gap-1 rounded-md bg-sky-500/15 px-2 py-0.5 text-2xs font-bold text-sky-500"
                  >
                    <BadgeCheck className="w-3.5 h-3.5" /> Onaylı Uzman
                  </span>
                )}
                {akademisyen && <GraduationCap className="w-4 h-4 text-amber-500" />}
              </div>
              <p className={`text-xs ${ikincilMetin}`}>{kullaniciAdi}</p>
              <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-xs pt-1 ${ikincilMetin}`}>
                {!gizli('meslek') && profilBilgi?.meslek && (
                  <span className="inline-flex items-center gap-1">
                    <GraduationCap className="w-3.5 h-3.5" />
                    {profilBilgi.meslek}
                  </span>
                )}
                {!gizli('kurum') && profilBilgi?.kurum && (
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5" />
                    {profilBilgi.kurum}
                  </span>
                )}
                {katilim && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {katilim}
                  </span>
                )}
              </div>
              {!gizli('bio') && profilBilgi?.bio && (
                <p className="text-sm2 leading-relaxed pt-2 max-w-2xl whitespace-pre-line">
                  {profilBilgi.bio}
                </p>
              )}
              {uzmanliklar.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {uzmanliklar.map((u) => (
                    <span
                      key={u}
                      className={`text-2xs font-semibold px-2 py-0.5 rounded-md ${
                        koyuTema ? 'bg-slate-800 text-slate-300' : 'bg-white border border-slate-200 text-slate-700'
                      }`}
                    >
                      #{u}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className={`flex flex-wrap items-center gap-x-5 gap-y-1 py-3 text-xs ${ikincilMetin}`}>
              {!gizli('takipciler') && (
                <button type="button" onClick={() => setSekme('takipciler')} className="hover:underline">
                  <b className={koyuTema ? 'text-slate-100' : 'text-slate-900'}>{takipciSayisi}</b> takipçi
                </button>
              )}
              {!gizli('takip') && (
                <button type="button" onClick={() => setSekme('takip')} className="hover:underline">
                  <b className={koyuTema ? 'text-slate-100' : 'text-slate-900'}>{sayilar.takip}</b> takip
                </button>
              )}
            </div>
          </div>

          <div
            className={`sticky top-0 z-10 flex overflow-x-auto border-y backdrop-blur ${
              koyuTema ? 'bg-[#0B0E14]/95 border-slate-800' : 'bg-white/95 border-slate-200'
            }`}
          >
            {sekmeler.map((s) => {
              const aktif = sekme === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSekme(s.id)}
                  className={`relative shrink-0 px-4 py-3 text-xs2 font-bold transition ${
                    aktif
                      ? koyuTema
                        ? 'text-white'
                        : 'text-slate-950'
                      : `${ikincilMetin} ${koyuTema ? 'hover:text-slate-200' : 'hover:text-slate-700'}`
                  }`}
                >
                  <span className="whitespace-nowrap">
                    {s.ad}
                    {s.sayi !== null && s.sayi > 0 && (
                      <span className={`ml-1.5 text-2xs font-semibold ${aktif ? 'text-amber-500' : ikincilMetin}`}>
                        {s.sayi}
                      </span>
                    )}
                  </span>
                  {aktif && <span className="absolute left-2 right-2 -bottom-px h-0.5 rounded-full bg-amber-400" />}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 px-4 sm:px-6 py-4">
            <div className="min-w-0 space-y-3 pb-10">
              {yukleniyor ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className={`h-32 rounded-xl border animate-pulse ${kart}`} />
                  ))}
                </div>
              ) : sekme === 'takipciler' || sekme === 'takip' ? (
                (() => {
                  const takipciSekmesi = sekme === 'takipciler';
                  const liste = takipciSekmesi
                    ? takipciListesi.filter((kisi) => {
                        const arama = takipciArama.trim().toLocaleLowerCase('tr-TR');
                        return !arama || `${kisi.ad_soyad || ''} ${kisi.handle || ''} ${kisi.unvan || ''} ${kisi.kurum || ''}`
                          .toLocaleLowerCase('tr-TR').includes(arama);
                      })
                    : takipListesi;
                  if (takipciSekmesi && kendisiMi) {
                    return (
                      <div className="space-y-3">
                        <div className="relative">
                          <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 ${ikincilMetin}`} />
                          <input
                            type="search"
                            value={takipciArama}
                            onChange={(e) => setTakipciArama(e.target.value)}
                            placeholder="Takipçilerimde ara…"
                            aria-label="Takipçilerimde ara"
                            className={`w-full pl-9 pr-3 py-2.5 rounded-xl border text-xs outline-none focus:border-amber-400 ${koyuTema ? 'bg-[#12151C] border-slate-800 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400'}`}
                          />
                        </div>
                        {liste.length === 0 ? (
                          <div className={`p-8 text-center text-xs rounded-xl border ${kart} ${ikincilMetin}`}>
                            {takipciListesi.length === 0 ? 'Henüz takipçiniz yok.' : 'Aramanızla eşleşen takipçi bulunamadı.'}
                          </div>
                        ) : <div className="space-y-2">{liste.map((kisi) => kisiSatiri(kisi))}</div>}
                      </div>
                    );
                  }
                  if (liste.length === 0) {
                    return (
                      <div className={`p-8 text-center text-xs rounded-xl border ${kart} ${koyuTema ? 'text-slate-400' : 'text-slate-500'}`}>
                        {takipciSekmesi
                          ? 'Bu profili henüz kimse takip etmiyor.'
                          : 'Bu profil henüz kimseyi takip etmiyor.'}
                      </div>
                    );
                  }
                  return <div className="space-y-2">{liste.map((kisi) => kisiSatiri(kisi))}</div>;
                })()
              ) : sekme === 'takipAkisi' ? (
                <div className="space-y-3">
                  <div className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${kart}`}>
                    <div>
                      <p className="text-xs font-bold">Takip ettiğin uzmanların akışı</p>
                      <p className={`text-2xs mt-0.5 ${ikincilMetin}`}>Yayınlanan uzman şerhleri burada listelenir.</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        setTakipAkisiYukleniyor(true);
                        try {
                          const { data: oturum } = await supabase.auth.getSession();
                          const token = oturum?.session?.access_token;
                          if (!token) throw new Error('Oturum bulunamadı.');
                          const res = await fetch('/api/takip/akis', {
                            headers: { Authorization: `Bearer ${token}` },
                            cache: 'no-store',
                          });
                          const veri = await res.json().catch(() => ({}));
                          if (!res.ok) throw new Error(veri.error || 'Akış yenilenemedi.');
                          setTakipAkisi(Array.isArray(veri.akis) ? veri.akis : []);
                        } catch (err) {
                          window.alert(err?.message || 'Takip akışı yenilenemedi.');
                        } finally {
                          setTakipAkisiYukleniyor(false);
                        }
                      }}
                      className="text-2xs font-semibold text-amber-500 hover:underline"
                    >Yenile</button>
                  </div>
                  {takipAkisiYukleniyor ? (
                    <div className={`p-6 text-center text-xs ${ikincilMetin}`}>Takip akışı yükleniyor…</div>
                  ) : takipAkisi.length === 0 ? (
                    <div className={`p-8 text-center text-xs rounded-xl border ${kart} ${ikincilMetin}`}>Takip ettiğin kişilerin henüz herkese açık bir etkileşimi yok.</div>
                  ) : takipAkisi.map((oge) => (
                    <article
                      key={oge.id}
                      onClick={() => oge.haberler && habereGit(oge.haberler)}
                      className={`p-4 rounded-xl border space-y-2 cursor-pointer transition ${kart} ${oge.uzman ? 'border-amber-400/35' : ''} ${koyuTema ? 'hover:border-amber-400/40' : 'hover:border-amber-400/70'}`}
                    >
                      <div className="flex items-center gap-2.5">
                        {oge.profil?.avatar_url ? (
                          <img src={oge.profil.avatar_url} alt="" className="h-8 w-8 rounded-full object-cover" />
                        ) : (
                          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-amber-400/12 text-[10px] font-bold text-amber-500">{(oge.profil?.ad_soyad || 'P').slice(0, 1).toLocaleUpperCase('tr-TR')}</span>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold">{oge.profil?.ad_soyad || 'Takip ettiğin kişi'} <span className="font-normal text-slate-500">{oge.tip === 'serh' ? 'şerh yayınladı' : oge.tip === 'begeni' ? 'haberi beğendi' : 'yorum yaptı'}</span></p>
                          <p className={`mt-0.5 text-2xs ${ikincilMetin}`}>{oge.profil?.unvan ? `${oge.profil.unvan} · ` : ''}{goreliZaman(oge.created_at)}</p>
                        </div>
                        {oge.uzman && <span className="shrink-0 rounded-full bg-amber-400/12 px-2 py-1 text-[9px] font-bold text-amber-500">Uzman</span>}
                      </div>
                      {oge.haberler?.baslik && <p className="text-xs font-semibold text-amber-500">{oge.haberler.baslik}</p>}
                      {oge.tip === 'serh' && oge.kisisel_not && <p className="line-clamp-3 text-xs leading-relaxed">{oge.kisisel_not}</p>}
                      {oge.tip === 'serh' && oge.alinti_metni && <blockquote className={`border-l-2 border-amber-400 pl-3 text-xs italic ${ikincilMetin}`}>“{oge.alinti_metni}”</blockquote>}
                      {oge.tip === 'yorum' && oge.yorum && <p className="line-clamp-3 text-xs leading-relaxed">{oge.yorum}</p>}
                    </article>
                  ))}
                </div>
              ) : sekme === 'klasorler' ? (
                <div className="space-y-3">
                  <div className={"rounded-xl border p-4 space-y-3 " + kart}>
                    <div>
                      <p className="text-sm font-bold">Haber klasörlerin</p>
                      <p className={"text-2xs mt-1 " + ikincilMetin}>Kaydettiğin haberleri konu veya araştırma başlığına göre düzenle. Burada oluşturduğun klasörler Profil ve Dosya Yönetimi'ndeki haber klasörleriyle aynıdır.</p>
                    </div>
                    <form className={`flex items-center gap-2 rounded-2xl border p-2 ${koyuTema ? 'border-slate-700 bg-[#0B0E14]/70' : 'border-slate-200 bg-white'}`} onSubmit={async (e) => {
                      e.preventDefault();
                      const ad = yeniHaberKlasoru.trim();
                      if (!ad || !mevcutKullanici?.id || klasorOlusturuluyor) return;
                      setKlasorHatasi('');
                      setKlasorOlusturuluyor(true);
                      try {
                        const { data, error } = await supabase.from('haber_klasorleri').insert({ user_id: mevcutKullanici.id, ad }).select('id, ad').single();
                        if (error) throw new Error(error.code === '23505' ? 'Bu isimde bir klasör zaten var.' : error.message);
                        setHaberKlasorleri((onceki) => [...onceki.filter((k) => k.id !== data.id), data].sort((x,y) => x.ad.localeCompare(y.ad, 'tr')));
                        setYeniHaberKlasoru('');
                      } catch (err) {
                        setKlasorHatasi(err?.message || 'Klasör oluşturulamadı.');
                      } finally {
                        setKlasorOlusturuluyor(false);
                      }
                    }}>
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-400/12 text-amber-500"><FolderPlus className="h-4 w-4" /></span>
                      <input value={yeniHaberKlasoru} onChange={(e) => setYeniHaberKlasoru(e.target.value)} maxLength={48} placeholder="Yeni klasörün adı…" aria-label="Yeni klasör adı" className={`min-w-0 flex-1 bg-transparent px-1 py-2 text-xs outline-none ${koyuTema ? 'text-white placeholder:text-slate-500' : 'text-slate-900 placeholder:text-slate-400'}`} />
                      <button type="submit" disabled={!yeniHaberKlasoru.trim() || klasorOlusturuluyor} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-amber-400 px-3 text-xs font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-45"><FolderPlus className="h-3.5 w-3.5"/> {klasorOlusturuluyor ? 'Ekleniyor' : 'Ekle'}</button>
                    </form>
                    {klasorHatasi && <p className="text-2xs text-rose-400">{klasorHatasi}</p>}
                  </div>
                  {haberKlasorleri.length === 0 ? (
                    <div className={"p-8 text-center text-xs rounded-xl border " + kart + " " + ikincilMetin}>Henüz klasörün yok. Yukarıdan ilk klasörünü oluşturabilirsin.</div>
                  ) : haberKlasorleri.map((k) => {
                    const klasorHaberleri = (kayitlar || []).filter((haber) => {
                      const kayit = kayitlarMap[haber.id];
                      return kayit?.kayitli && (kayit.klasor || 'Genel') === k.ad;
                    });
                    const alintilar = klasorAlintilari.filter((a) => (a.klasor || '').trim() === k.ad);
                    return (
                      <div key={k.id} className={"p-4 rounded-xl border space-y-2 " + kart}>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0"><Folder className="w-4 h-4 text-amber-500 shrink-0"/><span className="text-sm font-bold truncate">{k.ad}</span></div>
                          <span className={"text-2xs shrink-0 " + ikincilMetin}>{klasorHaberleri.length} haber · {alintilar.length} alıntı</span>
                        </div>
                        {klasorHaberleri.slice(0,8).map((haber) => (
                          <button key={haber.id} type="button" onClick={() => habereGit(haber)} className={"block w-full text-left rounded-lg px-2 py-1.5 text-xs " + (koyuTema ? "hover:bg-slate-800/60" : "hover:bg-slate-100")}>{haber.baslik}</button>
                        ))}
                        {alintilar.slice(0,8).map((alinti) => (
                          <div key={alinti.id} className={"rounded-lg px-2 py-2 text-xs leading-relaxed " + (koyuTema ? "bg-slate-800/50 text-slate-200" : "bg-slate-50 text-slate-700")}>“{alinti.alinti_metni}”</div>
                        ))}
                        {!klasorHaberleri.length && !alintilar.length && <p className={"text-2xs " + ikincilMetin}>Bu klasöre henüz içerik eklemedin.</p>}
                      </div>
                    );
                  })}
                </div>
              ) : sekme === 'alintilar' ? (
                <div className="space-y-3">
                  {paylasilanAlintilar.map((alinti) => (
                    <article key={alinti.id} className={`rounded-xl border px-4 py-4 shadow-sm transition-colors ${koyuTema ? 'border-slate-700/80 bg-[#171D28]/85 hover:bg-[#1B2330]' : 'border-slate-200 bg-white/90 shadow-slate-200/40 hover:bg-white'}`}>
                      <blockquote className="text-sm leading-7 whitespace-pre-wrap text-[var(--p-ink)]">“{alinti.alinti_metni}”</blockquote>
                      <div className={`mt-3 flex flex-wrap items-center gap-2 border-t pt-3 text-xs ${koyuTema ? 'border-slate-700/70 text-slate-300' : 'border-slate-200 text-slate-600'}`}>
                        {alinti.haber_id ? (
                          <button type="button" onClick={async () => {
                            try {
                              const { data, error } = await supabase.from('haberler').select('*').eq('id', alinti.haber_id).maybeSingle();
                              if (!error && data) habereGit(data);
                            } catch (error) {
                              console.error('Alıntı haberi açılamadı:', error);
                            }
                          }} className="text-left font-semibold hover:text-amber-500 transition-colors">{alinti.haber_basligi}</button>
                        ) : <span className="font-semibold">{alinti.haber_basligi}</span>}
                        <span aria-hidden="true" className="opacity-60">·</span>
                        <time dateTime={alinti.created_at} className="opacity-80">{uzunTarih(alinti.created_at)}</time>
                      </div>
                    </article>
                  ))}
                </div>
              ) : gosterilecekler.length === 0 ? (
                <div className="space-y-3">
                  {sekme === 'gonderiler' && (
                    <div className={"flex items-center gap-1 rounded-xl border p-1 w-fit " + kart}>
                      <button type="button" onClick={() => setIcerikFiltresi('gonderiler')} className={"rounded-lg px-3 py-1.5 text-xs font-semibold " + (icerikFiltresi === 'gonderiler' ? 'bg-amber-400 text-slate-950' : ikincilMetin)}>Gönderiler</button>
                      {!gizli('begeniler') && <button type="button" onClick={() => setIcerikFiltresi('begeniler')} className={"rounded-lg px-3 py-1.5 text-xs font-semibold " + (icerikFiltresi === 'begeniler' ? 'bg-amber-400 text-slate-950' : ikincilMetin)} >Beğeniler</button>}
                    </div>
                  )}
                  <div className={"p-10 text-center text-xs rounded-xl border " + kart + " " + ikincilMetin}>
                    {sekme === 'serhler'
                      ? 'Henüz yayınlanmış uzman şerhi yok.'
                      : sekme === 'gonderiler' && icerikFiltresi === 'begeniler'
                      ? 'Henüz beğenilen haber yok.'
                      : sekme === 'makaleler'
                      ? 'Henüz kaydedilmiş okuma makalesi yok.'
                      : 'Henüz gönderi yok.'}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {sekme === 'gonderiler' && (
                    <div className={"flex items-center gap-1 rounded-xl border p-1 w-fit " + kart}>
                      <button type="button" onClick={() => setIcerikFiltresi('gonderiler')} className={"rounded-lg px-3 py-1.5 text-xs font-semibold " + (icerikFiltresi === 'gonderiler' ? 'bg-amber-400 text-slate-950' : ikincilMetin)}>Gönderiler</button>
                      {!gizli('begeniler') && <button type="button" onClick={() => setIcerikFiltresi('begeniler')} className={"rounded-lg px-3 py-1.5 text-xs font-semibold " + (icerikFiltresi === 'begeniler' ? 'bg-amber-400 text-slate-950' : ikincilMetin)}>Beğeniler</button>}
                    </div>
                  )}
                  {gosterilecekler.map((oge) =>
                    sekme === 'gonderiler'
                      ? icerikFiltresi === 'begeniler'
                        ? begeniKarti(oge)
                        : oge.tip === 'serh'
                          ? serhKarti(oge.veri)
                          : yorumKarti(oge.veri)
                      : sekme === 'serhler'
                        ? serhKarti(oge)
                        : makaleKarti(oge)
                  )}
                </div>
              )}
            </div>


          </div>
        </div>
      </div>
    </div>
  );
}

export function ProfilMerkeziModal({
  acik,
  kapat,
  supabase,
  kullanici,
  profil,
  setProfil,
  kayitlar = [],
  alintilar = [],
  setAlintilar,
  setKayitlar,
  haberler = [],
  haberiAc,
  haberUstte = false,
  ilkKlasor = 'Tümü',
  ongoruKarnesi = {},
  takipOngoruleri = [],
  dosyaSentezCalistir,
  sentezYukleniyor,
  sentezSonucu,
  takipEdilenIdler = [],
  takipSayilari = {},
  gelenTakipIstekleri = [],
  takipIstekleriniYonet,
  uzmanTakipDegistir,
  serhYayindanKaldir,
  koyuTema = true,
}) {
  const [sekme, setSekme] = useState('dosyam');
  const [seciliKlasor, setSeciliKlasor] = useState('Tümü');
  useEffect(() => { if (acik && ilkKlasor) setSeciliKlasor(ilkKlasor); }, [acik, ilkKlasor]);
  const [adSoyad, setAdSoyad] = useState('');
  const [meslek, setMeslek] = useState('');
  const [unvan, setUnvan] = useState('');
  const [kurum, setKurum] = useState('');
  const [uzmanliklar, setUzmanliklar] = useState([]);
  const [handle, setHandle] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarYukleniyor, setAvatarYukleniyor] = useState(false);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [durumMesaj, setDurumMesaj] = useState('');
  const [hataMesaji, setHataMesaji] = useState('');
  const [takipVerisi, setTakipVerisi] = useState(null);
  const [takipYukleniyor, setTakipYukleniyor] = useState(false);
  const [makaleler, setMakaleler] = useState([]);
  const [makaleYukleniyor, setMakaleYukleniyor] = useState(false);
  // Kullanıcının kendi makale klasörleri.
  const [makaleKlasorleri, setMakaleKlasorleri] = useState([]);
  const [haberKlasorleri, setHaberKlasorleri] = useState([]);
  const [alintiIslemde, setAlintiIslemde] = useState(null);
  const [makaleKlasorFiltre, setMakaleKlasorFiltre] = useState(0);
  const [yeniKlasorAd, setYeniKlasorAd] = useState('');
  const [klasorHatasi, setKlasorHatasi] = useState('');
  const [gizliProfil, setGizliProfil] = useState(false);
  const [gizlilik, setGizlilik] = useState({});
  const [gizlilikKaydediliyor, setGizlilikKaydediliyor] = useState(false);
  const [bildirimTercih, setBildirimTercih] = useState({ konular: [], kritik: true, sabah: true });
  const [takipAktorler, setTakipAktorler] = useState([]);
  const [aktorInput, setAktorInput] = useState('');
  const [acikBildirimKategori, setAcikBildirimKategori] = useState(null);
  const [bildirimYukleniyor, setBildirimYukleniyor] = useState(false);
  const [bildirimKaydediliyor, setBildirimKaydediliyor] = useState(false);
  const [hesapSilAcik, setHesapSilAcik] = useState(false);
  const [hesapSilIfade, setHesapSilIfade] = useState('');
  const [hesapSilEmail, setHesapSilEmail] = useState('');
  const [hesapSilYukleniyor, setHesapSilYukleniyor] = useState(false);
  const [hesapSilHata, setHesapSilHata] = useState('');

  useEffect(() => {
    try {
      const liste = JSON.parse(localStorage.getItem('perspektif_takip_aktorler') || '[]');
      if (Array.isArray(liste)) setTakipAktorler(liste);
    } catch {}
  }, []);

  useEffect(() => {
    if (!acik || !kullanici?.id) return;
    let iptal = false;
    (async () => {
      const { data } = await supabase.from('haber_klasorleri').select('id, ad').eq('user_id', kullanici.id).order('ad');
      if (!iptal) setHaberKlasorleri(data || []);
    })();
    return () => { iptal = true; };
  }, [acik, kullanici?.id, supabase]);

  async function alintiDegistir(alinti, degisiklik) {
    setAlintiIslemde(alinti.id);
    try {
      const { data: oturum } = await supabase.auth.getSession();
      const token = oturum?.session?.access_token;
      if (!token) throw new Error('Oturum doğrulanamadı.');
      const response = await fetch('/api/kayitlarim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'update_quote', quoteId: alinti.id, ...degisiklik }),
      });
      const sonuc = await response.json().catch(() => ({}));
      if (!response.ok || !sonuc.ok) throw new Error(sonuc.error || 'Alıntı güncellenemedi.');
      setAlintilar?.((onceki) => onceki.map((x) => x.id === alinti.id ? sonuc.alinti : x));
    } catch (error) {
      window.alert(error?.message || 'Alıntı güncellenemedi.');
    } finally {
      setAlintiIslemde(null);
    }
  }

  async function alintiSil(alinti) {
    if (!window.confirm('Bu alıntıyı silmek istiyor musun?')) return;
    setAlintiIslemde(alinti.id);
    try {
      const { data: oturum } = await supabase.auth.getSession();
      const token = oturum?.session?.access_token;
      if (!token) throw new Error('Oturum doğrulanamadı.');
      const response = await fetch('/api/kayitlarim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'delete_quote', quoteId: alinti.id }),
      });
      const sonuc = await response.json().catch(() => ({}));
      if (!response.ok || !sonuc.ok) throw new Error(sonuc.error || 'Alıntı silinemedi.');
      setAlintilar?.((onceki) => onceki.filter((x) => x.id !== alinti.id));
    } catch (error) {
      window.alert(error?.message || 'Alıntı silinemedi.');
    } finally {
      setAlintiIslemde(null);
    }
  }

  // Okuma Zamanı'ndan profile eklenen makaleler.
  useEffect(() => {
    if (!acik || !kullanici) return;
    let iptal = false;
    setMakaleYukleniyor(true);
    (async () => {
      try {
        const [{ data }, { data: klasorData }] = await Promise.all([
          supabase
            .from('makale_kayitlari')
            .select('id, title, url, pdf_url, authors, year, journal, kategori, not_metni, citation_count, created_at, klasor_id')
            .eq('user_id', kullanici.id)
            .order('created_at', { ascending: false })
            .limit(60),
          supabase.from('makale_klasorleri').select('id, ad').eq('user_id', kullanici.id).order('ad'),
        ]);
        if (!iptal) {
          setMakaleler(data || []);
          setMakaleKlasorleri(klasorData || []);
        }
      } catch {
        // Kayıtlar yüklenemezse sekme boş kalır.
      }
      if (!iptal) setMakaleYukleniyor(false);
    })();
    return () => {
      iptal = true;
    };
  }, [acik, kullanici, supabase]);

  async function makaleKlasorEkle() {
    const ad = yeniKlasorAd.trim();
    if (!ad || !kullanici) return;
    setKlasorHatasi('');
    const { data, error } = await supabase
      .from('makale_klasorleri')
      .insert({ user_id: kullanici.id, ad })
      .select('id, ad')
      .single();
    if (error) {
      setKlasorHatasi(
        error.code === '23505' ? 'Bu adla bir klasörünüz var.' : 'Klasör oluşturulamadı: ' + error.message
      );
      return;
    }
    setMakaleKlasorleri((o) => [...o, data].sort((a, b) => a.ad.localeCompare(b.ad, 'tr')));
    setYeniKlasorAd('');
  }

  async function makaleKlasorSil(klasor) {
    const { error } = await supabase.from('makale_klasorleri').delete().eq('id', klasor.id);
    if (error) {
      setKlasorHatasi('Klasör silinemedi: ' + error.message);
      return;
    }
    setMakaleKlasorleri((o) => o.filter((k) => k.id !== klasor.id));
    setMakaleler((o) => o.map((m) => (m.klasor_id === klasor.id ? { ...m, klasor_id: null } : m)));
    if (makaleKlasorFiltre === klasor.id) setMakaleKlasorFiltre(0);
  }

  async function makaleKlasorDegistir(id, klasorId) {
    const deger = klasorId ? Number(klasorId) : null;
    const { error } = await supabase.from('makale_kayitlari').update({ klasor_id: deger }).eq('id', id);
    if (error) {
      setKlasorHatasi('Klasör değiştirilemedi: ' + error.message);
      return;
    }
    setMakaleler((o) => o.map((m) => (m.id === id ? { ...m, klasor_id: deger } : m)));
  }

  // Bildirim tercihleri yalnızca ilgili sekme açıkken yüklenir.
  useEffect(() => {
    if (!acik || sekme !== 'bildirimler' || !kullanici) return;
    let iptal = false;
    setBildirimYukleniyor(true);
    (async () => {
      try {
        const { data } = await supabase
          .from('bildirim_tercihleri')
          .select('konular, aktorler, kritik, sabah')
          .eq('user_id', kullanici.id)
          .maybeSingle();
        if (!iptal) {
          setBildirimTercih({
            konular: Array.isArray(data?.konular) ? data.konular : [],
            kritik: data?.kritik !== false,
            sabah: data?.sabah !== false,
          });
          if (Array.isArray(data?.aktorler)) {
            setTakipAktorler(data.aktorler);
            try { localStorage.setItem('perspektif_takip_aktorler', JSON.stringify(data.aktorler)); } catch {}
          }
        }
      } catch {
        // Tercihler okunamazsa varsayılanlar gösterilir.
      }
      if (!iptal) setBildirimYukleniyor(false);
    })();
    return () => {
      iptal = true;
    };
  }, [acik, sekme, kullanici, supabase]);

  async function bildirimTercihKaydet(yeni) {
    if (!kullanici) return;
    setBildirimKaydediliyor(true);
    setHataMesaji('');
    const { error } = await supabase.from('bildirim_tercihleri').upsert({
      user_id: kullanici.id,
      konular: yeni.konular,
      aktorler: Array.isArray(yeni.aktorler) ? yeni.aktorler : takipAktorler,
      kritik: yeni.kritik,
      sabah: yeni.sabah,
      guncellendi: new Date().toISOString(),
    });
    setBildirimKaydediliyor(false);
    if (error) {
      setHataMesaji('Bildirim tercihleri kaydedilemedi: ' + error.message);
      return;
    }
    setBildirimTercih(yeni);
    setDurumMesaj('Bildirim tercihleriniz kaydedildi.');
    setTimeout(() => setDurumMesaj(''), 3000);
  }

  function bildirimKonuDegistir(konuId) {
    const secili = bildirimTercih.konular || [];
    const yeniKonular = secili.includes(konuId)
      ? secili.filter((k) => k !== konuId)
      : [...secili, konuId];
    bildirimTercihKaydet({ ...bildirimTercih, konular: yeniKonular });
  }

  function aktorEkle() {
    const ad = aktorInput.trim();
    if (!ad || takipAktorler.includes(ad)) return;
    const yeni = [...takipAktorler, ad];
    setTakipAktorler(yeni);
    try { localStorage.setItem('perspektif_takip_aktorler', JSON.stringify(yeni)); } catch {}
    setAktorInput('');
    bildirimTercihKaydet({ ...bildirimTercih, aktorler: yeni });
  }

  function aktorKaldir(ad) {
    const yeni = takipAktorler.filter((a) => a !== ad);
    setTakipAktorler(yeni);
    try { localStorage.setItem('perspektif_takip_aktorler', JSON.stringify(yeni)); } catch {}
    bildirimTercihKaydet({ ...bildirimTercih, aktorler: yeni });
  }

  // Takip sekmesi ilk açıldığında takip edilen kişiler ve şerh akışı
  // sunucudan (service role) yüklenir.
  useEffect(() => {
    if (!acik || sekme !== 'takipler' || !kullanici) return;
    let iptal = false;

    (async () => {
      setTakipYukleniyor(true);
      try {
        const { data } = await supabase.auth.getSession();
        const token = data?.session?.access_token;
        if (!token) return;

        const res = await fetch('/api/takip/akis', {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        const veri = await res.json().catch(() => ({}));
        if (!iptal && res.ok) setTakipVerisi(veri);
      } catch {
        // Akış yüklenemezse sekme boş durum gösterir.
      }
      if (!iptal) setTakipYukleniyor(false);
    })();

    return () => {
      iptal = true;
    };
  }, [acik, sekme, kullanici, supabase, takipEdilenIdler.join(',')]);

  useEffect(() => {
    if (profil) {
      setAdSoyad(profil.ad_soyad || '');
      setMeslek(profil.meslek || '');
      setUnvan(profil.unvan || '');
      setKurum(profil.kurum || '');
      setUzmanliklar(Array.isArray(profil.uzmanlik_alanlari) ? profil.uzmanlik_alanlari : []);
      setHandle(profil.handle || '');
      setBio(profil.bio || '');
      setAvatarUrl(profil.avatar_url || '');
      setGizliProfil(Boolean(profil.gizli_profil));
      setGizlilik(profil.gizlilik && typeof profil.gizlilik === 'object' ? profil.gizlilik : {});
    }
  }, [profil, acik]);

  const klasorler = useMemo(() => {
    const set = new Set(['Tümü', 'Genel']);
    kayitlar.forEach((k) => {
      if (k.klasor) set.add(k.klasor);
    });
    return Array.from(set);
  }, [kayitlar]);

  const filtrelenmisKayitlar = useMemo(() => {
    return kayitlar.filter((k) => {
      if (seciliKlasor !== 'Tümü' && (k.klasor || 'Genel') !== seciliKlasor) return false;
      return true;
    });
  }, [kayitlar, seciliKlasor]);

  if (!acik || !kullanici) return null;

  const takipIdSet = new Set(takipEdilenIdler);
  const takipEdilenler = (takipVerisi?.kisiler || []).filter((k) => takipIdSet.has(k.id));
  const takipAkisi = (takipVerisi?.akis || []).filter((s) => takipIdSet.has(s.user_id));
  const tarihKisa = (deger) => {
    if (!deger) return '';
    const t = new Date(deger);
    return Number.isNaN(t.getTime())
      ? ''
      : t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  };

  async function avatarYukle(e) {
    const dosya = e.target.files?.[0];
    e.target.value = '';
    if (!dosya) return;

    if (!/^image\/(png|jpe?g|webp|gif)$/i.test(dosya.type)) {
      setHataMesaji('Yalnızca PNG, JPEG, WebP veya GIF yükleyebilirsiniz.');
      return;
    }
    if (dosya.size > 2 * 1024 * 1024) {
      setHataMesaji('Avatar dosyası en fazla 2 MB olabilir.');
      return;
    }

    setHataMesaji('');
    setAvatarYukleniyor(true);
    try {
      const uzanti =
        (dosya.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) ||
        'jpg';
      const yol = `${kullanici.id}/avatar-${Date.now()}.${uzanti}`;
      const { error } = await supabase.storage
        .from('avatarlar')
        .upload(yol, dosya, { cacheControl: '3600', upsert: false, contentType: dosya.type });
      if (error) throw error;

      const { data } = supabase.storage.from('avatarlar').getPublicUrl(yol);
      if (!data?.publicUrl) throw new Error('Ada üretilemedi.');
      setAvatarUrl(data.publicUrl);
      setDurumMesaj('Avatar yüklendi. Kaydet düğmesine basmayı unutmayın.');
      setTimeout(() => setDurumMesaj(''), 4000);
    } catch (err) {
      setHataMesaji(
        'Avatar yüklenemedi: ' +
          (err.message || 'avatar deposu hazır değil. supabase/kimlik.sql çalıştırıldı mı?')
      );
    }
    setAvatarYukleniyor(false);
  }

  async function profilKaydet(e) {
    e.preventDefault();
    setHataMesaji('');
    setKaydediliyor(true);

    const temizHandle = handle.trim().toLowerCase();
    if (temizHandle && !/^[a-z0-9_]{3,20}$/.test(temizHandle)) {
      setKaydediliyor(false);
      setHataMesaji(
        'Kullanıcı adı 3-20 karakter olmalı; yalnızca küçük harf, rakam ve alt çizgi kullanabilirsiniz.'
      );
      return;
    }

    if (temizHandle) {
      const { data: cakisan } = await supabase
        .from('profiller_herkese_acik')
        .select('id')
        .eq('handle', temizHandle)
        .neq('id', kullanici.id)
        .limit(1);
      if (cakisan && cakisan.length > 0) {
        setKaydediliyor(false);
        setHataMesaji(`@${temizHandle} başka bir kullanıcı tarafından alınmış. Başka bir ad deneyin.`);
        return;
      }
    }

    // Unvan yalnızca seçilen mesleğe aitse kaydedilir (ör. Öğrenci + Arş. Gör. engellenir).
    const izinliUnvanlar = meslekUnvanlari(meslek);
    const guvenliUnvan = unvan && izinliUnvanlar.includes(unvan) ? unvan : izinliUnvanlar[0] || null;
    const guncel = {
      id: kullanici.id,
      ad_soyad: adSoyad.trim() || profil?.ad_soyad || 'Okuyucu',
      meslek: meslek || null,
      unvan: guvenliUnvan,
      kurum: kurum.trim() || null,
      uzmanlik_alanlari: uzmanliklar,
      handle: temizHandle || null,
      bio: bio.trim().slice(0, 160) || null,
      avatar_url: avatarUrl || null,
      updated_at: new Date().toISOString(),
    };
    const { error } = await supabase.from('profiller').upsert(guncel);
    setKaydediliyor(false);
    if (error) {
      const kolonEksik = error.code === '42703' || /column .* does not exist/i.test(error.message || '');
      setHataMesaji(
        error.code === '23505' || /duplicate|unique/i.test(error.message || '')
          ? 'Bu kullanıcı adı zaten alınmış. Başka bir ad deneyin.'
          : kolonEksik
          ? 'Veritabanında avatar/bio/kullanıcı adı kolonları yok. Supabase SQL Editor içinde supabase/kimlik.sql dosyasını çalıştırın.'
          : 'Profil kaydedilemedi: ' + error.message
      );
      return;
    }
    setProfil(guncel);
    setDurumMesaj('Profil bilgileriniz güncellendi.');
    setTimeout(() => setDurumMesaj(''), 3000);
  }

  async function gizlilikKaydet(degisim = {}) {
    const yeniGizliProfil = degisim.gizli_profil ?? gizliProfil;
    const yeniGizlilik = degisim.gizlilik ?? gizlilik;
    setHataMesaji('');
    setGizlilikKaydediliyor(true);
    const { error } = await supabase.from('profiller').upsert({
      id: kullanici.id,
      // Yeni OAuth/e-posta hesabında profil satırı henüz oluşmadıysa
      // NOT NULL ad_soyad alanını güvenli bir varsayılanla oluştur.
      ad_soyad:
        profil?.ad_soyad ||
        kullanici.user_metadata?.full_name ||
        kullanici.user_metadata?.name ||
        kullanici.email?.split('@')[0] ||
        'Okuyucu',
      gizli_profil: yeniGizliProfil,
      gizlilik: yeniGizlilik,
      updated_at: new Date().toISOString(),
    });
    setGizlilikKaydediliyor(false);
    if (error) {
      const kolonEksik = error.code === '42703' || /column .* does not exist/i.test(error.message || '');
      setHataMesaji(
        kolonEksik
          ? 'Gizlilik kolonları veritabanında yok. Supabase SQL Editor içinde supabase/gizlilik.sql dosyasını çalıştırın.'
          : 'Gizlilik ayarları kaydedilemedi: ' + error.message
      );
      return;
    }
    setGizliProfil(yeniGizliProfil);
    setGizlilik(yeniGizlilik);
    setProfil?.({ ...(profil || {}), gizli_profil: yeniGizliProfil, gizlilik: yeniGizlilik });
    setDurumMesaj(
      yeniGizliProfil
        ? 'Profiliniz gizli. Artık profilinizi yalnızca siz görebilirsiniz.'
        : 'Gizlilik ayarları kaydedildi.'
    );
    setTimeout(() => setDurumMesaj(''), 3000);
  }

  function gizlilikAlanDegistir(alan) {
    const yeni = { ...gizlilik };
    if (yeni[alan]) delete yeni[alan];
    else yeni[alan] = true;
    gizlilikKaydet({ gizlilik: yeni });
  }

  async function kayitSil(haberId) {
    try {
      const { data: oturum } = await supabase.auth.getSession();
      const token = oturum?.session?.access_token;
      if (!token) {
        setHataMesaji('Kaydı kaldırmak için yeniden giriş yapın.');
        return;
      }
      const res = await fetch('/api/kayitlarim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'update', haberId, updates: { kayitli: false } }),
      });
      const veri = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(veri.error || 'Kayıt kaldırılamadı.');
      setKayitlar((prev) => prev.filter((x) => x.haber_id !== haberId));
    } catch (error) {
      setHataMesaji(error?.message || 'Kayıt kaldırılamadı.');
    }
  }

  return (
    <div
      className={`fixed inset-0 ${haberUstte ? 'z-[40]' : 'z-50'} flex justify-center p-0 sm:p-4 ${koyuTema ? 'bg-[#0B0E14]/95 text-slate-100' : 'bg-slate-900/20 text-slate-900'}`}
    >
      <div className={`w-full max-w-5xl h-full sm:max-h-[94vh] flex flex-col overflow-hidden border sm:rounded-[28px] shadow-2xl ${koyuTema ? 'border-slate-800 bg-[#0B0E14]' : 'border-white/70 bg-[#F7F8FA]'}`}>
        <div
          className={`px-3 sm:px-4 py-2 border-b flex items-center justify-between gap-3 shrink-0 backdrop-blur ${
            koyuTema ? 'bg-[#0B0E14]/95 border-slate-800' : 'bg-white/95 border-slate-200'
          }`}
        >
          <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-1">
            <button
              type="button"
              onClick={() => setSekme('dosyam')}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                sekme === 'dosyam'
                  ? 'bg-amber-400 text-slate-950'
                  : koyuTema
                  ? 'text-slate-400 hover:text-white'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Araştırma Dosyam ({kayitlar.length})
            </button>
            <button
              type="button"
              onClick={() => setSekme('ongoruler')}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                sekme === 'ongoruler'
                  ? 'bg-amber-400 text-slate-950'
                  : koyuTema
                  ? 'text-slate-400 hover:text-white'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Öngörü Karnem
            </button>
            <button
              type="button"
              onClick={() => setSekme('kimlik')}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                sekme === 'kimlik'
                  ? 'bg-amber-400 text-slate-950'
                  : koyuTema
                  ? 'text-slate-400 hover:text-white'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Profili Düzenle
            </button>
            <button type="button" onClick={() => setSekme('takipIstekleri')}
              className="shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition bg-slate-800 text-slate-300">
              Takip İstekleri ({gelenTakipIstekleri.length})
            </button>
            <button
              type="button"
              onClick={() => setSekme('makaleler')}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                sekme === 'makaleler'
                  ? 'bg-amber-400 text-slate-950'
                  : koyuTema
                  ? 'text-slate-400 hover:text-white'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Okuma Makaleleri ({makaleler.length})
            </button>

            <button
              type="button"
              onClick={() => setSekme('gizlilik')}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                sekme === 'gizlilik'
                  ? 'bg-amber-400 text-slate-950'
                  : koyuTema
                  ? 'text-slate-400 hover:text-white'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Gizlilik
            </button>
            <button
              type="button"
              onClick={() => setSekme('bildirimler')}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                sekme === 'bildirimler'
                  ? 'bg-amber-400 text-slate-950'
                  : koyuTema
                  ? 'text-slate-400 hover:text-white'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Bildirimler
            </button>
            <button
              type="button"
              onClick={() => setSekme('gizliSerhler')}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                sekme === 'gizliSerhler'
                  ? 'bg-amber-400 text-slate-950'
                  : koyuTema
                  ? 'text-slate-400 hover:text-white'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Gizli Şerhlerim
            </button>
          </div>
          <button
            onClick={kapat}
            className={`p-1.5 rounded-lg transition ${koyuTema ? 'text-slate-400 hover:text-white hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-5 w-full max-w-5xl mx-auto">
          {sekme === 'takipIstekleri' ? (
            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-bold">Gelen takip istekleri</h3>
                <p className="text-xs text-slate-400 mt-1">Gizli profilinizi takip etmek isteyen kişileri buradan onaylayabilir veya reddedebilirsiniz.</p>
              </div>
              {gelenTakipIstekleri.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">Bekleyen takip isteğiniz yok.</div>
              ) : gelenTakipIstekleri.map((istek) => (
                <div key={istek.id} className="p-3 rounded-xl border border-slate-700 flex items-center gap-3">
                  <ProfilAvatar ad={istek.profil?.ad_soyad} url={istek.profil?.avatar_url} boyut="sm" koyuTema={koyuTema} halka={false} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold truncate">{istek.profil?.ad_soyad || 'PERSPEKTİF Okuyucusu'}</p>
                    <p className="text-2xs text-slate-400 truncate">{[istek.profil?.unvan, istek.profil?.kurum].filter(Boolean).join(' · ') || 'Takip isteği gönderdi'}</p>
                  </div>
                  <button type="button" onClick={() => takipIstekleriniYonet?.(istek.id, 'reddet')} className="px-2.5 py-1.5 rounded-lg text-2xs font-bold border border-slate-600 text-slate-300">Reddet</button>
                  <button type="button" onClick={() => takipIstekleriniYonet?.(istek.id, 'kabul')} className="px-2.5 py-1.5 rounded-lg text-2xs font-bold bg-amber-400 text-slate-950">Kabul Et</button>
                </div>
              ))}
            </div>
          ) : sekme === 'ongoruler' ? (
            <div className="p-forecast-profile space-y-5">
              <header className="rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-4 sm:p-5">
                <p className="text-[10px] font-bold uppercase tracking-[.18em] text-amber-500">Okuyucu tahmin performansı</p>
                <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
                  <div><h2 className="text-xl font-bold tracking-tight">Öngörü karnem</h2><p className="mt-1 text-xs text-[var(--p-ink-soft)]">Oy verdiğin öngörüler ve gerçekleşme sonuçları.</p></div>
                  <span className="text-xs text-[var(--p-ink-soft)]">{takipOngoruleri.length} takip edilen</span>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <div className="rounded-xl bg-[var(--p-surface-2)] p-3"><strong className="block text-xl tabular-nums">{ongoruKarnesi.tuttu || 0}</strong><span className="text-[11px] text-[var(--p-ink-soft)]">Tuttu</span></div>
                  <div className="rounded-xl bg-[var(--p-surface-2)] p-3"><strong className="block text-xl tabular-nums">{(ongoruKarnesi.degisti || 0) + (ongoruKarnesi.kismen || 0) + (ongoruKarnesi.belirsiz || 0)}</strong><span className="text-[11px] text-[var(--p-ink-soft)]">Sonuçlandı</span></div>
                  <div className="rounded-xl bg-[var(--p-surface-2)] p-3"><strong className="block text-xl tabular-nums">{ongoruKarnesi.bekliyor || 0}</strong><span className="text-[11px] text-[var(--p-ink-soft)]">Bekliyor</span></div>
                </div>
                {ongoruKarnesi.oran !== null && ongoruKarnesi.oran !== undefined && <p className="mt-3 text-xs font-semibold text-emerald-500">Sonuçlanan öngörülerde isabet oranı: %{ongoruKarnesi.oran}</p>}
              </header>
              <section className="space-y-2">
                <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-bold">Oyladığım öngörüler</h3><span className="text-xs text-[var(--p-ink-soft)]">{takipOngoruleri.length} kayıt</span></div>
                {takipOngoruleri.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[var(--p-line)] px-4 py-10 text-center text-xs text-[var(--p-ink-soft)]">Henüz oy verdiğin bir öngörü yok. Bir haberde tahmine oy verdiğinde burada otomatik görünür.</div>
                ) : (
                  <div className="space-y-2">
                    {takipOngoruleri.map((haber) => {
                      const durum = haber.ongoruler?.durum || 'bekliyor';
                      const durumEtiketi = durum === 'tuttu' ? 'Gerçekleşti' : durum === 'kismen' ? 'Kısmen gerçekleşti' : durum === 'degisti' ? 'Senaryo değişti' : durum === 'belirsiz' ? 'Belirsiz' : 'Takipte';
                      return (
                        <button key={haber.id} type="button" onClick={() => haberiAc?.(haber)} className="p-research-item flex w-full items-start justify-between gap-3 rounded-xl border border-[var(--p-line)] bg-[var(--p-surface)] p-3.5 text-left transition hover:border-amber-400/60">
                          <span className="min-w-0"><span className="block text-[10px] font-bold uppercase tracking-wide text-amber-500">{durumEtiketi}</span><strong className="mt-1 block text-xs leading-relaxed">{haber.ongoruler?.tahmin || haber.baslik}</strong><span className="mt-1 block text-[11px] text-[var(--p-ink-soft)]">{haber.baslik}</span></span>
                          <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-[var(--p-ink-soft)]" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          ) : sekme === 'dosyam' ? (
            <div className="p-research-library space-y-5">
              <header className="rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-4 sm:p-5">
                <p className="text-[10px] font-bold uppercase tracking-[.18em] text-amber-500">Kişisel çalışma alanı</p>
                <a href="/arastirma-dosyam" className="mt-3 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-3.5 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300">Ayrı çalışma alanını aç <ExternalLink className="h-3.5 w-3.5"/></a>
                <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
                  <div><h2 className="text-xl font-bold tracking-tight">Araştırma Dosyam</h2><p className="mt-1 text-xs text-[var(--p-ink-soft)]">Kaydettiğin haberler, kişisel notların ve seçtiğin alıntılar tek bir çalışma alanında.</p></div>
                  <span className="rounded-full bg-[var(--p-surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--p-ink-soft)]">{kayitlar.length} kayıt</span>
                </div>
              </header>
              <section className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-sm font-semibold">Alıntılarım <span className="ml-1 text-xs font-normal text-[var(--p-ink-soft)]">({alintilar.length})</span></h3>
                </div>
                {alintilar.length === 0 ? (
                  <p className="py-5 text-sm text-[var(--p-ink-soft)]">Henüz alıntı kaydetmedin.</p>
                ) : (
                  <div className="space-y-2">
                    {alintilar.map((alinti) => {
                      const ilgiliHaber = (haberler || []).find((haber) => haber.id === alinti.haber_id);
                      return (
                        <article key={alinti.id} className="py-4 first:pt-1 border-b last:border-b-0 border-[var(--p-line)]">
                          <blockquote className="text-sm leading-7 whitespace-pre-wrap text-[var(--p-ink)]">“{alinti.alinti_metni}”</blockquote>
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[var(--p-ink-soft)]">
                            {ilgiliHaber ? (
                              <button type="button" onClick={() => haberiAc?.(ilgiliHaber)} className="text-left font-medium hover:text-amber-500 transition-colors">{alinti.haber_basligi || ilgiliHaber.baslik}</button>
                            ) : (
                              <a href={alinti.kaynak_url || '#'} target="_blank" rel="noopener noreferrer" className="text-left font-medium hover:text-amber-500">{alinti.haber_basligi}</a>
                            )}
                            <span aria-hidden="true">·</span>
                            <time dateTime={alinti.created_at}>{new Date(alinti.created_at).toLocaleDateString('tr-TR')}</time>
                          </div>
                          <div className="mt-3 flex flex-wrap items-center gap-4">
                            <label className="flex items-center gap-2 text-xs text-[var(--p-ink-soft)]">
                              <span>Klasör</span>
                              <select aria-label="Alıntı klasörü" value={alinti.klasor || ''} disabled={alintiIslemde === alinti.id} onChange={(e) => alintiDegistir(alinti, { klasor: e.target.value })} className="max-w-36 border-0 border-b border-[var(--p-line)] bg-transparent py-1.5 text-xs text-[var(--p-ink)] outline-none focus:border-amber-400 disabled:opacity-50">
                                <option value="">Klasörsüz</option>
                                {haberKlasorleri.map((k) => <option key={k.id} value={k.ad}>{k.ad}</option>)}
                              </select>
                            </label>
                            <button type="button" role="switch" aria-checked={Boolean(alinti.profilde_goster)} disabled={alintiIslemde === alinti.id} onClick={() => alintiDegistir(alinti, { profilde_goster: !alinti.profilde_goster })} className="inline-flex items-center gap-2 text-xs text-[var(--p-ink-soft)] disabled:opacity-50">
                              <span className={`relative h-5 w-9 shrink-0 overflow-hidden rounded-full transition-colors ${alinti.profilde_goster ? 'bg-amber-400' : koyuTema ? 'bg-slate-700' : 'bg-slate-300'}`}>
                                <span className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${alinti.profilde_goster ? 'translate-x-4' : 'translate-x-0'}`} />
                              </span>
                              Profilimde sergile
                            </button>
                            <button type="button" disabled={alintiIslemde === alinti.id} onClick={() => alintiSil(alinti)} className="ml-auto text-xs text-[var(--p-ink-soft)] hover:text-rose-500 disabled:opacity-50">Sil</button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
              <div className="border-t border-slate-800/70 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {klasorler.map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setSeciliKlasor(k)}
                      className={`text-xs px-2.5 py-1 rounded-lg font-semibold transition ${
                        seciliKlasor === k
                          ? 'bg-amber-400 text-slate-950'
                          : koyuTema
                          ? 'bg-slate-800 text-slate-300'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {k}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => dosyaSentezCalistir(seciliKlasor)}
                  disabled={sentezYukleniyor || filtrelenmisKayitlar.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-50 transition"
                >
                  <Sparkles className={`w-3.5 h-3.5 ${sentezYukleniyor ? 'animate-spin' : ''}`} />
                  <span>{sentezYukleniyor ? 'Sentezleniyor...' : 'AI Dosya Sentezi'}</span>
                </button>
              </div>

              {sentezSonucu && (
                <div
                  className={`p-4 rounded-xl border text-xs leading-relaxed whitespace-pre-line ${
                    koyuTema
                      ? 'bg-amber-500/10 border-amber-500/30 text-slate-200'
                      : 'bg-amber-50 border-amber-200 text-slate-800'
                  }`}
                >
                  {sentezSonucu}
                </div>
              )}

              {filtrelenmisKayitlar.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  Bu klasörde henüz kayıtlı analiz bulunmuyor.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filtrelenmisKayitlar.map((k) => {
                    const h = haberler.find((x) => x.id === k.haber_id);
                    if (!h) return null;
                    return (
                      <div
                        key={k.haber_id}
                        className={`p-research-item p-4 rounded-xl border flex items-start justify-between gap-3 bg-[var(--p-surface)] border-[var(--p-line)]`}
                      >
                        <div
                          onClick={() => habereGit(h)}
                          className="cursor-pointer space-y-1 flex-1"
                        >
                          <div className="flex items-center gap-2 text-2xs text-slate-400">
                            <span className="font-bold text-amber-400">{k.klasor || 'Genel'}</span>
                            <span>•</span>
                            <span>{h.kategori}</span>
                            {k.herkese_acik && (
                              <span className="text-amber-400 font-bold">• 🎓 Yayınlanmış Şerh</span>
                            )}
                          </div>
                          <h4 style={{ fontFamily: 'Georgia, serif' }} className="text-sm font-bold">
                            {h.baslik}
                          </h4>
                          {Array.isArray(k.alintilar) && k.alintilar.length > 0 && (
                            <div className="mt-2 space-y-2">
                              {k.alintilar.map((alinti) => (
                                <blockquote key={alinti.id} className="border-l-2 border-amber-400 pl-3 text-xs italic leading-relaxed text-slate-300">
                                  “{alinti.alinti_metni}”
                                  <span className="mt-1 block not-italic text-[10px] text-slate-500">{alinti.haber_basligi || h.baslik} · {new Date(alinti.created_at).toLocaleDateString('tr-TR')}</span>
                                  {alinti.kaynak_url && <a href={alinti.kaynak_url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="mt-1 inline-flex text-[10px] font-semibold text-amber-400 hover:underline">Orijinal haberi aç ↗</a>}
                                </blockquote>
                              ))}
                            </div>
                          )}
                          {k.kisisel_not && <p className="text-xs italic text-slate-400 line-clamp-2">Not: {k.kisisel_not}</p>}
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0">
                          {k.herkese_acik && serhYayindanKaldir && (
                            <button
                              type="button"
                              onClick={() => serhYayindanKaldir(k)}
                              title="Uzman şerhini yayından kaldır"
                              className="p-1.5 text-amber-400 hover:text-amber-300 transition"
                            >
                              <EyeOff className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => kayitSil(k.haber_id)}
                            title="Dosyadan Çıkar"
                            className="p-1.5 text-slate-400 hover:text-rose-500 transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              </div>
            </div>
          ) : sekme === 'kimlik' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[.2em] text-amber-500">Hesap ve kimlik</p>
                  <h2 className="mt-1 text-xl font-bold tracking-tight">Profilini düzenle</h2>
                  <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-400">Kendini, çalışma alanlarını ve Perspektif365 topluluğuna nasıl görünmek istediğini belirle.</p>
                </div>
                <span className="rounded-full border border-[var(--p-line)] px-3 py-1 text-[10px] font-semibold text-slate-400">Profil ayarları</span>
              </div>

              <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_270px]">
                <form onSubmit={profilKaydet} className="min-w-0 space-y-4">
                  {durumMesaj && (
                    <div className="flex items-center gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-3 text-xs text-emerald-400">
                      <Check className="h-4 w-4 shrink-0" /><span>{durumMesaj}</span>
                    </div>
                  )}
                  {hataMesaji && (
                    <div className="flex items-center gap-2 rounded-2xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-3 text-xs text-rose-400">
                      <X className="h-4 w-4 shrink-0" /><span>{hataMesaji}</span>
                    </div>
                  )}

                  <section className={`rounded-[22px] border p-4 sm:p-5 ${koyuTema ? 'border-slate-800 bg-[#121923]/80' : 'border-slate-200 bg-white'}`}>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold">Profil fotoğrafı</h3>
                        <p className="mt-0.5 text-[10px] text-slate-500">Seni temsil eden bir görsel kullan.</p>
                      </div>
                      <span className="text-[10px] text-slate-500">Maks. 2 MB</span>
                    </div>
                    <div className="mt-3 flex items-center gap-4">
                      <ProfilAvatar ad={adSoyad} url={avatarUrl} boyut="lg" koyuTema={koyuTema} halka={false} />
                      <div className="flex flex-wrap items-center gap-2">
                        <label className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${avatarYukleniyor ? 'cursor-wait bg-slate-700 text-slate-200 opacity-60' : 'bg-amber-400 text-slate-950 hover:bg-amber-300'}`}>
                          <Camera className="h-3.5 w-3.5" />
                          {avatarYukleniyor ? 'Yükleniyor...' : avatarUrl ? 'Fotoğrafı değiştir' : 'Fotoğraf yükle'}
                          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={avatarYukle} disabled={avatarYukleniyor} className="hidden" />
                        </label>
                        {avatarUrl && !avatarYukleniyor && (
                          <button type="button" onClick={() => setAvatarUrl('')} className="rounded-xl border border-[var(--p-line)] px-3 py-2.5 text-xs font-semibold text-slate-400 transition hover:border-rose-400/50 hover:text-rose-400">Kaldır</button>
                        )}
                        <p className="w-full text-[10px] text-slate-500">PNG, JPEG, WebP veya GIF</p>
                      </div>
                    </div>
                  </section>

                  <section className={`space-y-4 rounded-[22px] border p-4 sm:p-5 ${koyuTema ? 'border-slate-800 bg-[#121923]/80' : 'border-slate-200 bg-white'}`}>
                    <div>
                      <h3 className="text-sm font-bold">Temel bilgiler</h3>
                      <p className="mt-0.5 text-[10px] text-slate-500">Profilinde görünecek ad ve kısa tanıtım.</p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-[11px] font-semibold text-slate-400">Ad soyad</label>
                        <input type="text" required value={adSoyad} onChange={(e) => setAdSoyad(e.target.value)} className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/10 ${koyuTema ? 'border-slate-700 bg-[#0B1018] text-white' : 'border-slate-200 bg-slate-50 text-slate-900'}`} />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-[11px] font-semibold text-slate-400">Kullanıcı adı</label>
                        <div className={`flex items-center rounded-xl border px-3 ${koyuTema ? 'border-slate-700 bg-[#0B1018]' : 'border-slate-200 bg-slate-50'}`}>
                          <AtSign className="h-4 w-4 shrink-0 text-slate-500" />
                          <input type="text" value={handle} onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20))} placeholder="kullaniciadi" maxLength={20} autoComplete="off" spellCheck={false} className="w-full bg-transparent py-2.5 pl-2 text-sm outline-none" />
                        </div>
                        <p className="mt-1 text-[10px] text-slate-500">{profilKullaniciAdi({ handle }, adSoyad)} · 3–20 karakter</p>
                      </div>
                    </div>
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <label className="text-[11px] font-semibold text-slate-400">Kısa tanıtım</label>
                        <span className="text-[10px] tabular-nums text-slate-500">{bio.length}/160</span>
                      </div>
                      <textarea value={bio} onChange={(e) => setBio(e.target.value.slice(0, 160))} rows={3} maxLength={160} placeholder="İlgi alanlarını, çalışma konunu veya kendini birkaç cümleyle tanıt..." className={`w-full resize-none rounded-xl border px-3.5 py-3 text-sm leading-relaxed outline-none transition focus:border-amber-400 focus:ring-2 focus:ring-amber-400/10 ${koyuTema ? 'border-slate-700 bg-[#0B1018] text-white' : 'border-slate-200 bg-slate-50 text-slate-900'}`} />
                    </div>
                  </section>

                  <section className={`rounded-[22px] border p-4 sm:p-5 ${koyuTema ? 'border-slate-800 bg-[#121923]/80' : 'border-slate-200 bg-white'}`}>
                    <div className="mb-3">
                      <h3 className="text-sm font-bold">Mesleki kimlik ve uzmanlık</h3>
                      <p className="mt-0.5 text-[10px] text-slate-500">Uzmanlık alanlarını seçerek sana daha isabetli haberler önerilmesini sağla.</p>
                    </div>
                    <AkademikKimlikFormu meslek={meslek} setMeslek={setMeslek} unvan={unvan} setUnvan={setUnvan} kurum={kurum} setKurum={setKurum} uzmanliklar={uzmanliklar} setUzmanliklar={setUzmanliklar} koyuTema={koyuTema} />
                  </section>

                  <div className={`sticky bottom-0 z-10 flex items-center justify-between gap-3 rounded-2xl border p-3 backdrop-blur-xl ${koyuTema ? 'border-slate-700 bg-[#0B0E14]/90' : 'border-slate-200 bg-white/90'}`}>
                    <p className="text-[10px] text-slate-500">Değişikliklerin profilinde hemen görünür.</p>
                    <button type="submit" disabled={kaydediliyor} className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-50">
                      {kaydediliyor ? <><span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-950/30 border-t-slate-950" />Kaydediliyor</> : <><Check className="h-3.5 w-3.5" />Değişiklikleri kaydet</>}
                    </button>
                  </div>
                </form>

                <aside className="space-y-3 lg:sticky lg:top-2">
                  <section className={`overflow-hidden rounded-[22px] border ${koyuTema ? 'border-slate-800 bg-[#121923]' : 'border-slate-200 bg-white'}`}>
                    <div className="border-b border-[var(--p-line)] px-4 py-3">
                      <p className="text-[10px] font-bold uppercase tracking-[.16em] text-amber-500">Canlı önizleme</p>
                    </div>
                    <div className="p-4">
                      <div className="flex items-center gap-3">
                        <ProfilAvatar ad={adSoyad} url={avatarUrl} boyut="lg" koyuTema={koyuTema} halka={false} />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold">{adSoyad || 'Ad Soyad'}</p>
                          <p className="truncate text-[11px] text-slate-500">{profilKullaniciAdi({ handle }, adSoyad)}</p>
                        </div>
                      </div>
                      {bio ? <p className="mt-4 whitespace-pre-wrap text-xs leading-relaxed text-slate-400">{bio}</p> : <p className="mt-4 text-xs italic text-slate-500">Kısa tanıtımın burada görünecek.</p>}
                      {(unvan || kurum || meslek) && <div className="mt-4 border-t border-[var(--p-line)] pt-3"><p className="text-xs font-semibold">{unvan || meslek}</p>{kurum && <p className="mt-0.5 text-[11px] text-slate-500">{kurum}</p>}</div>}
                      {uzmanliklar.length > 0 && <div className="mt-4 flex flex-wrap gap-1.5">{uzmanliklar.map((alan) => <span key={alan} className="rounded-full bg-amber-400/10 px-2.5 py-1 text-[10px] font-semibold text-amber-500">{alan}</span>)}</div>}
                    </div>
                  </section>
                  <section className={`rounded-[22px] border p-4 ${koyuTema ? 'border-slate-800 bg-[#121923]/70' : 'border-slate-200 bg-white'}`}>
                    <div className="flex items-center gap-2 text-amber-500"><Sparkles className="h-4 w-4" /><p className="text-xs font-bold">Profil ipucu</p></div>
                    <p className="mt-2 text-[11px] leading-relaxed text-slate-400">Uzmanlık alanlarını doğru seçmen, “Sizin için öneriliyor” bölümündeki haberlerin daha isabetli olmasına yardımcı olur.</p>
                  </section>
                </aside>
              </div>
            </div>
          ) : sekme === 'makaleler' ? (
            <div className="space-y-3">
              <div
                className={`p-3 rounded-xl border space-y-2 ${
                  koyuTema ? 'bg-[#12151C] border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <p className="text-2xs font-bold uppercase tracking-widest text-slate-400">
                  Klasörler
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMakaleKlasorFiltre(0)}
                    className={`px-2.5 py-1 rounded-full text-2xs font-semibold border transition ${
                      makaleKlasorFiltre === 0
                        ? 'bg-amber-400 text-slate-950 border-amber-400'
                        : koyuTema
                        ? 'bg-[#0B0E14] text-slate-300 border-slate-700'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    Tümü
                  </button>
                  {makaleKlasorleri.map((k) => (
                    <span
                      key={k.id}
                      className={`inline-flex items-center rounded-full border text-2xs font-semibold ${
                        makaleKlasorFiltre === k.id
                          ? 'bg-amber-400 text-slate-950 border-amber-400'
                          : koyuTema
                          ? 'bg-[#0B0E14] text-slate-300 border-slate-700'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setMakaleKlasorFiltre(k.id)}
                        className="px-2.5 py-1"
                      >
                        {k.ad}
                      </button>
                      <button
                        type="button"
                        onClick={() => makaleKlasorSil(k)}
                        aria-label={`${k.ad} klasörünü sil`}
                        className="pr-2 pl-0.5 opacity-60 hover:opacity-100"
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={yeniKlasorAd}
                    onChange={(e) => setYeniKlasorAd(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        makaleKlasorEkle();
                      }
                    }}
                    placeholder="Yeni klasör adı"
                    className={`flex-1 min-w-0 px-2.5 py-1.5 text-2xs rounded-lg border ${
                      koyuTema
                        ? 'bg-[#0B0E14] border-slate-700 text-white'
                        : 'bg-white border-slate-200 text-slate-900'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={makaleKlasorEkle}
                    disabled={!yeniKlasorAd.trim()}
                    className="px-2.5 py-1.5 rounded-lg text-2xs font-bold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-40 transition"
                  >
                    Klasör oluştur
                  </button>
                </div>
                {klasorHatasi && <p className="text-2xs text-rose-400">{klasorHatasi}</p>}
              </div>

              {makaleYukleniyor ? (
                <p className="text-xs text-slate-400">Makaleler yükleniyor...</p>
              ) : makaleler.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  Henüz kaydedilmiş okuma makalesi yok. “Okuma Zamanı” bölümünden bir makale
                  açıp “Profile ekle” düğmesini kullanabilirsiniz.
                </div>
              ) : makaleler.filter((m) => !makaleKlasorFiltre || m.klasor_id === makaleKlasorFiltre)
                  .length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  Bu klasörde makale yok. Başka bir klasör seçin veya makale taşıyın.
                </div>
              ) : (
                makaleler
                  .filter((m) => !makaleKlasorFiltre || m.klasor_id === makaleKlasorFiltre)
                  .map((m) => {
                  const yazarlar = Array.isArray(m.authors) ? m.authors : [];
                  return (
                    <div
                      key={m.id}
                      className={`p-4 rounded-xl border flex items-start gap-3 ${
                        koyuTema ? 'bg-[#181C25] border-slate-800' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <BookOpen className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 text-2xs text-slate-400">
                          <span className="font-bold text-amber-400">{m.kategori || 'Okuma'}</span>
                          <span>•</span>
                          <span>{tarihKisa(m.created_at)}</span>
                        </div>
                        <a
                          href={m.url || m.pdf_url || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ fontFamily: 'Georgia, serif' }}
                          className="block text-sm font-bold hover:underline underline-offset-4"
                        >
                          {m.title}
                        </a>
                        {(yazarlar.length > 0 || m.journal || m.year) && (
                          <p className="text-2xs text-slate-400">
                            {yazarlar.join(', ')}
                            {m.journal ? ` · ${m.journal}` : ''}
                            {m.year ? ` · ${m.year}` : ''}
                          </p>
                        )}
                        {m.not_metni && (
                          <p className="text-xs italic text-slate-400 line-clamp-3">{m.not_metni}</p>
                        )}
                      </div>
                      <div className="shrink-0 flex flex-col items-end gap-1.5">
                        <select
                          value={m.klasor_id || ''}
                          onChange={(e) => makaleKlasorDegistir(m.id, e.target.value)}
                          aria-label="Makalenin klasörü"
                          className={`text-2xs rounded-lg border px-1.5 py-1 max-w-[9rem] ${
                            koyuTema
                              ? 'bg-[#0B0E14] border-slate-700 text-slate-200'
                              : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          <option value="">Klasörsüz</option>
                          {makaleKlasorleri.map((k) => (
                            <option key={k.id} value={k.id}>
                              {k.ad}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={async () => {
                            const { error } = await supabase
                              .from('makale_kayitlari')
                              .delete()
                              .eq('id', m.id);
                            if (!error) setMakaleler((prev) => prev.filter((x) => x.id !== m.id));
                          }}
                          aria-label="Makaleyi profilden kaldır"
                          className="p-1.5 text-slate-400 hover:text-rose-500 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : sekme === 'gizlilik' ? (
            <div className="space-y-4">
              {durumMesaj && (
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  <span>{durumMesaj}</span>
                </div>
              )}
              {hataMesaji && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                  <X className="w-4 h-4 shrink-0" />
                  <span>{hataMesaji}</span>
                </div>
              )}

              <div
                className={`p-4 rounded-xl border space-y-3 ${
                  koyuTema ? 'bg-[#12151C] border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold flex items-center gap-1.5">
                      <EyeOff className="w-3.5 h-3.5 text-amber-400" />
                      Profilimi tamamen gizle
                    </p>
                    <p className="mt-1 text-2xs leading-relaxed text-slate-400">
                      Açıkken profiliniz Kişiler panelinde ve aramalarda görünür; ancak takipçi olmayanlar
                      profil içeriğinizi göremez. Takip etmek isteyenler size istek gönderir. Kendi profilinizi
                      her zaman görmeye devam edersiniz.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={gizliProfil}
                    aria-label="Profilimi tamamen gizle"
                    disabled={gizlilikKaydediliyor}
                    onClick={() => gizlilikKaydet({ gizli_profil: !gizliProfil })}
                    className={`shrink-0 relative h-6 w-11 rounded-full transition disabled:opacity-60 ${
                      gizliProfil ? 'bg-amber-400' : koyuTema ? 'bg-slate-700' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
                        gizliProfil ? 'left-[22px]' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>
              </div>

              <div
                className={`p-4 rounded-xl border space-y-2 ${
                  koyuTema ? 'bg-[#12151C] border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <p className="text-xs font-bold">Profilde gizlenecek bölümler</p>
                <p className="text-2xs leading-relaxed text-slate-400">
                  Seçtiğiniz bölümler başka kullanıcılara görünmez. Her seçim anında kaydedilir.
                  Kendi profilinizde bütün bölümleri görmeye devam edersiniz.
                </p>
                <div className="divide-y divide-slate-800/60 pt-1">
                  {GIZLILIK_ALANLARI.map((alan) => {
                    const gizli = gizlilik[alan.id] === true;
                    return (
                      <div key={alan.id} className="flex items-center justify-between gap-3 py-2">
                        <span className="text-xs">{alan.ad}</span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={gizli}
                          aria-label={`${alan.ad} bölümünü gizle`}
                          disabled={gizlilikKaydediliyor}
                          onClick={() => gizlilikAlanDegistir(alan.id)}
                          className={`shrink-0 px-2.5 py-1 rounded-lg text-2xs font-bold border transition disabled:opacity-60 ${
                            gizli
                              ? 'bg-amber-400 border-amber-400 text-slate-950'
                              : koyuTema
                              ? 'border-slate-700 text-slate-300 hover:border-slate-500'
                              : 'border-slate-300 text-slate-600 hover:border-slate-400'
                          }`}
                        >
                          {gizli ? 'Gizli' : 'Açık'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className={`p-4 rounded-xl border space-y-3 ${koyuTema ? 'bg-rose-500/10 border-rose-500/30' : 'bg-rose-50 border-rose-200'}`}>
                <p className="text-xs font-bold flex items-center gap-1.5 text-rose-400">
                  <Trash2 className="w-3.5 h-3.5" />
                  Hesabımı Sil
                </p>
                <p className="text-2xs leading-relaxed text-slate-400">
                  Hesabınız ve tüm verileriniz (profil, kişisel notlar, yorumlar, beğeniler, takip ilişkileri, klasörler, avatar) kalıcı olarak silinir. Bu işlem geri alınamaz.
                </p>

                {!hesapSilAcik ? (
                  <button
                    type="button"
                    onClick={() => { setHesapSilAcik(true); setHesapSilHata(''); }}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-500 text-white hover:bg-rose-400 transition"
                  >
                    Hesabımı Sil
                  </button>
                ) : (
                  <div className="space-y-3">
                    <p className="text-2xs leading-relaxed text-slate-400">
                      Silinecek veriler: profil, kişisel notlar ve yayınlanmış şerhler, yorumlar, beğeniler, öngörü oyları, reaksiyonlar, takip ilişkileri, bildirim abonelikleri ve tercihleri, makale kayıtları ve klasörleri, haber klasörleri, kaynak ve düzeltme önerileri, avatar dosyaları.
                    </p>
                    <div>
                      <label className="block text-2xs font-semibold text-slate-400 mb-1">
                        Onay ifadesi (tam olarak): HESABIMI SİL
                      </label>
                      <input
                        type="text"
                        value={hesapSilIfade}
                        onChange={(e) => setHesapSilIfade(e.target.value)}
                        disabled={hesapSilYukleniyor}
                        className={`w-full px-3 py-2 text-xs border rounded-xl focus:outline-none ${koyuTema ? 'bg-[#12151C] border-slate-700 text-white focus:border-rose-400' : 'bg-white border-slate-200 text-slate-900 focus:border-rose-500'}`}
                      />
                    </div>
                    <div>
                      <label className="block text-2xs font-semibold text-slate-400 mb-1">
                        Hesabın e-posta adresini tekrar girin
                      </label>
                      <input
                        type="email"
                        value={hesapSilEmail}
                        onChange={(e) => setHesapSilEmail(e.target.value)}
                        disabled={hesapSilYukleniyor}
                        className={`w-full px-3 py-2 text-xs border rounded-xl focus:outline-none ${koyuTema ? 'bg-[#12151C] border-slate-700 text-white focus:border-rose-400' : 'bg-white border-slate-200 text-slate-900 focus:border-rose-500'}`}
                      />
                    </div>
                    {hesapSilHata && (
                      <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
                        {hesapSilHata}
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={hesapSilYukleniyor || hesapSilIfade.trim() !== 'HESABIMI SİL' || !hesapSilEmail.trim()}
                        onClick={async () => {
                          setHesapSilYukleniyor(true);
                          setHesapSilHata('');
                          try {
                            const { data: oturumVerisi } = await supabase.auth.getSession();
                            const token = oturumVerisi?.session?.access_token;
                            if (!token) throw new Error('Oturum bulunamadı.');
                            const res = await fetch('/api/hesap/sil', {
                              method: 'POST',
                              headers: {
                                'Content-Type': 'application/json',
                                Authorization: `Bearer ${token}`,
                              },
                              body: JSON.stringify({
                                onayIfadesi: hesapSilIfade.trim(),
                                email: hesapSilEmail.trim(),
                              }),
                            });
                            const sonuc = await res.json().catch(() => ({}));
                            if (!res.ok) throw new Error(sonuc.error || 'Hesap silinemedi.');
                            // Silinmiş Auth hesabında sunucu taraflı signOut
                            // hata verebilir; bu yüzden yalnızca yerel oturumu
                            // temizleyen scope:'local' kullanılır ve başarısız
                            // olursa yerel depolama elle temizlenir.
                            try {
                              await supabase.auth.signOut({ scope: 'local' });
                            } catch (signOutHatasi) {
                              console.warn('[hesap/sil] signOut hatası:', signOutHatasi?.message || signOutHatasi);
                            }
                            try {
                              Object.keys(window.localStorage || {}).forEach((anahtar) => {
                                if (
                                  anahtar.startsWith('sb-') ||
                                  anahtar.toLowerCase().includes('supabase') ||
                                  anahtar.startsWith('perspektif_')
                                ) {
                                  window.localStorage.removeItem(anahtar);
                                }
                              });
                            } catch {}
                            try {
                              Object.keys(window.sessionStorage || {}).forEach((anahtar) => {
                                if (anahtar.startsWith('perspektif_')) {
                                  window.sessionStorage.removeItem(anahtar);
                                }
                              });
                            } catch {}
                            setHesapSilAcik(false);
                            setHesapSilIfade('');
                            setHesapSilEmail('');
                            kapat();
                          } catch (err) {
                            setHesapSilHata(err?.message || 'Hesap silinemedi.');
                          } finally {
                            setHesapSilYukleniyor(false);
                          }
                        }}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-500 text-white hover:bg-rose-400 disabled:opacity-50 transition"
                      >
                        {hesapSilYukleniyor ? 'Siliniyor...' : 'Hesabı Kalıcı Olarak Sil'}
                      </button>
                      <button
                        type="button"
                        disabled={hesapSilYukleniyor}
                        onClick={() => {
                          setHesapSilAcik(false);
                          setHesapSilIfade('');
                          setHesapSilEmail('');
                          setHesapSilHata('');
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition disabled:opacity-50 ${koyuTema ? 'border-slate-700 text-slate-300 hover:bg-slate-800' : 'border-slate-300 text-slate-600 hover:bg-slate-100'}`}
                      >
                        Vazgeç
                      </button>
                    </div>
                  </div>
                )}
              </div>

            </div>
          ) : sekme === 'gizliSerhler' ? (
            <div className="space-y-3">
              <p className={`text-xs ${koyuTema ? 'text-slate-400' : 'text-slate-500'}`}>Anonim yayınladığınız uzman şerhleri. Bu liste yalnızca size görünür.</p>
              {(kayitlar || []).filter((k) => k.herkese_acik && k.anonim).length === 0 ? (
                <div className={`p-8 text-center text-xs rounded-xl border ${koyuTema ? 'bg-[#12151C] border-slate-800' : 'bg-white border-slate-200'} ${koyuTema ? 'text-slate-400' : 'text-slate-500'}`}>
                  Henüz anonim şerh yok.
                </div>
              ) : (
                (kayitlar || [])
                  .filter((k) => k.herkese_acik && k.anonim)
                  .map((k) => {
                    const haber = (haberler || []).find((h) => h.id === k.haber_id);
                    return (
                      <div key={k.id || k.haber_id} className={`p-4 rounded-xl border ${koyuTema ? 'bg-[#12151C] border-slate-800' : 'bg-white border-slate-200'}`}>
                        {haber?.baslik && (
                          <p className={`text-xs2 font-bold ${koyuTema ? 'text-amber-400' : 'text-amber-600'}`}>{haber.baslik}</p>
                        )}
                        {k.kisisel_not && <p className="text-xs leading-relaxed mt-1.5">{k.kisisel_not}</p>}
                        <p className={`text-2xs mt-2 ${koyuTema ? 'text-slate-400' : 'text-slate-500'}`}>{k.updated_at ? new Date(k.updated_at).toLocaleDateString('tr-TR') : ''}</p>
                      </div>
                    );
                  })
              )}
            </div>
          ) : sekme === 'bildirimler' ? (
            <div className="space-y-4">
              <div
                className={`p-4 rounded-xl border space-y-3 ${
                  koyuTema ? 'bg-[#12151C] border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-amber-400" />
                  Hangi konularda bildirim almak istersiniz?
                </p>
                <p className="text-2xs leading-relaxed text-slate-400">
                  Hiç konu seçmezseniz bütün konulardaki bildirimleri alırsınız.
                  Seçim yaptığınızda yalnızca o konulardaki bildirimler gelir.
                </p>

                {bildirimYukleniyor ? (
                  <p className="text-xs text-slate-400">Tercihler yükleniyor...</p>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {KONULAR.map((konu) => {
                        const secili = (bildirimTercih.konular || []).includes(konu.id);
                        const acik = acikBildirimKategori === konu.id;
                        return (
                          <button
                            key={konu.id}
                            type="button"
                            aria-pressed={secili}
                            disabled={bildirimKaydediliyor}
                            onClick={() => {
                              bildirimKonuDegistir(konu.id);
                              setAcikBildirimKategori(acik ? null : konu.id);
                            }}
                            className={`px-2.5 py-1 rounded-lg text-2xs font-bold border transition disabled:opacity-60 ${
                              secili
                                ? 'bg-amber-400 border-amber-400 text-slate-950'
                                : koyuTema
                                ? 'border-slate-700 text-slate-300 hover:border-slate-500'
                                : 'border-slate-300 text-slate-600 hover:border-slate-400'
                            }`}
                          >
                            {konu.ad}
                          </button>
                        );
                      })}
                    </div>
                    {acikBildirimKategori &&
                      (KONULAR.find((k) => k.id === acikBildirimKategori)?.altKonular || []).length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pl-2 pt-1">
                          {KONULAR.find((k) => k.id === acikBildirimKategori).altKonular.map((alt) => {
                            const secili = (bildirimTercih.konular || []).includes(alt.id);
                            return (
                              <button
                                key={alt.id}
                                type="button"
                                aria-pressed={secili}
                                disabled={bildirimKaydediliyor}
                                onClick={() => bildirimKonuDegistir(alt.id)}
                                className={`px-2.5 py-1 rounded-lg text-2xs font-bold border transition disabled:opacity-60 ${
                                  secili
                                    ? 'bg-amber-400 border-amber-400 text-slate-950'
                                    : koyuTema
                                    ? 'border-slate-700 text-slate-300 hover:border-slate-500'
                                    : 'border-slate-300 text-slate-600 hover:border-slate-400'
                                }`}
                              >
                                {alt.ad}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    {(bildirimTercih.konular || []).length > 0 && (
                      <button
                        type="button"
                        disabled={bildirimKaydediliyor}
                        onClick={() => bildirimTercihKaydet({ ...bildirimTercih, konular: [] })}
                        className="text-2xs font-semibold text-slate-400 hover:text-amber-400"
                      >
                        Seçimi temizle (bütün konular)
                      </button>
                    )}
                  </>
                )}
              </div>

              <div
                className={`p-4 rounded-xl border space-y-3 ${
                  koyuTema ? 'bg-[#12151C] border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-amber-400" />
                  Takip edilen aktörler
                </p>
                <p className="text-2xs leading-relaxed text-slate-400">
                  İsim girip ekleyin. Haberlerde bu aktörler geçtiğinde işaretlenir.
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={aktorInput}
                    onChange={(e) => setAktorInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') aktorEkle(); }}
                    placeholder="Örn: Erdoğan, Putin"
                    className={`flex-1 px-3 py-2 text-xs border rounded-xl focus:outline-none ${
                      koyuTema ? 'bg-[#12151C] border-slate-700 text-white focus:border-amber-400' : 'bg-white border-slate-200 text-slate-900 focus:border-slate-900'
                    }`}
                  />
                  <button type="button" onClick={aktorEkle} className="px-3 py-2 text-xs font-bold rounded-xl bg-amber-400 text-slate-950">Ekle</button>
                </div>
                {takipAktorler.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {takipAktorler.map((a) => (
                      <button key={a} type="button" onClick={() => aktorKaldir(a)} className="text-2xs px-2.5 py-1 rounded-lg border border-[var(--p-line)] text-[var(--p-ink-soft)] hover:border-rose-400 hover:text-rose-400">
                        {a} ×
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div
                className={`p-4 rounded-xl border space-y-3 ${
                  koyuTema ? 'bg-[#12151C] border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold">Kritik gelişme bildirimleri</p>
                    <p className="mt-1 text-2xs leading-relaxed text-slate-400">
                      Kapalıysa yalnızca kritik olmayan bildirimler gelir.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={bildirimTercih.kritik}
                    disabled={bildirimKaydediliyor}
                    onClick={() => bildirimTercihKaydet({ ...bildirimTercih, kritik: !bildirimTercih.kritik })}
                    className={`shrink-0 relative h-6 w-11 rounded-full transition disabled:opacity-60 ${
                      bildirimTercih.kritik ? 'bg-amber-400' : koyuTema ? 'bg-slate-700' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
                        bildirimTercih.kritik ? 'left-[22px]' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-start justify-between gap-3 pt-2 border-t border-slate-800/40">
                  <div className="min-w-0">
                    <p className="text-xs font-bold">Sabah 09:00 brifingi</p>
                    <p className="mt-1 text-2xs leading-relaxed text-slate-400">
                      Kapalıysa sabah brifing bildirimi gelmez.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={bildirimTercih.sabah}
                    disabled={bildirimKaydediliyor}
                    onClick={() => bildirimTercihKaydet({ ...bildirimTercih, sabah: !bildirimTercih.sabah })}
                    className={`shrink-0 relative h-6 w-11 rounded-full transition disabled:opacity-60 ${
                      bildirimTercih.sabah ? 'bg-amber-400' : koyuTema ? 'bg-slate-700' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
                        bildirimTercih.sabah ? 'left-[22px]' : 'left-0.5'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div
                className={`rounded-2xl border p-4 space-y-3 ${
                  koyuTema ? 'bg-[#181C25] border-slate-800' : 'bg-amber-50/60 border-amber-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-amber-400" />
                  <span className="text-xs2 font-bold uppercase tracking-widest text-amber-400">
                    TAKİP ETTİĞİM KİŞİLER ({takipEdilenler.length})
                  </span>
                </div>

                {takipVerisi?.beniTakipEdenler && (
                  <p className="text-2xs text-slate-400 leading-relaxed">
                    Sizi {takipVerisi.beniTakipEdenler.kisi} kişi takip ediyor ·
                    bildirimi açık cihaz: {takipVerisi.beniTakipEdenler.abonelik}
                    {!
                      takipVerisi.beniTakipEdenler.vapidHazir &&
                      ' · ⚠️ Bildirim altyapısı (VAPID) yapılandırılmamış'
                    }
                  </p>
                )}

                {takipYukleniyor && !takipVerisi ? (
                  <p className="text-xs text-slate-400">Takip listeniz yükleniyor...</p>
                ) : takipEdilenler.length === 0 ? (
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Henüz kimseyi takip etmiyorsunuz. Üstteki “Kişiler” sekmesinden
                    akademisyenleri ve uzmanları takip edebilirsiniz.
                  </p>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-2">
                    {takipEdilenler.map((k) => (
                      <div
                        key={k.id}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                          koyuTema ? 'bg-[#141820] border-slate-800' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">{k.ad_soyad}</p>
                          <p className="text-2xs text-slate-400 truncate">
                            {[k.unvan, k.kurum].filter(Boolean).join(' • ') || 'Okuyucu'}
                            {' • '}
                            {takipSayilari[k.id] || 0} takipçi
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => uzmanTakipDegistir?.(k.id)}
                          className="shrink-0 px-2 py-1 rounded-lg text-2xs font-bold border border-slate-700 text-slate-300 hover:border-rose-400/60 hover:text-rose-300 transition"
                        >
                          Bırak
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-400" />
                  <span className="text-xs2 font-bold uppercase tracking-widest text-amber-400">
                    TAKİP AKIŞI ({takipAkisi.length})
                  </span>
                </div>

                {takipYukleniyor && !takipVerisi ? (
                  <p className="text-xs text-slate-400">Akış yükleniyor...</p>
                ) : takipAkisi.length === 0 ? (
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Takip ettiğiniz kişilerin yayınladığı uzman görüşü henüz yok. Yeni bir
                    şerh yayınladıklarında burada ve akışta görünecek.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {takipAkisi.map((s) => (
                      <div
                        key={s.id}
                        onClick={() => {
                          if (s.haberler) {
                            habereGit(s.haberler);
                          }
                        }}
                        className={`p-3.5 rounded-xl border cursor-pointer transition space-y-1.5 ${
                          koyuTema
                            ? 'bg-[#181C25] border-slate-800 hover:border-slate-700'
                            : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs2 font-bold text-amber-400 truncate">
                            {s.yazar_adi || 'Uzman'}
                            {s.yazar_unvan ? ` · ${s.yazar_unvan}` : ''}
                          </span>
                          <span className="text-2xs text-slate-500 shrink-0">
                            {tarihKisa(s.updated_at)}
                          </span>
                        </div>
                        {s.haberler?.baslik && (
                          <p className="text-xs2 font-semibold text-amber-400 truncate">
                            {s.haberler.baslik}
                          </p>
                        )}
                        {s.alinti_metni && (
                          <blockquote className="border-l-2 border-amber-400 pl-3 text-xs italic opacity-85">
                            "{s.alinti_metni}"
                          </blockquote>
                        )}
                        {s.kisisel_not && (
                          <p className="text-xs leading-relaxed line-clamp-3">{s.kisisel_not}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
