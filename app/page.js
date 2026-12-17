'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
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
  Eye,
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
  MoreHorizontal,
  Share2,
  GraduationCap,
  BadgeCheck,
  PenLine,
  ShieldCheck,
  Lock,
  Loader2,
  Send,
} from 'lucide-react';
import { supabase, supabaseYapilandirildi } from '../lib/supabase';
import { aramaFiltresiOlustur } from '../lib/metin';
import { KONULAR, KATEGORILER, konuBul, konuEtiketi, altKonuBul, ustKonuId } from '../lib/konular';
import { haberOneriProfiliOlustur, haberOneriSkoru } from '../lib/haberOnerileri';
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
import GunlukOkumaModulu from '../components/GunlukOkumaModulu';
import UlkeProfilLinkleri from '../components/UlkeProfilLinkleri';
import SecilebilirHaberMetni from '../components/SecilebilirHaberMetni';


const KATEGORI_STIL = {
  'Türkiye': { dot: 'bg-rose-600', badge: 'bg-rose-50 text-rose-800 border-rose-200/70' },
  'Dış Politika': { dot: 'bg-amber-500', badge: 'bg-amber-50 text-slate-800 border-amber-200/70' },
  'Ortadoğu & Avrasya': { dot: 'bg-amber-600', badge: 'bg-amber-50 text-slate-800 border-amber-200/70' },
  'Ekonomi': { dot: 'bg-emerald-700', badge: 'bg-emerald-50 text-emerald-900 border-emerald-200/70' },
};

// Kavram sözlüğü: haber metinlerinde geçen terimler burada açıklanır.
// Anahtarlar küçük harf olmalıdır (Türkçe küçük harfe çevrilerek aranır).
import { KAVRAM_SOZLUGU } from '../lib/kavramSozlugu';

// Uzun terimler önce aranır: "çok taraflılık" tek başına "taraflılık"a bölünmesin.
const KAVRAM_ANAHTARLARI = Object.keys(KAVRAM_SOZLUGU).sort((a, b) => b.length - a.length);

const SERIF = { fontFamily: 'Georgia, "Times New Roman", Times, serif' };
const SAYFA_BOYUTU = 25;

// Üst menüdeki tek "Analiz Araçları" açılır menüsü.
// Yeni sayfalar buradan keşfedilir; ekran kalabalıklaşmaz.
const ANALIZ_ARACLARI = [
  { ad: 'Ülke Profilleri', aciklama: 'Canlı ülke verisi ve arşiv', href: '/ulke', ikon: ArrowLeftRight },
  { ad: 'Kavram Sözlüğü', aciklama: 'Terimler ve ilgili haberler', href: '/kavramlar', ikon: BookOpen },
  { ad: 'Gündem Takvimi', aciklama: 'Resmî ve tahmini tarihler', href: '/takvim', ikon: Calendar },
];
const GUN_SAAT_DILIMI = 'Europe/Istanbul';
const ONGORU_GUN_MS = 24 * 60 * 60 * 1000;


function ongoruSonGunMs(ongoru, haberTarihi) {
  const ham = ongoru?.hedef_tarih || ongoru?.gecerlilik_tarihi || ongoru?.son_degerlendirme_tarihi;
  const hedef = Date.parse(String(ham || ''));
  if (Number.isFinite(hedef)) {
    const gunSonu = new Date(hedef);
    gunSonu.setUTCHours(23, 59, 59, 999);
    return gunSonu.getTime();
  }
  const baslangic = Date.parse(ongoru?.olusturma_tarihi || haberTarihi || '');
  return Number.isFinite(baslangic) ? baslangic + ONGORU_GUN_MS - 1 : NaN;
}

function ongoruDurumGorunumu(ongoru, haberTarihi, simdi = Date.now()) {
  const durum = ongoru?.durum || 'bekliyor';
  const sonGun = ongoruSonGunMs(ongoru, haberTarihi);
  return durum === 'belirsiz' && Number.isFinite(sonGun) && simdi < sonGun ? 'bekliyor' : durum;
}

function ongoruTarihGorunumu(ongoru, haberTarihi) {
  const ham = ongoru?.hedef_tarih || ongoru?.gecerlilik_tarihi;
  const tarih = Date.parse(String(ham || ''));
  const ms = Number.isFinite(tarih) ? tarih : ongoruSonGunMs(ongoru, haberTarihi);
  return Number.isFinite(ms) ? new Date(ms).toLocaleDateString('tr-TR') : 'Belirlenmedi';
}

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

// Ana kategoriler tek tek durur; "Siyaset & Diplomasi" gibi birleşik ad yoktur.
// Her ana kategorinin alt başlıkları vardır ve yalnızca kategori seçilince açılır.
const KONU_GRUPLARI = [
  { id: 'Tümü', ad: 'Tüm Konular', ids: [] },
  { id: 'turkiye', ad: 'Türkiye Gündemi', ids: ['turkiye'] },
  { id: 'siyaset-diplomasi', ad: 'Siyaset & Diplomasi', ids: ['siyaset', 'diplomasi'] },
  { id: 'ekonomi-finans', ad: 'Ekonomi & Finans', ids: ['ekonomi', 'finans', 'ticaret', 'sanayi'] },
  { id: 'guvenlik-savunma', ad: 'Güvenlik & Savunma', ids: ['guvenlik', 'savunma'] },
  { id: 'enerji-cevre', ad: 'Enerji & Çevre', ids: ['enerji', 'cevre'] },
  { id: 'teknoloji-dijital', ad: 'Teknoloji & Dijital', ids: ['teknoloji', 'dijital'] },
  { id: 'hukuk-yonetisim', ad: 'Hukuk & Yönetişim', ids: ['hukuk', 'yonetim', 'kamu'] },
  { id: 'toplum-politikalari', ad: 'Toplum Politikaları', ids: ['toplum', 'saglik', 'goc'] },
  { id: 'bolgesel-kuresel', ad: 'Bölgesel & Küresel Düzen', ids: ['bolge', 'kuresel'] },
];
const TEMATIK_EKSENLER = KONU_GRUPLARI;

function konuBulKimlik(id) {
  for (const kategori of KATEGORILER) {
    if (kategori.id === id) return kategori;
    const alt = kategori.altKonular.find((a) => a.id === id);
    if (alt) return { ...alt, ustId: kategori.id, ustAd: kategori.ad };
  }
  return null;
}

function haberTemasiBul(haber) {
  const anaKonu = konuBul(haber);
  // Türkiye iç gündemi, model eski "siyaset/ekonomi" ekseni döndürse bile
  // ayrı Türkiye filtresinde ve alt başlığında görünmelidir.
  if (anaKonu.id === 'turkiye') return altKonuBul(haber) || anaKonu;
  if (haber.konu_ekseni) {
    const eslesen = konuBulKimlik(haber.konu_ekseni);
    if (eslesen) return eslesen;
  }
  return anaKonu;
}

// "Hukuk" ya da "Hukuk · Uluslararası Hukuk" gibi okunur ad.
function eksenAdi(id) {
  const konu = konuBulKimlik(id);
  if (!konu) return null;
  return konu.ustAd ? `${konu.ustAd} · ${konu.ad}` : konu.ad;
}

// Seçili eksen bir alt başlık ise ana kategorisini döndürür.
function seciliKategoriBul(eksenId) {
  if (KONU_GRUPLARI.some((g) => g.id === eksenId)) return null;
  const ustId = ustKonuId(eksenId);
  if (!ustId) return null;
  return KATEGORILER.find((k) => k.id === ustId) || null;
}

// Birleşik filtre grupları birden fazla ana kategori içerir; alt başlıkların
// tamamı kategori bazında gösterilir. Tekil alt başlık seçiminde üst kategori açılır.
function seciliKategorileriBul(eksenId) {
  const grup = KONU_GRUPLARI.find((g) => g.id === eksenId);
  if (grup) return KATEGORILER.filter((kategori) => grup.ids.includes(kategori.id));
  const kategori = seciliKategoriBul(eksenId);
  return kategori ? [kategori] : [];
}

// Ana kategori seçilirse tüm alt başlıkları, alt başlık seçilirse yalnız onu eşler.
function haberEksenEslesiyor(haber, eksenId) {
  if (eksenId === 'Tümü') return true;
  const grup = KONU_GRUPLARI.find((g) => g.id === eksenId);
  if (grup) return grup.ids.includes(konuBul(haber).id);
  const ustId = ustKonuId(eksenId);
  if (!ustId) return false;
  if (konuBul(haber).id !== ustId) return false;
  if (eksenId === ustId) return true;
  return altKonuBul(haber)?.id === eksenId;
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
  if (u.includes('hurriyet.com.tr')) return 'Hürriyet';
  if (u.includes('ntv.com.tr')) return 'NTV';
  if (u.includes('cnnturk.com')) return 'CNN Türk';
  if (u.includes('milliyet.com.tr')) return 'Milliyet';
  if (u.includes('t24.com.tr')) return 'T24';
  if (u.includes('cumhuriyet.com.tr')) return 'Cumhuriyet';
  if (u.includes('birgun.net')) return 'BirGün';
  if (u.includes('medyascope')) return 'Medyascope';
  if (u.includes('dunya.com')) return 'Dünya';
  if (u.includes('foreignpolicy.com')) return 'Foreign Policy';
  if (u.includes('ecfr.eu')) return 'ECFR';
  if (u.includes('warontherocks.com')) return 'War on the Rocks';
  if (u.includes('al-monitor.com')) return 'Al-Monitor';
  if (u.includes('themoscowtimes.com')) return 'The Moscow Times';
  if (u.includes('news.un.org')) return 'UN News';
  if (u.includes('crisisgroup.org')) return 'Crisis Group';
  try {
    return new URL(url).hostname.replace('www.', '').split('.').at(0) || '';
  } catch {
    return '';
  }
}

// Kilit aktörlerin birbiriyle ilişkisini kısa metin olarak verir.
function aktorIliskileriniBul(haber, haberler) {
  const adlar = (Array.isArray(haber?.kilit_aktorler) ? haber.kilit_aktorler : [])
    .map((a) => String(a).split('(')[0].trim())
    .filter(Boolean);
  if (adlar.length < 2) return [];

  const harita = new Map();
  const ekle = (a, b, tur) => {
    if (!a || !b || a === b) return;
    if (!adlar.includes(a) || !adlar.includes(b)) return;
    const anahtar = [a, b].sort().join('||');
    if (!harita.has(anahtar)) harita.set(anahtar, { a, b, tur: tur || 'birlikte geçti' });
  };
  const temizAd = (x) => String(x || '').split('(')[0].trim();

  (Array.isArray(haber?.aktor_iliskileri) ? haber.aktor_iliskileri : []).forEach((r) =>
    ekle(temizAd(r?.aktor_a), temizAd(r?.aktor_b), r?.tur)
  );
  (Array.isArray(haberler) ? haberler : []).forEach((h) => {
    if (!h || String(h.id) === String(haber?.id)) return;
    (Array.isArray(h.aktor_iliskileri) ? h.aktor_iliskileri : []).forEach((r) =>
      ekle(temizAd(r?.aktor_a), temizAd(r?.aktor_b), r?.tur)
    );
  });

  if (harita.size === 0) {
    (Array.isArray(haberler) ? haberler : []).forEach((h) => {
      if (!h || String(h.id) === String(haber?.id)) return;
      const ortak = adlar.filter((a) => (h.kilit_aktorler || []).some((x) => temizAd(x) === a));
      for (let i = 0; i < ortak.length; i += 1) {
        for (let j = i + 1; j < ortak.length; j += 1) ekle(ortak[i], ortak[j], 'birlikte geçti');
      }
    });
  }

  return Array.from(harita.values()).slice(0, 4);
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


const HaberKarti = React.memo(function HaberKarti({
  h, karanlik, kritik, onemli, oncuHaber, okundu, secili,
  kayitliMi, kayitKlasoru, notVarMi, kisiselNot, onerilenMi,
  ongoruDurum, begenildi, bSayi, ySayi, hKonu, tema, stil, kaynak,
  uzmanSerhiVar, takipte, dosyamSekmesi, baglantiliHaberler = [],
  onOpen, onFilterTema, onLike, onArchive,
}) {
  return (
<div className={`p-story-layout ${baglantiliHaberler.length ? 'has-related-stories' : ''}`}>
<article
    onClick={() => onOpen(h, 'analiz')}
    className={`group p-story p-story-card cv-auto transition-all cursor-pointer ${kritik ? "p-importance-critical" : onemli ? "p-importance-high" : "p-importance-standard"} ${oncuHaber ? "p-featured-story" : "p-story-row"} ${secili ? "p-story-selected" : ""} ${okundu ? "p-story-read" : ""}`}
  >
    <div className="flex items-center justify-between gap-2 mb-2.5">
      <div className="flex items-center gap-1.5 flex-wrap">
        <span
          className="text-2xs font-bold uppercase tracking-wider text-[var(--p-ink-soft)]"
        >
          {hKonu}
        </span>
        {tema.id !== 'Tümü' && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onFilterTema(tema.id);
            }}
            title={`${tema.ad} alt başlığındaki tüm haberleri filtrele`}
            className="text-2xs font-semibold text-[var(--p-ink-soft)] transition hover:text-amber-500"
          >
            <span className="mr-1 text-[var(--p-ink-soft)]">·</span>{tema.ad}
          </button>
        )}
        {(kritik || onemli) && <span className={`importance-indicator ${kritik ? 'importance-critical' : 'importance-high'}`} title={kritik ? 'Kritik önem' : 'Yüksek önem'} aria-label={kritik ? 'Kritik önem' : 'Yüksek önem'} />}
        {uzmanSerhiVar && (
          <span
            className={`text-2xs font-bold px-2 py-0.5 rounded-md border ${
              karanlik
                ? 'text-amber-300 bg-amber-500/15 border-amber-500/30'
                : 'text-slate-800 bg-amber-100 border-amber-300'
            }`}
          >
            🎓 Uzman Şerhi Var
          </span>
        )}
        {ongoruDurum === 'tuttu' && (
          <span
            className={`inline-flex items-center gap-1 text-2xs font-bold px-2 py-0.5 rounded-md border ${
              karanlik ? 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30' : 'text-emerald-800 bg-emerald-50 border-emerald-200'
            }`}
          >
            <CheckCircle2 className="w-3 h-3 text-emerald-500" />
            <span>Öngörü Tuttu</span>
          </span>
        )}
        {ongoruDurum === 'degisti' && (
          <span
            className={`inline-flex items-center gap-1 text-2xs font-semibold px-2 py-0.5 rounded-md border ${
              karanlik ? 'text-slate-300 bg-slate-800 border-slate-700' : 'text-slate-600 bg-slate-100 border-slate-200'
            }`}
          >
            <AlertCircle className="w-3 h-3" />
            <span>Senaryo Değişti</span>
          </span>
        )}
        {takipte && (
          <span
            className={`inline-flex items-center gap-1 text-2xs font-bold px-2 py-0.5 rounded-md border ${
              karanlik
                ? 'text-amber-300 bg-amber-500/15 border-amber-500/30'
                : 'text-amber-600 bg-amber-50 border-amber-200'
            }`}
          >
            <Bookmark className="w-3 h-3" />
            <span>Takipte</span>
          </span>
        )}
        {dosyamSekmesi && (
          <span
            className={`inline-flex items-center gap-1 text-2xs font-semibold px-2 py-0.5 rounded-md ${
              karanlik ? 'text-amber-300 bg-amber-500/20' : 'text-amber-600 bg-amber-50'
            }`}
          >
            <Folder className="w-2.5 h-2.5" />
            <span>{kayitKlasoru}</span>
          </span>
        )}
        {onerilenMi && (
          <span
            className={`text-2xs font-semibold px-2 py-0.5 rounded-md ${
              karanlik ? 'text-amber-300 bg-amber-500/20' : 'text-amber-600 bg-amber-50'
            }`}
          >
            Sizin için öneriliyor
          </span>
        )}
      </div>
      <span className="text-xs2 text-slate-400 shrink-0">
        {kaynak && `${kaynak} • `}
        {new Date(h.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}{' '}
        {new Date(h.created_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
        {` • ~${Math.max(1, Math.round(((h.baslik || '').split(/\s+/).length + (h.net_bilgi || '').split(/\s+/).length) / 200))} dk okuma`}
      </span>
    </div>
    <h2
      style={SERIF}
      className={`p-story-title font-bold leading-[1.12] tracking-[-0.025em] mb-3 transition ${
        karanlik ? 'text-white group-hover:text-amber-200' : 'text-slate-950 group-hover:text-amber-950'
      }`}
    >
      {h.baslik}
    </h2>
    <p className={`p-story-summary leading-relaxed mb-4 text-[var(--p-ink-soft)]`}>
      {h.net_bilgi}
    </p>

     {notVarMi && (
      <div
        className={`mb-3.5 px-3 py-1.5 border-l-2 text-xs italic ${
          karanlik ? 'border-amber-400 bg-amber-500/10 text-slate-300' : 'border-amber-500 bg-amber-50/40 text-slate-700'
        }`}
      >
        Not: {kisiselNot}
      </div>
    )}
     <div
      className={`flex items-center justify-between pt-3 border-t text-xs ${
        karanlik ? 'border-slate-800/80' : 'border-slate-100'
      }`}
    >
      <div className="flex items-center gap-1.5">
        <span
          className={`font-bold inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform text-[var(--p-ink)]`}
        >
          <span>Dosyayı Aç</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        </span>
      </div>
       <div className="flex items-center gap-3 text-slate-400">
        <button
          onClick={(e) => onLike(e, h.id)}
          className={`inline-flex items-center gap-1 transition ${
            begenildi ? 'text-rose-500 font-bold' : karanlik ? 'hover:text-slate-200' : 'hover:text-slate-700'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${begenildi ? 'fill-rose-500' : ''}`} />
          {bSayi > 0 && <span className="text-xs2">{bSayi}</span>}
        </button>
        <span className="inline-flex items-center gap-1">
          <MessageSquare className="w-3.5 h-3.5" />
          {ySayi > 0 && <span className="text-xs2">{ySayi}</span>}
        </span>
        <button
          onClick={(e) => onArchive(e, h)}
          className={`transition ${
            kayitliMi ? (karanlik ? 'text-amber-400' : 'text-amber-500') : karanlik ? 'hover:text-slate-200' : 'hover:text-slate-700'
          }`}
        >
          <Bookmark className={`w-3.5 h-3.5 ${kayitliMi ? (karanlik ? 'fill-amber-400' : 'fill-amber-500') : ''}`} />
        </button>
      </div>
    </div>
  </article>
  {baglantiliHaberler.length > 0 && (
    <aside className="p-related-stories" aria-label="Aynı konudaki önceki gelişmeler">
      <div className="p-related-heading">
        <span className="p-related-kicker">DOSYA BAĞLANTISI</span>
        <h3>Bu hikâyenin önceki adımları</h3>
        <p>Bu haberden önce aynı olayla ilgili yayımlanan gelişmeler.</p>
      </div>
      <div className="p-related-list">
        {baglantiliHaberler.slice(0, 3).map((ilgili) => (
          <button
            key={ilgili.id}
            type="button"
            className="p-related-item"
            onClick={(e) => { e.stopPropagation(); onOpen(ilgili, 'analiz'); }}
          >
            <span className="p-related-date">
              {new Date(ilgili.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}
            </span>
            <span className="p-related-title">{ilgili.baslik}</span>
            <ChevronRight className="p-related-arrow w-3.5 h-3.5" />
          </button>
        ))}
      </div>
    </aside>
  )}
</div>
  );
}, (onceki, sonraki) =>
  Object.keys(sonraki).every((anahtar) => {
    if (anahtar === 'tema') return onceki.tema?.id === sonraki.tema?.id && onceki.tema?.ad === sonraki.tema?.ad;
    if (anahtar === 'stil') return onceki.stil?.dot === sonraki.stil?.dot && onceki.stil?.badge === sonraki.stil?.badge;
    return Object.is(onceki[anahtar], sonraki[anahtar]);
  })
);

export default function PerspektifGazete() {
  const veriYenilemeRef = useRef(false);
  const [sekme, setSekme] = useState('gunluk');
  const [kategori, setKategori] = useState('Tümü');
  const [tematikEksen, setTematikEksen] = useState('Tümü');
  // Hızlı gündem seçimi yalnızca açık sayfa oturumu boyunca tutulur.
  const [hizliGundem, setHizliGundem] = useState('tumu');
  const [sadeceKritik, setSadeceKritik] = useState(false);
  const [dahaFazlaAcik, setDahaFazlaAcik] = useState(false);
  const [analizMenuAcik, setAnalizMenuAcik] = useState(false);
  const [haberler, setHaberler] = useState([]);
  const [cevrimdisi, setCevrimdisi] = useState(false);
  const [haftalik, setHaftalik] = useState(null);
  const [haftaliklar, setHaftaliklar] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [dahaFazlaYukleniyor, setDahaFazlaYukleniyor] = useState(false);
  const [dahaFazlaVar, setDahaFazlaVar] = useState(true);
  const [karanlik, setKaranlik] = useState(true);

  const [filtreliArsivHaberler, setFiltreliArsivHaberler] = useState(null);
  const [filtreYukleniyor, setFiltreYukleniyor] = useState(false);
  const [filtreKategorisi, setFiltreKategorisi] = useState('konular');

  const [aramaMetni, setAramaMetni] = useState('');
  const [arsivAramaSonuclari, setArsivAramaSonuclari] = useState(null);
  const [araniyor, setAraniyor] = useState(false);
  const [aramaKaynak, setAramaKaynak] = useState('');
  const [aramaTarih, setAramaTarih] = useState('tumu');
  const aramaInputRef = useRef(null);
  const [aramaGenis, setAramaGenis] = useState(false);
  useEffect(() => { if (aramaGenis) aramaInputRef.current?.focus(); }, [aramaGenis]);

  const [detay, setDetay] = useState(null);
  const [modalAcik, setModalAcik] = useState(false);
  const [cekmeY, setCekmeY] = useState(0);
  const cekmeRef = useRef(null);
  const [aktifBolum, setAktifBolum] = useState('analiz');
  const [okunanlar, setOkunanlar] = useState([]);
  const [mesaj, setMesaj] = useState('');
  const [surecAnalizi, setSurecAnalizi] = useState({ haberId: null, metin: '', hata: '' });
  const [surecAnaliziYukleniyor, setSurecAnaliziYukleniyor] = useState(false);
  const [ongoruUretiliyor, setOngoruUretiliyor] = useState(false);
  const [saat, setSaat] = useState(Date.now());

  const [tunelKonu, setTunelKonu] = useState('');
  const [tunelIkinciAktor, setTunelIkinciAktor] = useState('');
  const [kiyasSeciciAcik, setKiyasSeciciAcik] = useState(false);
  const [tunelHaberler, setTunelHaberler] = useState([]);
  const [tunelIliskiliHaberler, setTunelIliskiliHaberler] = useState([]);
  const [tunelYukleniyor, setTunelYukleniyor] = useState(false);
  const [takipEdilenAktorler, setTakipEdilenAktorler] = useState([]);
  const [aktorTakipIsleniyor, setAktorTakipIsleniyor] = useState(false);

  const [ongoruOylari, setOngoruOylari] = useState({ katiliyorum: 0, gerceklesmez: 0 });
  const [kullaniciOngoruOyu, setKullaniciOngoruOyu] = useState(null);
  const [oyIsleniyor, setOyIsleniyor] = useState(false);


  const [makaleler, setMakaleler] = useState([]);
  const [makaleYorum, setMakaleYorum] = useState('');
  const [makalelerYukleniyor, setMakalelerYukleniyor] = useState(false);
  const [makaleAnalizleri, setMakaleAnalizleri] = useState({});
  const [makaleAnalizYukleniyor, setMakaleAnalizYukleniyor] = useState(null);
  // Profile ekleme penceresi: kategori ve klasör seçimi.
  const [profilMakaleHedef, setProfilMakaleHedef] = useState(null);
  const [profilMakaleKategori, setProfilMakaleKategori] = useState('');
  const [profilMakaleKlasor, setProfilMakaleKlasor] = useState('');
  const [profilMakaleYeniKlasor, setProfilMakaleYeniKlasor] = useState('');
  const [makaleKlasorleri, setMakaleKlasorleri] = useState([]);
  const [profilMakaleKaydediliyor, setProfilMakaleKaydediliyor] = useState(false);

  const [sesDurumu, setSesDurumu] = useState({
    aktif: false,
    duraklatildi: false,
    hazirlaniyor: false,
    durumMetni: '',
    tur: null,
    baslik: '',
    metin: '',
  });
  const [okumaHizi, setOkumaHizi] = useState(1);
  const okumaHiziRef = useRef(1);
  const sesOturumRef = useRef(0);
  const sesCumlelerRef = useRef([]);
  const sesIndeksRef = useRef(0);
  const brifingAudioRef = useRef(null);
  const brifingAudioUrlRef = useRef(null);
  const brifingAudioCacheRef = useRef({ metin: '', blob: null });

  const [brifingYukleniyor, setBrifingYukleniyor] = useState(false);
  const [brifingMetni, setBrifingMetni] = useState('');
  const [brifingTarihi, setBrifingTarihi] = useState('');
  const [brifingKisiselMi, setBrifingKisiselMi] = useState(false);
  const [brifingAcik, setBrifingAcik] = useState(false);

  const [bildirimAktif, setBildirimAktif] = useState(false);
  const [bildirimOnayModal, setBildirimOnayModal] = useState(false);
  const [bildirimIslemde, setBildirimIslemde] = useState(false);
  const [uygulamaBildirimleri, setUygulamaBildirimleri] = useState([]);
  const [bildirimPanelAcik, setBildirimPanelAcik] = useState(false);
  const [bildirimlerYukleniyor, setBildirimlerYukleniyor] = useState(false);
  const [takipOngoruleriHaberler, setTakipOngoruleriHaberler] = useState([]);

  // "Ana Ekrana Ekle": tarayıcının kurulum isteği ve adım adım rehber.
  const [kurulumIstemi, setKurulumIstemi] = useState(null);
  const [kurulumModalAcik, setKurulumModalAcik] = useState(false);
  const [onboardingAcik, setOnboardingAcik] = useState(false);
  const [onboardingAdim, setOnboardingAdim] = useState(1);
  const [onboardingModu, setOnboardingModu] = useState('ziyaretci');
  const [onboardingSecili, setOnboardingSecili] = useState([]);
  const [onboardingAktorler, setOnboardingAktorler] = useState('');
  const [onboardingBildirim, setOnboardingBildirim] = useState(true);
  const [onboardingKaydediliyor, setOnboardingKaydediliyor] = useState(false);
  const [authHazir, setAuthHazir] = useState(false);
  const [kullaniciIlgiKonulari, setKullaniciIlgiKonulari] = useState([]);
  const [kullaniciTercihleriHazir, setKullaniciTercihleriHazir] = useState(false);
  const [kurulumYuklendi, setKurulumYuklendi] = useState(false);
  const [kurulumPlatform, setKurulumPlatform] = useState('masaustu');

  const [kullanici, setKullanici] = useState(null);
  const [kullaniciAdSoyad, setKullaniciAdSoyad] = useState('');
  const [kullaniciProfil, setKullaniciProfil] = useState(null);
  const [profilMerkeziAcik, setProfilMerkeziAcik] = useState(false);
  const [takipEdilenIdler, setTakipEdilenIdler] = useState([]);
  const [takipSayilari, setTakipSayilari] = useState({});
  const [takipIstekIdler, setTakipIstekIdler] = useState([]);
  const [gelenTakipIstekleri, setGelenTakipIstekleri] = useState([]);
  const [uzmanSerhliHaberIdler, setUzmanSerhliHaberIdler] = useState(new Set());
  const [sadeceTakipEdilenUzmanlar, setSadeceTakipEdilenUzmanlar] = useState(false);
  const [profilModalId, setProfilModalId] = useState(null);
  const [hesapMenuAcik, setHesapMenuAcik] = useState(false);

  // Geri tuşu gezinmesi için referanslar.
  const detayRef = useRef(null);
  const toastTimerRef = useRef(null);
  const yorumInputRef = useRef(null);
  const profilModalIdRef = useRef(null);
  const profilMerkeziAcikRef = useRef(false);
  const oncekiProfilModalRef = useRef(null);
  const oncekiProfilMerkeziRef = useRef(false);
  const profilDuzenlemeGecisiRef = useRef(false);
  const profilHaberGecisiRef = useRef(null);
  const oncekiDetayRef = useRef(null);

  const [authModal, setAuthModal] = useState(false);
  const [authMod, setAuthMod] = useState('giris');
  const [adSoyad, setAdSoyad] = useState('');
  const [kayitMeslek, setKayitMeslek] = useState('');
  const [kayitUnvan, setKayitUnvan] = useState('');
  const [kayitKurum, setKayitKurum] = useState('');
  const [kayitUzmanliklar, setKayitUzmanliklar] = useState([]);
  const [email, setEmail] = useState('');
  const [sifre, setSifre] = useState('');
  const [sifreTekrar, setSifreTekrar] = useState('');
  const [sifreGorunur, setSifreGorunur] = useState(false);
  const [authYukleniyor, setAuthYukleniyor] = useState(false);

  // Şifre sıfırlama bağlantısından gelen kullanıcıdan yeni şifre istenir.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = window.location.hash || '';
    const sorgu = window.location.search || '';
    if (hash.includes('type=recovery') || sorgu.includes('sifre=sifirla')) {
      setAuthMod('yeniSifre');
      setAuthModal(true);
    }
  }, []);

  const [kayitlarMap, setKayitlarMap] = useState({});
  const [alintilar, setAlintilar] = useState([]);
  // Kayıtlar sunucudan okunmadan yazma yapılmaz: boş harita, kişisel notu siler.
  const [kayitlarYuklendi, setKayitlarYuklendi] = useState(false);

  useEffect(() => {
    const alintiKaydedildi = (event) => {
      const yeni = event?.detail;
      if (yeni?.id) setAlintilar((onceki) => [yeni, ...onceki.filter((x) => x.id !== yeni.id)]);
    };
    window.addEventListener('perspektif:alinti-kaydedildi', alintiKaydedildi);
    return () => window.removeEventListener('perspektif:alinti-kaydedildi', alintiKaydedildi);
  }, []);
  const [arsivHaberler, setArsivHaberler] = useState([]);
  const [ilgiHaberleri, setIlgiHaberleri] = useState([]);
  const [aktifNot, setAktifNot] = useState('');
  const [serhAnonim, setSerhAnonim] = useState(false);
  const [aktifKlasor, setAktifKlasor] = useState('Genel');
  const [kaydetmeHedefi, setKaydetmeHedefi] = useState(null);
  const [kaydetmeKlasoru, setKaydetmeKlasoru] = useState('Genel');
  const [kaydetmeYeniKlasor, setKaydetmeYeniKlasor] = useState('');
  const [kaydetmeIsleniyor, setKaydetmeIsleniyor] = useState(false);
  const [acikPanel, setAcikPanel] = useState(null);
  const [kopyalandi, setKopyalandi] = useState(false);
  const [kaynakcaKopyalandi, setKaynakcaKopyalandi] = useState(false);
  const [duyuru, setDuyuru] = useState('');
  const [filtrePanelAcik, setFiltrePanelAcik] = useState(false);
  const [bultenMenuAcik, setBultenMenuAcik] = useState(true);
  const [mobileBultenAcik, setMobileBultenAcik] = useState(false);
  const [aktorArama, setAktorArama] = useState('');
  const [yeniKlasorInputAcik, setYeniKlasorInputAcik] = useState(false);
  const [yeniKlasorAdi, setYeniKlasorAdi] = useState('');
  const [notKaydediliyor, setNotKaydediliyor] = useState(false);
  const [aktifUzmanSerhleri, setAktifUzmanSerhleri] = useState([]);
  const [gunlukOkumaAcik, setGunlukOkumaAcik] = useState(false);
  // Kişisel akış: kullanıcının akışından çıkardığı kaynaklar ve takip ettiği öngörüler.
  const [gorunumYuklendi, setGorunumYuklendi] = useState(false);
  const [gizliKaynaklar, setGizliKaynaklar] = useState([]);
  const [dbKaynakAdlari, setDbKaynakAdlari] = useState([]);
  const [sonOkunanlar, setSonOkunanlar] = useState([]);
  const [takipEdilenOngoruler, setTakipEdilenOngoruler] = useState([]);
  const [sadeceTakiptekiOngoruler, setSadeceTakiptekiOngoruler] = useState(false);
  const [ongoruGorunumFiltresi, setOngoruGorunumFiltresi] = useState('tumu');

  const [dosyamKlasorFiltre, setDosyamKlasorFiltre] = useState('Tümü');
  const [dosyamDurumFiltre, setDosyamDurumFiltre] = useState('tumu');
  const [dosyamArama, setDosyamArama] = useState('');
  const [sentezYukleniyor, setSentezYukleniyor] = useState(false);
  const [dosyaSentezRaporu, setDosyaSentezRaporu] = useState(null);
  const [haberKlasorleri, setHaberKlasorleri] = useState([]);
  const [yeniHaberKlasoru, setYeniHaberKlasoru] = useState('');
  const [haberKlasoruOlusturuluyor, setHaberKlasoruOlusturuluyor] = useState(false);

  const [begeniSayilari, setBegeniSayilari] = useState({});
  const [kullaniciBegenileri, setKullaniciBegenileri] = useState(new Set());
  const [yorumSayilari, setYorumSayilari] = useState({});
  const [aktifYorumlar, setAktifYorumlar] = useState([]);
  const [yeniYorum, setYeniYorum] = useState('');
  const [yorumGonderiliyor, setYorumGonderiliyor] = useState(false);
  // Şerh ve yorum reaksiyonları (beğeni / beğenmeme).
  const [reaksiyonSayilari, setReaksiyonSayilari] = useState({});
  const [kullaniciReaksiyonlari, setKullaniciReaksiyonlari] = useState({});

  useEffect(() => {
    if (!kullanici?.id) {
      setTakipEdilenAktorler([]);
      setKullaniciIlgiKonulari([]);
      setKullaniciTercihleriHazir(false);
      return;
    }
    let iptal = false;
    (async () => {
      const { data } = await supabase
        .from('bildirim_tercihleri')
        .select('konular, aktorler')
        .eq('user_id', kullanici.id)
        .maybeSingle();
      if (!iptal) {
        const liste = Array.isArray(data?.aktorler) ? data.aktorler : [];
        setTakipEdilenAktorler(liste);
        setKullaniciIlgiKonulari(Array.isArray(data?.konular) ? data.konular : []);
        setKullaniciTercihleriHazir(Boolean(data));
        try { localStorage.setItem('perspektif_takip_aktorler', JSON.stringify(liste)); } catch {}
      }
    })();
    return () => { iptal = true; };
  }, [kullanici?.id]);

  useEffect(() => {
    if (!kullanici?.id || !kullaniciTercihleriHazir) return;
    let iptal = false;
    (async () => {
      try {
        const basliklar = await yetkiBasligi();
        const res = await fetch('/api/haftalik-kisisel', { headers: basliklar, cache: 'no-store' });
        const sonuc = await res.json().catch(() => ({}));
        if (iptal) return;
        if (res.ok && sonuc?.haftalik) {
          setHaftalik(sonuc.haftalik);
          setHaftaliklar([sonuc.haftalik]);
        } else if (res.status === 404) {
          setHaftalik(null);
          setHaftaliklar([]);
        } else if (!res.ok) {
          console.warn('Kişisel haftalık analiz alınamadı:', sonuc?.error || res.status);
        }
      } catch (error) {
        console.warn('Kişisel haftalık analiz alınamadı:', error?.message || error);
      }
    })();
    return () => { iptal = true; };
  }, [kullanici?.id, kullaniciTercihleriHazir, kullaniciIlgiKonulari, takipEdilenAktorler]);

  useEffect(() => {
    if (!gorunumYuklendi || !authHazir) return;
    let iptal = false;

    if (kullanici?.id) {
      // Yeni hesaplarda onboarding tamamlanma durumu tarayıcıya değil,
      // kullanıcının kendi tercih kaydına bağlanır. Böylece aynı cihazdaki
      // ikinci bir hesap da ilgi alanlarını seçebilir.
      (async () => {
        const { data, error } = await supabase
          .from('bildirim_tercihleri')
          .select('user_id')
          .eq('user_id', kullanici.id)
          .maybeSingle();
        if (iptal || error || data) return;
        setOnboardingModu('uye');
        setOnboardingAdim(1);
        setOnboardingAcik(true);
      })();
    } else {
      try {
        const ziyaretciTamam = localStorage.getItem('perspektif_karsilama_ziyaretci_v2') === '1';
        if (!ziyaretciTamam && !localStorage.getItem('perspektif_onboarding')) {
          setOnboardingModu('ziyaretci');
          setOnboardingAcik(true);
        }
      } catch {}
    }

    return () => { iptal = true; };
  }, [gorunumYuklendi, authHazir, kullanici?.id]);

  const kategoriler = TEMATIK_EKSENLER.map((k) => k.ad);
  const seciliKategori = seciliKategoriBul(tematikEksen);
  const seciliKategoriler = seciliKategorileriBul(tematikEksen);

  useEffect(() => {
    const durumGuncelle = () => setCevrimdisi(!navigator.onLine);
    durumGuncelle();
    window.addEventListener('online', durumGuncelle);
    window.addEventListener('offline', durumGuncelle);
    return () => {
      window.removeEventListener('online', durumGuncelle);
      window.removeEventListener('offline', durumGuncelle);
    };
  }, []);

  // Akış açıkken yeni haberleri periyodik olarak al; sekme yeniden görünür
  // olduğunda da beklemeden yenile. Arka plan yenilemesi ekranı sıfırlamaz.
  useEffect(() => {
    const yenile = () => {
      if (document.visibilityState === 'visible') verileriGetir({ sessiz: true });
    };
    document.addEventListener('visibilitychange', yenile);
    const aralik = window.setInterval(yenile, 60_000);
    return () => {
      document.removeEventListener('visibilitychange', yenile);
      window.clearInterval(aralik);
    };
  }, []);

  useEffect(() => {
    verileriGetir();
    // Kaynak gizleme listesinde tüm kaynaklar görünsün diye veritabanındaki
    // tüm kaynak URL'lerini (sayfalı) topla. Yalnızca ilk sayfadaki haberler
    // değil, tüm kaynaklar listelenir.
    (async () => {
      try {
        const adlar = new Set();
        let baslangic = 0;
        const boyut = 1000;
        while (true) {
          const { data } = await supabase
            .from('haberler')
            .select('kaynak_url')
            .range(baslangic, baslangic + boyut - 1);
          if (!data || data.length === 0) break;
          data.forEach((satir) => {
            const ad = kaynakAdiBul(satir?.kaynak_url);
            if (ad) adlar.add(ad);
          });
          if (data.length < boyut) break;
          baslangic += boyut;
        }
        setDbKaynakAdlari(Array.from(adlar));
      } catch (e) {
        console.error(e);
      }
    })();
    if (typeof window !== 'undefined') {
      try {
        setOkunanlar(JSON.parse(localStorage.getItem('perspektif_okunanlar') || '[]'));
        const kayitliTema = localStorage.getItem('perspektif_tema');
        if (kayitliTema === 'light') setKaranlik(false);
        else setKaranlik(true);

        const kayitliGizli = localStorage.getItem('perspektif_gizli_kaynaklar');
        if (kayitliGizli) {
          const liste = JSON.parse(kayitliGizli);
          if (Array.isArray(liste)) setGizliKaynaklar(liste);
        }
        const kayitliSonOkunanlar = localStorage.getItem('perspektif_son_okunanlar');
        if (kayitliSonOkunanlar) {
          const liste = JSON.parse(kayitliSonOkunanlar);
          if (Array.isArray(liste)) setSonOkunanlar(liste);
        }
        const kayitliTakip = localStorage.getItem('perspektif_ongoru_takip');
        if (kayitliTakip) {
          const liste = JSON.parse(kayitliTakip);
          if (Array.isArray(liste)) setTakipEdilenOngoruler(liste);
        }

        // Sayfa yenilendiğinde nerede kalındıysa oraya dön.
        const gorunum = JSON.parse(sessionStorage.getItem('perspektif_gorunum') || 'null');
        if (gorunum && typeof gorunum === 'object') {
          if (gorunum.sekme) setSekme(gorunum.sekme);
          if (gorunum.kategori) setKategori(gorunum.kategori);
          if (gorunum.tematikEksen) setTematikEksen(gorunum.tematikEksen);
          if (typeof gorunum.sadeceKritik === 'boolean') setSadeceKritik(gorunum.sadeceKritik);
          if (typeof gorunum.sadeceTakiptekiOngoruler === 'boolean')
            setSadeceTakiptekiOngoruler(gorunum.sadeceTakiptekiOngoruler);
          if (typeof gorunum.aramaMetni === 'string') setAramaMetni(gorunum.aramaMetni);
          if (gorunum.profilModalId) setProfilModalId(gorunum.profilModalId);
          if (gorunum.detayId) window.__perspektifBekleyenHaber = gorunum.detayId;
        }
        setGorunumYuklendi(true);
      } catch {
        setGorunumYuklendi(true);
      }

      const params = new URLSearchParams(window.location.search);
      // Dış bağlantıdan gelen sekme: /?sekme=haftalik gibi.
      const urlSekme = params.get('sekme');
      if (urlSekme) setSekme(urlSekme);
      const urlKategori = params.get('kategori');
      if (urlKategori) setKategori(urlKategori);
      const urlEksen = params.get('tematikEksen');
      if (urlEksen) setTematikEksen(urlEksen);
      const urlProfil = params.get('profil');
      if (urlProfil) {
        setProfilModalId(urlProfil);
        params.delete('profil');
        const temizUrl = params.toString();
        window.history.replaceState(window.history.state || {}, '', temizUrl ? `/?${temizUrl}` : '/');
      }
      if (params.get('kritik') === '1') setSadeceKritik(true);
      if (params.get('brifing') === '1') {
        sabahBrifingiBaslat(true);
        window.history.replaceState({}, '', '/');
      }
      const authHata = params.get('authHata');
      if (authHata) {
        uyari(decodeURIComponent(authHata));
        params.delete('authHata');
        const temiz = params.toString();
        window.history.replaceState({}, '', temiz ? `${window.location.pathname}?${temiz}` : window.location.pathname);
      }
      // `?haber=<id>` aşağıdaki derin bağlantı efekti tarafından açılır;
      // burada ikinci kez işaretlenirse haber iki kez açılıyordu.

      if ('serviceWorker' in navigator) {
        // Telefonda ana ekrana eklenen uygulama eski kodu önbellekten
        // açabiliyor. Yeni sürüm devralınca sayfa bir kez yenilenir.
        const eskiKontrolcu = navigator.serviceWorker.controller;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (!eskiKontrolcu) return;
          if (sessionStorage.getItem('perspektif_sw_yenilendi')) return;
          sessionStorage.setItem('perspektif_sw_yenilendi', '1');
          window.location.reload();
        });

        navigator.serviceWorker
          .register('/sw.js')
          .then(async (reg) => {
            // Yeni service worker sürümünü hemen ara.
            reg.update().catch(() => {});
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
      setAuthHazir(true);
    }).catch(() => setAuthHazir(true));

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user || null;
      setAuthHazir(true);
      setKullanici(u);
      if (u) kullaniciVerileriniGetir(u);
      else {
        setKullaniciAdSoyad('');
        setKullaniciProfil(null);
        setTakipEdilenIdler([]);
        setTakipSayilari({});
        setTakipIstekIdler([]);
        setGelenTakipIstekleri([]);
        setUzmanSerhliHaberIdler(new Set());
        setSadeceTakipEdilenUzmanlar(false);
        setKayitlarMap({});
        setKayitlarYuklendi(false);
        setArsivHaberler([]);
        setIlgiHaberleri([]);
        setHaberKlasorleri([]);
        setKullaniciBegenileri(new Set());
        setDosyaSentezRaporu(null);
        setHaftalik(null);
        setHaftaliklar([]);
      }
    });

    function escKapat(e) {
      if (e.key === 'Escape') haberiKapat();
    }
    window.addEventListener('keydown', escKapat);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener('keydown', escKapat);
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      if (brifingAudioRef.current) brifingAudioRef.current.pause();
      if (brifingAudioUrlRef.current) URL.revokeObjectURL(brifingAudioUrlRef.current);
    };
  }, []);

  // Kurulum isteğini yakala: tarayıcı kendi penceresini açmadan önce saklarız.
  // Kurulumu bizim düğmemiz başlatır, böylece kullanıcı adres çubuğunu aramak zorunda kalmaz.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const ua = window.navigator.userAgent || '';
    if (/iphone|ipad|ipod/i.test(ua)) setKurulumPlatform('ios');
    else if (/android/i.test(ua)) setKurulumPlatform('android');
    else setKurulumPlatform('masaustu');

    const tekBasina =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    setKurulumYuklendi(tekBasina);

    function kurulumIsteği(e) {
      e.preventDefault();
      setKurulumIstemi(e);
    }
    function kuruldu() {
      setKurulumYuklendi(true);
      setKurulumIstemi(null);
      setKurulumModalAcik(false);
    }

    window.addEventListener('beforeinstallprompt', kurulumIsteği);
    window.addEventListener('appinstalled', kuruldu);
    return () => {
      window.removeEventListener('beforeinstallprompt', kurulumIsteği);
      window.removeEventListener('appinstalled', kuruldu);
    };
  }, []);

  // Tek düğme: tarayıcı istemi varsa onu açar, yoksa adım rehberini gösterir.
  async function uygulamayiYukle() {
    setDahaFazlaAcik(false);

    if (kurulumYuklendi) {
      setKurulumModalAcik(true);
      return;
    }

    if (kurulumIstemi) {
      try {
        kurulumIstemi.prompt();
        const secim = await kurulumIstemi.userChoice;
        setKurulumIstemi(null);
        if (secim?.outcome === 'accepted') {
          setKurulumYuklendi(true);
          uyari('Perspektif365 ana ekranınıza eklendi.');
          return;
        }
      } catch {
        setKurulumIstemi(null);
      }
    }

    setKurulumModalAcik(true);
  }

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

  // Haber detayı açıkken arka planı sabitle; kapanınca aynı kaydırma
  // konumunu geri yükle. Detay nesnesi güncellense bile kilit yeniden kurulmaz.
  useEffect(() => {
    if (typeof window === 'undefined' || !detay) return;

    const kaydirmaY = window.scrollY || window.pageYOffset || 0;
    const body = document.body;
    const html = document.documentElement;
    const oncekiStiller = {
      bodyOverflow: body.style.overflow,
      bodyPosition: body.style.position,
      bodyTop: body.style.top,
      bodyLeft: body.style.left,
      bodyRight: body.style.right,
      bodyWidth: body.style.width,
      htmlOverflow: html.style.overflow,
    };

    body.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${kaydirmaY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
    html.style.overflow = 'hidden';

    return () => {
      body.style.overflow = oncekiStiller.bodyOverflow;
      body.style.position = oncekiStiller.bodyPosition;
      body.style.top = oncekiStiller.bodyTop;
      body.style.left = oncekiStiller.bodyLeft;
      body.style.right = oncekiStiller.bodyRight;
      body.style.width = oncekiStiller.bodyWidth;
      html.style.overflow = oncekiStiller.htmlOverflow;
      window.scrollTo(0, kaydirmaY);
    };
  }, [Boolean(detay)]);

  // Referansları güncel tut: popstate işleyicisi güncel durumu görsün.
  useEffect(() => { detayRef.current = detay; }, [detay]);
  useEffect(() => { profilModalIdRef.current = profilModalId; }, [profilModalId]);
  useEffect(() => { profilMerkeziAcikRef.current = profilMerkeziAcik; }, [profilMerkeziAcik]);

  // Geri tuşu: açık haber/profil modallarını kapat, uygulamadan çıkmayı engelle.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    function onPop() {
      let profildenHabereDonus = false;
      if (detayRef.current) {
        profildenHabereDonus = Boolean(profilHaberGecisiRef.current);
        if (profilHaberGecisiRef.current) profilHaberGecisiRef.current = null;
        setMakaleler([]);
        setMakaleYorum('');
        setMakaleAnalizleri({});
        requestAnimationFrame(() => setModalAcik(false));
        setCekmeY(0);
        // Geri tuşuyla kapanınca URL ve kayıtlı görünüm temizlenir;
        // aksi halde yenilemede aynı haber tekrar açılıyordu.
        try { window.__perspektifBekleyenHaber = null; } catch {}
        try {
          const g = JSON.parse(sessionStorage.getItem('perspektif_gorunum') || 'null');
          if (g && typeof g === 'object') {
            g.detayId = null;
            sessionStorage.setItem('perspektif_gorunum', JSON.stringify(g));
          }
        } catch {}
        try {
          const url = new URL(window.location.href);
          url.searchParams.delete('haber');
          const yeni = url.searchParams.toString();
          window.history.replaceState(
          { ...(window.history.state || {}), view: 'app' },
          '',
          yeni ? `${url.pathname}?${yeni}` : url.pathname
        );
        } catch {}
        setTimeout(() => setDetay(null), 430);
      }
      if (profilModalIdRef.current && !profildenHabereDonus) setProfilModalId(null);
      if (profilMerkeziAcikRef.current && !profildenHabereDonus) setProfilMerkeziAcik(false);
    }
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Profil modalı açılıp kapanırken geçmişe kayıt ekle/çıkar.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onceki = oncekiProfilModalRef.current;
    if (profilModalId && !onceki) {
      if (window.history.state?.view !== 'profil') {
        window.history.pushState({ view: 'profil' }, '', window.location.pathname + window.location.search);
      }
    }
    if (!profilModalId && onceki) {
      if (!profilDuzenlemeGecisiRef.current && !profilHaberGecisiRef.current && window.history.state?.view === 'profil') {
        window.history.back();
      }
    }
    oncekiProfilModalRef.current = profilModalId;
  }, [profilModalId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onceki = oncekiProfilMerkeziRef.current;
    if (profilMerkeziAcik && !onceki) {
      if (profilDuzenlemeGecisiRef.current) {
        window.history.replaceState(
          { ...(window.history.state || {}), view: 'profilMerkezi' },
          '',
          window.location.pathname + window.location.search
        );
        profilDuzenlemeGecisiRef.current = false;
      } else if (window.history.state?.view !== 'profilMerkezi') {
        window.history.pushState({ view: 'profilMerkezi' }, '', window.location.pathname + window.location.search);
      }
    }
    if (!profilMerkeziAcik && onceki) {
      if (window.history.state?.view === 'profilMerkezi') {
        window.history.back();
      }
    }
    oncekiProfilMerkeziRef.current = profilMerkeziAcik;
  }, [profilMerkeziAcik]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.tema = karanlik ? 'karanlik' : 'aydinlik';
  }, [karanlik]);

  function temaDegistir() {
    const yeni = !karanlik;
    setKaranlik(yeni);
    try {
      localStorage.setItem('perspektif_tema', yeni ? 'dark' : 'light');
    } catch {}
  }

  // Kişisel akış tercihleri kalıcı: kaynaklar ve takip edilen öngörüler.
  useEffect(() => {
    // Kayıtlı tercihler okunmadan boş listeyle üzerine yazma.
    if (!gorunumYuklendi) return;
    try {
      localStorage.setItem('perspektif_gizli_kaynaklar', JSON.stringify(gizliKaynaklar));
    } catch {}
  }, [gizliKaynaklar, gorunumYuklendi]);

  useEffect(() => {
    if (!gorunumYuklendi) return;
    try {
      localStorage.setItem('perspektif_ongoru_takip', JSON.stringify(takipEdilenOngoruler));
    } catch {}
  }, [takipEdilenOngoruler, gorunumYuklendi]);

    useEffect(() => {
    if (!kullanici?.id) return;
    let iptal = false;
    (async () => {
      const { data, error } = await supabase
        .from('ongoru_takipleri')
        .select('haber_id')
        .eq('user_id', kullanici.id);
      if (iptal || error) return;
      const veritabaniIdleri = (data || []).map((x) => x.haber_id).filter(Boolean);
      let yerelIdler = [];
      try {
        const kayitli = JSON.parse(localStorage.getItem('perspektif_ongoru_takip') || '[]');
        if (Array.isArray(kayitli)) yerelIdler = kayitli.filter(Boolean);
      } catch {}
      const idler = [...new Set([...veritabaniIdleri, ...yerelIdler])];
      setTakipEdilenOngoruler(idler);
      const eksikler = yerelIdler.filter((id) => !veritabaniIdleri.includes(id));
      if (eksikler.length) {
        await supabase.from('ongoru_takipleri').upsert(
          eksikler.map((haber_id) => ({ user_id: kullanici.id, haber_id })),
          { onConflict: 'user_id,haber_id', ignoreDuplicates: true }
        );
      }
    })();
    return () => { iptal = true; };
  }, [kullanici?.id]);

  useEffect(() => {
    if (!kullanici?.id) {
      setUygulamaBildirimleri([]);
      return;
    }
    let iptal = false;
    async function yukle() {
      setBildirimlerYukleniyor(true);
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.access_token) return;
        const res = await fetch('/api/bildirim/uygulama', {
          headers: { Authorization: `Bearer ${session.access_token}` },
          cache: 'no-store',
        });
        const json = await res.json().catch(() => ({}));
        if (!iptal && res.ok) setUygulamaBildirimleri(json.bildirimler || []);
      } catch {}
      finally { if (!iptal) setBildirimlerYukleniyor(false); }
    }
    yukle();
    const aralik = window.setInterval(yukle, 60000);
    return () => { iptal = true; window.clearInterval(aralik); };
  }, [kullanici?.id]);

  useEffect(() => {
    if (takipEdilenOngoruler.length === 0) {
      setTakipOngoruleriHaberler([]);
      return;
    }
    let iptal = false;
    (async () => {
      const { data, error } = await supabase
        .from('haberler')
        .select('*')
        .in('id', takipEdilenOngoruler);
      if (!iptal && !error) {
        const liste = (data || []).filter((h) => h.ongoruler?.tahmin);
        liste.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        setTakipOngoruleriHaberler(liste);
      }
    })();
    return () => { iptal = true; };
  }, [takipEdilenOngoruler]);

// Filtre durumu URL'de saklanır: paylaşılabilir ve yenilemede korunur.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (kategori && kategori !== 'Tümü') params.set('kategori', kategori);
    else params.delete('kategori');
    if (tematikEksen && tematikEksen !== 'Tümü') params.set('tematikEksen', tematikEksen);
    else params.delete('tematikEksen');
    if (sadeceKritik) params.set('kritik', '1');
    else params.delete('kritik');
    const yeni = params.toString();
    const url = yeni ? `${window.location.pathname}?${yeni}` : window.location.pathname;
    // Filtre URL'sini güncellerken açık modalın gezinme durumunu koru.
    window.history.replaceState(
      { ...(window.history.state || {}) },
      '',
      url
    );
  }, [kategori, tematikEksen, sadeceKritik]);

  // Görünüm durumu: sekme, filtreler, açık haber ve profil. Yenilemede geri gelir.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    // İlk açılışta kayıtlı görünüm okunmadan üzerine yazma.
    if (!gorunumYuklendi) return;
    try {
      sessionStorage.setItem(
        'perspektif_gorunum',
        JSON.stringify({
          sekme,
          kategori,
          tematikEksen,
          sadeceKritik,
          sadeceTakiptekiOngoruler,
          aramaMetni,
          detayId: detay?.id || null,
          profilModalId: profilModalId || null,
        })
      );
    } catch {}
  }, [
    sekme,
    kategori,
    tematikEksen,
    sadeceKritik,
    sadeceTakiptekiOngoruler,
    aramaMetni,
    detay?.id,
    profilModalId,
    gorunumYuklendi,
  ]);

  // Kaydırma konumu: ana akışta nerede kalındıysa oradan devam edilir.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let bekliyor = false;
    function kaydet() {
      // Modal açıkken body sabitlenir; bu sırada 0 değerini kaydetme.
      if (detayRef.current || bekliyor) return;
      bekliyor = true;
      requestAnimationFrame(() => {
        bekliyor = false;
        try {
          sessionStorage.setItem('perspektif_kaydirma', String(window.scrollY || 0));
        } catch {}
      });
    }
    window.addEventListener('scroll', kaydet, { passive: true });
    return () => window.removeEventListener('scroll', kaydet);
  }, []);

  useEffect(() => {
    if (yukleniyor || typeof window === 'undefined') return;
    const y = Number(sessionStorage.getItem('perspektif_kaydirma') || '0');
    if (Number.isFinite(y) && y > 0) {
      requestAnimationFrame(() => window.scrollTo(0, y));
    }
  }, [yukleniyor]);

  // Yenilemeden sonra açık haberi veri geldiğinde geri aç.
  useEffect(() => {
    if (typeof window === 'undefined' || yukleniyor) return;
    const bekleyenId = window.__perspektifBekleyenHaber;
    if (!bekleyenId) return;
    const hedef = haberler.find((h) => h.id === bekleyenId);
    if (!hedef) return;
    window.__perspektifBekleyenHaber = null;
    haberiAc(hedef, 'analiz');
  }, [haberler, yukleniyor]);

  async function uygulamaBildirimleriniYenile() {
    if (!kullanici?.id) return;
    setBildirimlerYukleniyor(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        const res = await fetch('/api/bildirim/uygulama', {
          headers: { Authorization: `Bearer ${session.access_token}` },
          cache: 'no-store',
        });
        const json = await res.json().catch(() => ({}));
        if (res.ok) setUygulamaBildirimleri(json.bildirimler || []);
      }
    } catch {}
    finally { setBildirimlerYukleniyor(false); }
  }

  async function uygulamaBildiriminiAc(bildirim) {
    if (!bildirim) return;
    if (!bildirim.read_at && kullanici?.id) {
      const simdi = new Date().toISOString();
      setUygulamaBildirimleri((onceki) => onceki.map((x) => x.id === bildirim.id ? { ...x, read_at: simdi } : x));
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.access_token) {
          await fetch('/api/bildirim/uygulama', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
            body: JSON.stringify({ id: bildirim.id }),
          });
        }
      } catch {}
    }
    setBildirimPanelAcik(false);
    const hedef = typeof bildirim.url === 'string' && bildirim.url.startsWith('/') && !bildirim.url.startsWith('//') ? bildirim.url : '/';
    window.location.href = hedef;
  }

  async function uygulamaBildirimlerininTumunuOku() {
    if (!kullanici?.id) return;
    const simdi = new Date().toISOString();
    setUygulamaBildirimleri((onceki) => onceki.map((x) => x.read_at ? x : { ...x, read_at: simdi }));
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        await fetch('/api/bildirim/uygulama', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
          body: JSON.stringify({ tumunuOku: true }),
        });
      }
    } catch {}
  }

  async function ongoruTakipDegistir(id) {
    if (!id) return;
    const takipte = takipEdilenOngoruler.includes(id);
    setTakipEdilenOngoruler((onceki) =>
      takipte ? onceki.filter((x) => x !== id) : [...onceki, id]
    );
    if (kullanici?.id) {
      const islem = takipte
        ? supabase.from('ongoru_takipleri').delete().eq('user_id', kullanici.id).eq('haber_id', id)
        : supabase.from('ongoru_takipleri').upsert({ user_id: kullanici.id, haber_id: id }, { onConflict: 'user_id,haber_id', ignoreDuplicates: true });
      const { error } = await islem;
      if (error) {
        setTakipEdilenOngoruler((onceki) =>
          takipte ? [...onceki, id] : onceki.filter((x) => x !== id)
        );
        uyari('Öngörü takip tercihi kaydedilemedi. Lütfen tekrar deneyin.');
        return;
      }
    }
    uyari(takipte ? 'Öngörü takipten çıkarıldı.' : kullanici?.id ? 'Öngörü takibe alındı. Sonuç bildirimleri bu öngörü için gönderilecek.' : 'Öngörü bu cihazda takibe alındı. Sonuç bildirimlerini hesabına kaydetmek için giriş yapmalısın.');
  }

  function kaynakGorunurlukDegistir(ad) {
    if (!ad) return;
    setGizliKaynaklar((onceki) =>
      onceki.includes(ad) ? onceki.filter((x) => x !== ad) : [...onceki, ad]
    );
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
              .gte('onem_puani', 7)
              .order('created_at', { ascending: false })
              .limit(100)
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
          .gte('onem_puani', 7)
          .order('created_at', { ascending: false })
          .limit(300);

        if (kategori !== 'Tümü') {
          query = query.eq('kategori', kategori);
        }
        if (sadeceKritik) {
          query = query.gte('onem_puani', 9);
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

  // Tarayıcının kendi Türkçe konuşma motoru kullanılır.
  // Hugging Face modeli indirme kaldırıldı: yetkisiz dosya hatası ve gecikme yok.
  function turkceSesiBul() {
    if (typeof window === 'undefined' || !window.speechSynthesis) return null;
    const sesler = window.speechSynthesis.getVoices() || [];
    return (
      sesler.find((s) => (s.lang || '').toLocaleLowerCase('tr-TR').startsWith('tr')) ||
      sesler.find((s) => (s.lang || '').toLowerCase().startsWith('tr')) ||
      null
    );
  }

  function metniCumlelereBol(metin) {
    const temiz = metin.replace(/[*#_`>]/g, '').replace(/\s+/g, ' ').trim();
    return temiz
      .replace(/([.!?…]+)\s+/g, '$1|')
      .split('|')
      .map((s) => s.trim())
      .filter((s) => s.length > 1);
  }

  async function sesliMetinOku(metin, tur, baslik) {
    if (typeof window === 'undefined') return;

    // Oynatıcı kapatılmışsa aynı içerik kaldığı yerden devam eder.
    if (
      brifingAudioRef.current &&
      sesDurumu.metin === metin &&
      sesDurumu.tur === tur
    ) {
      const mevcutAudio = brifingAudioRef.current;
      mevcutAudio.playbackRate = okumaHiziRef.current;
      mevcutAudio.play()
        .then(() => setSesDurumu((prev) => ({ ...prev, aktif: true, duraklatildi: false, hazirlaniyor: false })))
        .catch(() => uyari('Ses kaldığı yerden devam ettirilemedi.'));
      setSesDurumu((prev) => ({ ...prev, aktif: true, duraklatildi: false }));
      return;
    }

    sesOturumRef.current += 1;
    const aktifOturum = sesOturumRef.current;
    if (typeof window.speechSynthesis !== 'undefined') window.speechSynthesis.cancel();
    if (brifingAudioRef.current) brifingAudioRef.current.pause();
    brifingAudioRef.current = null;
    if (brifingAudioUrlRef.current) URL.revokeObjectURL(brifingAudioUrlRef.current);
    brifingAudioUrlRef.current = null;

    if (!String(metin || '').trim()) return;

    setSesDurumu({
      aktif: true,
      duraklatildi: false,
      hazirlaniyor: true,
      durumMetni: tur === 'brifing' ? 'Ortak günlük ses yükleniyor...' : 'Edge doğal haber sesi hazırlanıyor...',
      tur,
      baslik,
      metin,
    });

    try {
      const ortakBrifing = tur === 'brifing';
      const yetki = await yetkiBasligi();
      if (!kullanici || !yetki.Authorization) {
        setSesDurumu((prev) => ({ ...prev, aktif: false, hazirlaniyor: false }));
        setAuthMod('giris');
        setAuthModal(true);
        uyari('Günlük brifingi dinlemek için giriş yapın.');
        return;
      }
      const cacheAnahtari = `${tur}:${metin}`;
      let blob = brifingAudioCacheRef.current.metin === cacheAnahtari
        ? brifingAudioCacheRef.current.blob
        : null;

      if (!blob) {
        const response = await fetch('/api/sabah-brifingi/ses', {
          method: ortakBrifing ? 'GET' : 'POST',
          headers: ortakBrifing ? yetki : { 'Content-Type': 'application/json', ...yetki },
          ...(ortakBrifing ? {} : { body: JSON.stringify({ metin }) }),
          cache: 'no-store',
        });
        if (!response.ok) {
          const hata = await response.json().catch(() => ({}));
          throw new Error(hata.error || 'Ses servisi şu anda kullanılamıyor.');
        }
        blob = await response.blob();
        brifingAudioCacheRef.current = { metin: cacheAnahtari, blob };
      }

      if (sesOturumRef.current !== aktifOturum) return;
      if (brifingAudioUrlRef.current) URL.revokeObjectURL(brifingAudioUrlRef.current);
      const audioUrl = URL.createObjectURL(blob);
      const audio = new Audio(audioUrl);
      brifingAudioUrlRef.current = audioUrl;
      brifingAudioRef.current = audio;
      audio.playbackRate = okumaHiziRef.current;
      audio.preservesPitch = true;
      audio.onended = () => { if (sesOturumRef.current === aktifOturum) sesTamamenDurdur(); };
      audio.onerror = () => {
        if (sesOturumRef.current === aktifOturum) {
          uyari('Ses oynatılamadı.');
          sesTamamenDurdur();
        }
      };
      await audio.play();
      if (sesOturumRef.current !== aktifOturum) { audio.pause(); return; }
      setSesDurumu((prev) => ({
        ...prev,
        hazirlaniyor: false,
        durumMetni: ortakBrifing
          ? 'GÜNLÜK TÜRKÇE SESLENDİRME AKTİF'
          : 'EDGE TÜRKÇE HABER SESİ AKTİF',
      }));
    } catch (error) {
      if (sesOturumRef.current !== aktifOturum) return;
      if (brifingAudioRef.current) brifingAudioRef.current.pause();
      brifingAudioRef.current = null;
      if (brifingAudioUrlRef.current) URL.revokeObjectURL(brifingAudioUrlRef.current);
      brifingAudioUrlRef.current = null;
      console.error('Sesli okuma hatası:', error?.message || error);
      uyari(error?.message || 'Ses oluşturulamadı. Lütfen tekrar deneyin.');
      sesTamamenDurdur();
    }
  }

  function sesDuraklatDevam() {
    if (!brifingAudioRef.current) return;
    if (sesDurumu.duraklatildi) {
      brifingAudioRef.current.play()
        .then(() => setSesDurumu((prev) => ({ ...prev, aktif: true, duraklatildi: false })))
        .catch(() => uyari('Ses devam ettirilemedi.'));
    } else {
      brifingAudioRef.current.pause();
      setSesDurumu((prev) => ({ ...prev, duraklatildi: true }));
    }
  }

  function sesTamamenDurdur() {
    sesOturumRef.current += 1;
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    if (brifingAudioRef.current) { brifingAudioRef.current.pause(); brifingAudioRef.current.src = ''; }
    brifingAudioRef.current = null;
    if (brifingAudioUrlRef.current && typeof URL !== 'undefined') URL.revokeObjectURL(brifingAudioUrlRef.current);
    brifingAudioUrlRef.current = null;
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

  function sesOynaticiyiGizle() {
    if (brifingAudioRef.current) brifingAudioRef.current.pause();
    setSesDurumu((prev) => ({ ...prev, aktif: false, duraklatildi: true, hazirlaniyor: false }));
  }

  function sesHiziDegistir() {
    const hizlar = [1, 1.15, 1.3, 1.45];
    const sonrakiHiz = hizlar.at((hizlar.indexOf(okumaHiziRef.current) + 1) % hizlar.length);
    okumaHiziRef.current = sonrakiHiz;
    setOkumaHizi(sonrakiHiz);
    if (brifingAudioRef.current) brifingAudioRef.current.playbackRate = sonrakiHiz;

    // Edge TTS sesinde hız anında; tarayıcı sesinde sonraki cümlede uygulanır.
  }

  async function sabahBrifingiBaslat(sadeceMetinAc = false, zorlaYenile = false) {
    if (!sadeceMetinAc && !zorlaYenile && sesDurumu.aktif && sesDurumu.tur === 'brifing') {
      sesDuraklatDevam();
      return;
    }

    if (brifingMetni && !zorlaYenile) {
      setBrifingAcik(true);
      if (!sadeceMetinAc) {
        sesliMetinOku(brifingMetni, 'brifing', 'Ortak Sabah Brifingi');
      }
      return;
    }

    setBrifingYukleniyor(true);
    try {
      const res = await fetch('/api/sabah-brifingi', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.metin) {
        setBrifingMetni(data.metin);
        setBrifingTarihi(data.tarih || '');
        setBrifingKisiselMi(false);
        setBrifingAcik(true);
        if (!sadeceMetinAc) {
          sesliMetinOku(data.metin, 'brifing', 'Ortak Sabah Brifingi');
        }
      } else {
        uyari(data.error || 'Günlük ortak brifing henüz hazır değil.');
      }
    } catch {
      uyari('Günlük ortak brifing bağlantısı kurulamadı.');
    }
    setBrifingYukleniyor(false);
  }

  async function aktorTakipDegistir(isim) {
    if (!kullanici) {
      setAuthModal(true);
      uyari('Aktörleri takip etmek için giriş yapmalısınız.');
      return;
    }
    if (!isim || aktorTakipIsleniyor) return;
    setAktorTakipIsleniyor(true);
    try {
      const { data: mevcut } = await supabase
        .from('bildirim_tercihleri')
        .select('konular, aktorler, kritik, sabah')
        .eq('user_id', kullanici.id)
        .maybeSingle();
      const onceki = Array.isArray(mevcut?.aktorler) ? mevcut.aktorler : [];
      const zatenTakipte = onceki.some((a) => String(a).toLocaleLowerCase('tr-TR') === isim.toLocaleLowerCase('tr-TR'));
      const yeniAktorler = zatenTakipte
        ? onceki.filter((a) => String(a).toLocaleLowerCase('tr-TR') !== isim.toLocaleLowerCase('tr-TR'))
        : [...onceki, isim];
      const { error } = await supabase.from('bildirim_tercihleri').upsert({
        user_id: kullanici.id,
        konular: Array.isArray(mevcut?.konular) ? mevcut.konular : [],
        aktorler: yeniAktorler,
        kritik: mevcut?.kritik !== false,
        sabah: mevcut?.sabah !== false,
        guncellendi: new Date().toISOString(),
      });
      if (error) throw error;
      setTakipEdilenAktorler(yeniAktorler);
      try { localStorage.setItem('perspektif_takip_aktorler', JSON.stringify(yeniAktorler)); } catch {}
      uyari(zatenTakipte ? `${isim} takipten çıkarıldı.` : `${isim} takip listene eklendi.`);
    } catch (e) {
      uyari('Aktör takip tercihi kaydedilemedi: ' + (e?.message || 'Bilinmeyen hata'));
    }
    setAktorTakipIsleniyor(false);
  }

  async function krizZamanTuneliAc(birinciKonu, kaynakHaber = null, ikinciKonu = '') {
    const hedef1 = (birinciKonu || gununNabzi?.topAktorler?.at(0) || 'Türkiye').split('(').at(0).trim();
    const hedef2 = (ikinciKonu || '').split('(').at(0).trim();

    setSekme('tunel');
    setTunelKonu(hedef1);
    setTunelIkinciAktor(hedef2);
    if (!hedef2) setKiyasSeciciAcik(false);
    setTunelYukleniyor(true);
    setTunelIliskiliHaberler([]);

    try {
      const kolonlar = ['baslik', 'net_bilgi', 'arka_plan'];
      const orSorgusu = [
        aramaFiltresiOlustur(hedef1, kolonlar),
        hedef2 ? aramaFiltresiOlustur(hedef2, kolonlar) : null,
      ]
        .filter(Boolean)
        .join(',');

      // Zaman çizelgesinin ilk tercihi aynı olay kimliğidir. Olay kimliği
      // yoksa konu/aktör aramasına düşülür.
      let sonuc = [];
      if (kaynakHaber?.olay_id) {
        const { data: ayniOlay } = await supabase
          .from('haberler')
          .select('*')
          .eq('olay_id', kaynakHaber.olay_id)
          .gte('onem_puani', 7)
          .order('created_at', { ascending: true })
          .limit(45);
        if (ayniOlay?.length) sonuc = ayniOlay;
      }

      if (sonuc.length === 0 && orSorgusu) {
        const { data } = await supabase
          .from('haberler')
          .select('*')
          .or(orSorgusu)
          .gte('onem_puani', 7)
          .order('created_at', { ascending: true })
          .limit(45);
        sonuc = data || [];
      }

      // Aktör adı yalnızca kilit_aktorler alanında kayıtlıysa metin araması
      // sonuç vermeyebilir. Son haberleri bu alan üzerinden de tarayıp birleştir.
      const { data: sonHaberler } = await supabase
        .from('haberler')
        .select('*')
        .gte('onem_puani', 7)
        .order('created_at', { ascending: false })
        .limit(500);
      const aktorEslesenler = (sonHaberler || []).filter((h) =>
        (Array.isArray(h.kilit_aktorler) ? h.kilit_aktorler : []).some((a) =>
          String(a).split('(')[0].trim().toLocaleLowerCase('tr-TR') === hedef1.toLocaleLowerCase('tr-TR')
        )
      );
      const birlesik = new Map();
      [...sonuc, ...aktorEslesenler, ...(kaynakHaber && (Number(kaynakHaber.onem_puani) || 0) >= 7 ? [kaynakHaber] : [])].forEach((h) => {
        if (h?.id != null) birlesik.set(String(h.id), h);
      });
      sonuc = Array.from(birlesik.values()).sort(
        (a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime()
      );
      setTunelHaberler(sonuc);

      // Farklı olay kimliğindeki benzer gelişmeler zaman çizelgesine karışmaz;
      // ayrı "ilişkili gelişmeler" listesinde gösterilir.
      if (orSorgusu) {
        const { data: benzer } = await supabase
          .from('haberler')
          .select('id, baslik, created_at, olay_id, kilit_aktorler')
          .or(orSorgusu)
          .order('created_at', { ascending: false })
          .limit(20);
        const ayniIdler = new Set(sonuc.map((h) => String(h.id)));
        const iliskili = (benzer || []).filter(
          (h) =>
            !ayniIdler.has(String(h.id)) &&
            (!kaynakHaber?.olay_id || !h.olay_id || String(h.olay_id) !== String(kaynakHaber.olay_id))
        );
        setTunelIliskiliHaberler(iliskili.slice(0, 8));
      }
    } catch {
      setTunelHaberler(kaynakHaber ? [kaynakHaber] : []);
      setTunelIliskiliHaberler([]);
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
      if ((h.onem_puani || 0)  >= 9) kritikSayisi++;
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
    let kismen = 0;
    let belirsiz = 0;
    let bekliyor = 0;
    let sonDogrulananHaber = null;

    takipOngoruleriHaberler.forEach((h) => {
      const durum = ongoruDurumGorunumu(h.ongoruler, h.created_at, saat);
      if (durum === 'tuttu') {
        tuttu++;
        if (!sonDogrulananHaber) sonDogrulananHaber = h;
      } else if (durum === 'degisti') {
        degisti++;
      } else if (durum === 'kismen') {
        kismen++;
      } else if (durum === 'belirsiz') {
        belirsiz++;
      } else if (h.ongoruler?.tahmin) {
        bekliyor++;
      }
    });

    // Belirsiz sonuçlar isabet oranına dahil edilmez: doğrulanamamak,
    // tahminin yanlış çıkmasıyla aynı şey değildir.
    const sonuclanan = tuttu + degisti + kismen;
    const oran = sonuclanan > 0 ? Math.round((tuttu / sonuclanan) * 100) : null;
    return { tuttu, degisti, kismen, belirsiz, bekliyor, oran, sonDogrulananHaber };
  }, [takipOngoruleriHaberler, saat]);

  const dosyamKlasorleri = useMemo(() => {
    const set = new Set(['Genel']);
    arsivHaberler.forEach((h) => {
      const k = kayitlarMap[h.id]?.klasor?.trim();
      if (k) set.add(k);
    });
    haberKlasorleri.forEach((k) => {
      if (k?.ad) set.add(k.ad.trim());
    });
    return Array.from(set);
  }, [arsivHaberler, kayitlarMap, haberKlasorleri]);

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
      if (dosyamDurumFiltre === 'kritik' && (h.onem_puani || 0) < 9) return false;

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
    const regex = new RegExp(
      `(?<![\\p{L}\\p{N}])(${KAVRAM_ANAHTARLARI.join('|')})(?![\\p{L}\\p{N}])`,
      'giu'
    );
    const parcalar = metin.split(regex);

    return parcalar.map((parca, idx) => {
      const kucuk = parca.toLocaleLowerCase('tr-TR');
      if (KAVRAM_SOZLUGU[kucuk]) {
        return (
          <Link
            key={idx}
            href={`/kavramlar?kavram=${encodeURIComponent(parca)}`}
            className={`underline decoration-dotted underline-offset-4 font-medium px-1 rounded-xs transition cursor-help ${
              karanlik
                ? 'decoration-amber-400 bg-amber-400/15 hover:bg-amber-400/25 text-amber-200'
                : 'decoration-amber-500/80 bg-amber-50/70 hover:bg-amber-100 text-slate-950'
            }`}
            title="Kavram sayfasında aç"
          >
            {parca}
          </Link>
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

    let md = `# Perspektif365 — ARAŞTIRMA VE ANALİZ DOSYASI\n`;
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
      md += `- **Kategori:** ${konuEtiketi(h)} | **Klasör:** ${kayit.klasor || 'Genel'} | **Tarih:** ${tarih}\n`;
      md += `- **Özet:** ${h.net_bilgi}\n`;
      if (h.karsit_tezler?.kor_nokta) md += `- **Kör Nokta:** ${h.karsit_tezler.kor_nokta}\n`;
      if (h.somut_etki?.turkiye_etkisi) md += `- **Türkiye Etkisi:** ${h.somut_etki.turkiye_etkisi}\n`;
      if (kayit.alinti_metni?.trim()) md += `\n> **Alıntı:** "${kayit.alinti_metni.trim()}"\n`;
      if (kayit.kisisel_not?.trim()) md += `\n> **Araştırmacı Notu / Şerhi:** ${kayit.kisisel_not.trim()}\n`;
      md += `\n`;
    });

    md += `---\n\n## KAYNAKÇA\n\n`;
    hedefListe.forEach((h, i) => {
      const kurum = kaynakAdiBul(h.kaynak_url) || 'Perspektif365 Arşivi';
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

  function dosyamiYazdir() {
    const icerik = akademikRaporOlustur();
    if (!icerik) return;
    const pencere = window.open('', '_blank');
    if (!pencere) return;
    pencere.document.write(`<pre style="white-space:pre-wrap;font-family:Georgia,serif">${icerik.replace(/</g, '&lt;')}</pre>`);
    pencere.document.close();
    pencere.focus();
    pencere.print();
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
        headers: { 'Content-Type': 'application/json', ...(await yetkiBasligi()) },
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

  async function onboardingTamamla(bildirimIste) {
    if (!kullanici?.id || onboardingKaydediliyor) return;
    setOnboardingKaydediliyor(true);
    try {
      const bildirimAcildi = bildirimIste
        ? (bildirimAktif || await bildirimTiklandi())
        : false;
      const aktorler = [...new Set(onboardingAktorler.split(',').map((x) => x.trim()).filter(Boolean))].slice(0, 30);
      const { error } = await supabase.from('bildirim_tercihleri').upsert({
        user_id: kullanici.id, konular: onboardingSecili, aktorler,
        kritik: Boolean(bildirimAcildi), sabah: Boolean(bildirimAcildi),
        guncellendi: new Date().toISOString(),
      });
      if (error) throw error;
      setKullaniciIlgiKonulari(onboardingSecili);
      setTakipEdilenAktorler(aktorler);
      setKullaniciTercihleriHazir(true);
      try {
        localStorage.setItem('perspektif_onboarding', '1');
        localStorage.setItem('perspektif_onboarding_konular', JSON.stringify(onboardingSecili));
        localStorage.setItem('perspektif_takip_aktorler', JSON.stringify(aktorler));
        localStorage.setItem('perspektif_karsilama_uye_v2', '1');
      } catch {}
      setOnboardingAcik(false);
      uyari('Kişisel gündem tercihleriniz kaydedildi. Haber önerileriniz bu seçimlere göre şekillenecek.');
    } catch (error) {
      uyari(error?.message || 'Tercihler kaydedilemedi. Lütfen tekrar deneyin.');
    } finally { setOnboardingKaydediliyor(false); }
  }

  async function bildirimTiklandi() {
    if (bildirimIslemde) return Boolean(bildirimAktif);
    if (bildirimAktif) {
      setBildirimOnayModal(true);
      return true;
    }

    if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) {
      uyari('Bu tarayıcı bildirimleri desteklemiyor. iPhone için Ana Ekrana Ekle kullanın.');
      return false;
    }

    setBildirimIslemde(true);
    try {
      const izin = await Notification.requestPermission();
      if (izin !== 'granted') {
        uyari('Bildirim izni verilmedi. Tarayıcı ayarlarından açabilirsiniz.');
        return false;
      }

      const vapidPublicKey = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || '').replace(/['"\s]/g, '');
      if (!vapidPublicKey) {
        uyari('VAPID anahtarı eksik.');
        return false;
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
        return true;
      }
      uyari('Hata: ' + (sonuc.error || 'Abonelik kaydedilemedi.'));
      return false;
    } catch (err) {
      uyari('Bildirim hatası: ' + (err.message || 'Desteklenmiyor'));
      return false;
    } finally {
      setBildirimIslemde(false);
    }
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
      .from('profiller_herkese_acik')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    // Google (veya diğer OAuth) ile ilk kez giriş yapan kullanıcı için profil
    // satırı yoksa, sağlayıcıdan gelen ad ve avatar bilgisiyle oluştur.
    // Böylece mükerrer profil oluşmaz: var olan satır korunur.
    let olusanProfil = profil;
    if (!profil) {
      const meta = userObj.user_metadata || {};
      const googleAd =
        meta.full_name || meta.name || meta.ad_soyad || '';
      const gorunenAdAday =
        googleAd.trim() ||
        (userObj.email ? userObj.email.split('@').at(0) : 'Okuyucu');
      const googleAvatar = meta.avatar_url || meta.picture || null;
      const profilVeri = {
        id: userId,
        ad_soyad: gorunenAdAday,
        avatar_url: googleAvatar,
      };
      const { error: profilHatasi } = await supabase.from('profiller').upsert(profilVeri);
      if (!profilHatasi) olusanProfil = profilVeri;
    }

    const gorunenAd =
      olusanProfil?.ad_soyad ||
      userObj.user_metadata?.ad_soyad ||
      (userObj.email ? userObj.email.split('@').at(0) : 'Okuyucu');
    setKullaniciAdSoyad(gorunenAd);
    setKullaniciProfil(
      profiliNormallestir(olusanProfil) || {
        id: userId,
        ad_soyad: gorunenAd,
        meslek: userObj.user_metadata?.meslek || '',
        unvan: userObj.user_metadata?.unvan || '',
        kurum: userObj.user_metadata?.kurum || '',
        uzmanlik_alanlari: userObj.user_metadata?.uzmanlik_alanlari || [],
      }
    );

    await takipOzetiniYenile();

    // Kişisel not yalnızca sahibine döner; bu yüzden kendi kayıtlar oturum
    // kontrollü sunucu rotasından okunur, tablodan doğrudan okunmaz.
    let data = null;
    let kayitHatasi = null;
    try {
      const basliklar = await yetkiBasligi();
      const res = await fetch('/api/kayitlarim', { headers: basliklar, cache: 'no-store' });
      const sonuc = await res.json().catch(() => ({}));
      if (res.ok) { data = sonuc.kayitlar || []; setAlintilar(sonuc.alintilar || []); }
      else kayitHatasi = { message: sonuc.error || 'Kayıtlar okunamadı.' };
    } catch (err) {
      kayitHatasi = { message: err?.message || 'Kayıtlar okunamadı.' };
    }

    if (kayitHatasi) {
      // Harita eksikken yazmak notu ve yayındaki şerhi siler: yazmayı kapat.
      uyari('Kayıtlarınız yüklenemedi. Not ve klasör değişiklikleri şimdilik kapalı: ' + kayitHatasi.message);
    }
    setKayitlarYuklendi(!kayitHatasi);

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

    const [{ data: bData }, { data: yData }] = await Promise.all([
      supabase.from('haber_begenileri').select('haber_id').eq('user_id', userId).limit(500),
      supabase.from('haber_yorumlari').select('haber_id').eq('user_id', userId).limit(500),
    ]);
    const begeniIdleri = (bData || []).map((x) => x.haber_id).filter(Boolean);
    const yorumIdleri = (yData || []).map((x) => x.haber_id).filter(Boolean);
    setKullaniciBegenileri(new Set(begeniIdleri));
    const ilgiIdleri = [...new Set([...begeniIdleri, ...yorumIdleri])];
    if (ilgiIdleri.length > 0) {
      const { data: ilgiHaberData } = await supabase
        .from('haberler')
        .select('id, kategori, konu_ekseni, baslik, net_bilgi, kilit_aktorler')
        .in('id', ilgiIdleri.slice(0, 500));
      setIlgiHaberleri(ilgiHaberData || []);
    } else {
      setIlgiHaberleri([]);
    }

    await haberKlasorleriniYukle();
  }

  const ilgiProfili = useMemo(() => {
    const ilgilenilenIdler = new Set([
      ...kullaniciBegenileri,
      ...ilgiHaberleri.map((haber) => String(haber.id)),
    ]);
    Object.entries(kayitlarMap).forEach(([id, val]) => {
      if (val.kayitli || (val.kisisel_not && val.kisisel_not.trim().length > 0)) {
        ilgilenilenIdler.add(id);
      }
    });
    return haberOneriProfiliOlustur([...haberler, ...arsivHaberler, ...ilgiHaberleri], ilgilenilenIdler, kullaniciIlgiKonulari);
  }, [kullaniciBegenileri, kayitlarMap, haberler, arsivHaberler, ilgiHaberleri, kullaniciIlgiKonulari]);

  function ilginiziCekebilirMi(haber) {
    if ((Number(haber?.onem_puani) || 0) < 7) return false;
    if (!kullanici || okunanlar.includes(haber.id) || ilgiProfili.ilgilenilenIdler.has(String(haber.id))) return false;
    return haberOneriSkoru(haber, ilgiProfili, kullaniciProfil?.uzmanlik_alanlari || []).oneriliyor;
  }

  async function verileriGetir({ sessiz = false } = {}) {
    if (veriYenilemeRef.current) return;
    veriYenilemeRef.current = true;
    if (!sessiz) setYukleniyor(true);
    try {
      const { data: hData } = await supabase
        .from('haberler')
        .select('*')
        .gte('onem_puani', 7)
        .order('created_at', { ascending: false })
        .range(0, SAYFA_BOYUTU - 1);

      if (hData) {
        setHaberler((onceki) => {
          if (!sessiz) return hData;
          const yeniIdler = new Set(hData.map((haber) => haber.id));
          return [...hData, ...onceki.filter((haber) => !yeniIdler.has(haber.id))];
        });
        setDahaFazlaVar(hData.length === SAYFA_BOYUTU);
        try { localStorage.setItem('perspektif_haberler_cache', JSON.stringify(hData.slice(0, 60))); } catch {}
        const { data: { session } } = await supabase.auth.getSession();
        etkilesimleriGetir(hData.map((x) => x.id), session?.user?.id);
      }
      // Geçmiş haftaların dosyaları da okunur: arşivden seçilebilir.
      const { data: wData } = await supabase
        .from('haftalik_analiz')
        .select('id, hafta_basligi, ozet, temalar, nabiz, aktorler, senaryolar, takvim, gelecek_hafta, created_at')
        .order('created_at', { ascending: false })
        .limit(8);
      // Eski sürüm her çağrıda yeni satır ekliyordu: aynı gün ve aynı başlık
      // için tek dosya gösterilir.
      const gorulenDosya = new Set();
      const benzersizDosyalar = (wData || []).filter((dosya) => {
        const anahtar = `${dosya.hafta_basligi}|${String(dosya.created_at || '').slice(0, 10)}`;
        if (gorulenDosya.has(anahtar)) return false;
        gorulenDosya.add(anahtar);
        return true;
      });
      const { data: haftalikOturum } = await supabase.auth.getSession();
      if (benzersizDosyalar.length > 0 && !haftalikOturum?.session?.user?.id) {
        setHaftalik(null);
        setHaftaliklar([]);
      }

      // Site duyurusu: yönetim panelinden yazılır. Tablo yoksa sessizce atlanır.
      const { data: duyuruVeri } = await supabase
        .from('site_ayarlari')
        .select('deger')
        .eq('anahtar', 'duyuru')
        .maybeSingle();
      if (duyuruVeri?.deger) setDuyuru(duyuruVeri.deger);
    } catch (e) {
      console.error(e);
      if (!sessiz) {
        try {
          const cache = JSON.parse(localStorage.getItem('perspektif_haberler_cache') || '[]');
          if (Array.isArray(cache) && cache.length > 0) setHaberler(cache);
        } catch {}
      }
    } finally {
      veriYenilemeRef.current = false;
      if (!sessiz) setYukleniyor(false);
    }
  }

  async function eskiHaberleriGetir() {
    if (dahaFazlaYukleniyor || !dahaFazlaVar) return;
    setDahaFazlaYukleniyor(true);
    try {
      const baslangic = haberler.length;
      const { data: eskiData } = await supabase
        .from('haberler')
        .select('*')
        .gte('onem_puani', 7)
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
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setMesaj(''), 3600);
  }

  async function surecAnaliziniGetir(haberId) {
    if (!haberId) return;
    setSurecAnaliziYukleniyor(true);
    setSurecAnalizi({ haberId, metin: '', hata: '' });
    try {
      const res = await fetch('/api/haber-surec-analizi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ haberId }) });
      const data = await res.json();
      if (!res.ok || !data.analiz) throw new Error(data.error || 'Süreç analizi alınamadı.');
      setSurecAnalizi({ haberId, metin: data.analiz, hata: '' });
    } catch (error) {
      setSurecAnalizi({ haberId, metin: '', hata: error?.message || 'Süreç analizi şu anda üretilemedi.' });
    } finally { setSurecAnaliziYukleniyor(false); }
  }

  async function ongoruUret() {
    if (!detay?.id || ongoruUretiliyor) return;
    setOngoruUretiliyor(true);
    try {
      const res = await fetch('/api/ongoru/uret', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ haberId: detay.id }) });
      const data = await res.json();
      if (!res.ok || !data.ongoru?.tahmin) throw new Error(data.error || 'Öngörü üretilemedi.');
      setDetay((onceki) => onceki?.id === detay.id ? { ...onceki, ongoruler: data.ongoru } : onceki);
      setHaberler((onceki) => onceki.map((h) => h.id === detay.id ? { ...h, ongoruler: data.ongoru } : h));
      setArsivHaberler((onceki) => onceki.map((h) => h.id === detay.id ? { ...h, ongoruler: data.ongoru } : h));
      uyari('Bu haber için yeni bir stratejik öngörü oluşturuldu.');
    } catch (error) { uyari(error?.message || 'Öngörü üretilemedi.'); }
    finally { setOngoruUretiliyor(false); }
  }

  async function haberiKlasoreKaydet(haber, klasorAdi) {
    if (!kullanici || !haber?.id || !kayitlarYuklendi || kaydetmeIsleniyor) return;
    const temizKlasor = String(klasorAdi || 'Genel').trim() || 'Genel';
    setKaydetmeIsleniyor(true);
    try {
      if (temizKlasor !== 'Genel' && !dosyamKlasorleri.includes(temizKlasor)) {
        const { data: yeniKlasor, error: klasorHatasi } = await supabase.from('haber_klasorleri').insert({ user_id: kullanici.id, ad: temizKlasor }).select('id, ad').single();
        if (klasorHatasi && klasorHatasi.code !== '23505') throw klasorHatasi;
        if (yeniKlasor) setHaberKlasorleri((onceki) => [...onceki.filter((k) => k.id !== yeniKlasor.id), yeniKlasor].sort((a, b) => a.ad.localeCompare(b.ad, 'tr')));
      }
      const mevcut = kayitlarMap[haber.id] || { kayitli: false, okundu: true, kisisel_not: '' };
      const { error } = await kayitApiIstek({ action: 'upsert', record: { haber_id: haber.id, kayitli: true, okundu: true, kisisel_not: mevcut.kisisel_not || '', klasor: temizKlasor } });
      if (error) throw error;
      const yeniKayit = { ...mevcut, kayitli: true, klasor: temizKlasor };
      setKayitlarMap((onceki) => ({ ...onceki, [haber.id]: yeniKayit }));
      setArsivHaberler((onceki) => [haber, ...onceki.filter((x) => x.id !== haber.id)]);
      setKaydetmeHedefi(null); setKaydetmeYeniKlasor('');
      uyari('Haber "' + temizKlasor + '" klasörüne kaydedildi.');
    } catch (error) { uyari('Haber kaydedilemedi: ' + (error?.message || 'İşlem başarısız.')); }
    finally { setKaydetmeIsleniyor(false); }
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
    setMakaleler([]);
    setMakaleYorum('');
    setMakaleAnalizleri({});
    setAktifBolum(hedefBolum);
    setDetay(h);
    if (typeof window !== 'undefined' && h?.id) {
      const url = new URL(window.location.href);
      url.searchParams.set('haber', h.id);
      window.history.pushState(
        { ...(window.history.state || {}), view: 'haber', id: h.id },
        '',
        `${url.pathname}?${url.searchParams.toString()}`
      );
      try {
        const anahtar = 'perspektif_son_okunanlar';
        const liste = JSON.parse(localStorage.getItem(anahtar) || '[]');
        const yeni = Array.isArray(liste) ? liste.filter((x) => x?.id !== h.id) : [];
        yeni.unshift({ id: h.id, baslik: h.baslik, kategori: h.kategori, created_at: h.created_at });
        localStorage.setItem(anahtar, JSON.stringify(yeni.slice(0, 8)));
        setSonOkunanlar(yeni.slice(0, 8));
      } catch {}
    }

    // Okunma sayacı: veritabanında tek seferde artar, sonuç karta yazılır.
    // Aynı oturumda aynı haber ikinci kez açılırsa sayma.
    let okunmaSayildi = false;
    try {
      const anahtar = 'perspektif-okunan-haberler';
      const liste = JSON.parse(sessionStorage.getItem(anahtar) || '[]');
      if (Array.isArray(liste) && liste.includes(h.id)) {
        okunmaSayildi = true;
      } else {
        liste.push(h.id);
        sessionStorage.setItem(anahtar, JSON.stringify(liste));
      }
    } catch {
      // sessionStorage erişilemezse sayacı yine de bir kez çalıştırmayı dene.
    }

    if (!okunmaSayildi && h?.id) {
      fetch('/api/haber-okunma', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ haberId: h.id }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((sonuc) => {
          if (typeof sonuc?.okunmaSayisi !== 'number') return;
          setDetay((prev) =>
            prev && prev.id === h.id
              ? { ...prev, okunma_sayisi: sonuc.okunmaSayisi }
              : prev
          );
        })
        .catch(() => {});
    }
    setAktifNot(kayitlarMap[h.id]?.kisisel_not || '');
    setAktifKlasor(kayitlarMap[h.id]?.klasor || 'Genel');
    setAcikPanel(null);
    setKopyalandi(false);
    setYeniKlasorInputAcik(false);
    setYeniKlasorAdi('');
    setAktifYorumlar([]);
    setAktifUzmanSerhleri([]);
    setYeniYorum('');
    setSerhAnonim(false);
    setReaksiyonSayilari({});
    setKullaniciReaksiyonlari({});

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setModalAcik(true);
      });
    });

    if (hedefBolum !== 'analiz') {
      setTimeout(() => bolumeGit(hedefBolum), 330);
    }

    ongoruOylariGetir(h.id, kullanici?.id);

    const [{ data: yData }, serhSonuc] = await Promise.all([
      supabase
        .from('haber_yorumlari')
        .select('*')
        .eq('haber_id', h.id)
        .order('created_at', { ascending: true }),
      // Yayınlanmış şerhler sunucu rotasından: kişisel not yanıta hiç girmez.
      fetch(`/api/serhler?haberId=${encodeURIComponent(h.id)}`, { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : { serhler: [] }))
        .catch(() => ({ serhler: [] })),
    ]);
    const serhData = serhSonuc?.serhler || [];
    // Yazar onayı ve unvanı profil tablosundan gelir: mavi tik bu bilgiyle çizilir.
    const yazarIdleri = [
      ...new Set([...(yData || []).map((y) => y.user_id), ...(serhData || []).map((s) => s.user_id)]),
    ].filter(Boolean);
    let profilHaritasi = new Map();
    if (yazarIdleri.length > 0) {
      const { data: yazarProfilleri } = await supabase
        .from('profiller_herkese_acik')
        .select('id, onayli, unvan, avatar_url')
        .in('id', yazarIdleri);
      profilHaritasi = new Map((yazarProfilleri || []).map((p) => [p.id, p]));
    }

    if (yData) {
      setAktifYorumlar(
        yData.map((y) => ({ ...y, yazar_onayli: Boolean(profilHaritasi.get(y.user_id)?.onayli) }))
      );
    }
    if (serhData) {
      // Onaysız hesapların eski şerhleri gösterilmez: yayın kapısı burada da tutulur.
      setAktifUzmanSerhleri(
        serhData
          .filter((s) => Boolean(profilHaritasi.get(s.user_id)?.onayli))
          .map((s) => ({
            ...s,
            onayli: true,
            yazar_unvan: s.yazar_unvan || profilHaritasi.get(s.user_id)?.unvan || '',
            yazar_avatar: profilHaritasi.get(s.user_id)?.avatar_url || null,
          }))
      );
    }

    // Şerh ve yorum reaksiyonlarını yükle.
    try {
      const yorumIdler = (yData || []).map((y) => y.id);
      const serhIdler = (serhData || []).map((s) => s.id);
      const hepsi = [
        ...yorumIdler.map((id) => ({ tip: 'yorum', id })),
        ...serhIdler.map((id) => ({ tip: 'serh', id })),
      ];
      if (hepsi.length > 0) {
        const { data: rData } = await supabase
          .from('icerik_reaksiyonlari')
          .select('icerik_tipi, icerik_id, user_id, oy')
          .in('icerik_id', hepsi.map((x) => x.id));
        const sayilar = {};
        const benim = {};
        (rData || []).forEach((r) => {
          const anahtar = `${r.icerik_tipi}-${r.icerik_id}`;
          if (!sayilar[anahtar]) sayilar[anahtar] = { begeni: 0, begenmeme: 0 };
          if (r.oy === 'begeni') sayilar[anahtar].begeni++;
          if (r.oy === 'begenmeme') sayilar[anahtar].begenmeme++;
          if (kullanici?.id && r.user_id === kullanici.id) benim[anahtar] = r.oy;
        });
        hepsi.forEach((x) => {
          const anahtar = `${x.tip}-${x.id}`;
          if (!sayilar[anahtar]) sayilar[anahtar] = { begeni: 0, begenmeme: 0 };
        });
        setReaksiyonSayilari((prev) => ({ ...prev, ...sayilar }));
        setKullaniciReaksiyonlari((prev) => ({ ...prev, ...benim }));
      }
    } catch (e) {
      console.error(e);
    }

    if (!okunanlar.includes(h.id)) {
      const yeni = [...okunanlar, h.id].slice(-400);
      setOkunanlar(yeni);
      localStorage.setItem('perspektif_okunanlar', JSON.stringify(yeni));
    }

    if (kullanici && !kayitlarMap[h.id]?.okundu) {
      const mevcut = kayitlarMap[h.id] || { kayitli: false, kisisel_not: '', klasor: 'Genel' };
      setKayitlarMap((prev) => ({ ...prev, [h.id]: { ...mevcut, okundu: true } }));
      // Yalnızca okundu alanı yazılır: diğer alanlar olduğu gibi kalır.
      const okunduVerisi = { user_id: kullanici.id, haber_id: h.id, okundu: true };
      if (kayitlarYuklendi && !kayitlarMap[h.id]) {
        Object.assign(okunduVerisi, { kayitli: false, kisisel_not: '', klasor: 'Genel' });
      }
      await kayitApiIstek({ action: 'upsert', record: okunduVerisi });
    }
  }

  // Mobilde haber panelini aşağı çekerek kapatma.
  function cekmeBasla(e) {
    if (typeof window === 'undefined' || window.innerWidth >= 640) return;
    const kaydirici = e.target.closest('[data-kaydirici]');
    if (kaydirici && kaydirici.scrollTop > 0) return;
    cekmeRef.current = { y: e.touches[0].clientY, mesafe: 0 };
  }

  function cekmeSurukle(e) {
    if (!cekmeRef.current) return;
    const ham = e.touches[0].clientY - cekmeRef.current.y;
    if (ham <= 0) {
      cekmeRef.current.mesafe = 0;
      setCekmeY(0);
      return;
    }
    // İlk 48 piksel birebir, sonrası hafif dirençli hareket eder.
    const mesafe = ham <= 48 ? ham : 48 + (ham - 48) * 0.8;
    cekmeRef.current.mesafe = ham;
    setCekmeY(mesafe);
  }

  function cekmeBitir() {
    if (!cekmeRef.current) return;
    const { mesafe } = cekmeRef.current;
    cekmeRef.current = null;
    setCekmeY(0);
    if (mesafe > 110) haberiKapat();
  }

  // Paylaş düğmesi: haberin kalıcı adresini panoya kopyalar.
  async function baglantiKopyala() {
    if (typeof window === 'undefined' || !detay?.id) return;
    const adres = `${window.location.origin}/haber/${detay.id}`;

    async function panoyaYaz(metin) {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(metin);
        return;
      }
      const alan = document.createElement('textarea');
      alan.value = metin;
      alan.setAttribute('readonly', '');
      alan.style.position = 'fixed';
      alan.style.opacity = '0';
      document.body.appendChild(alan);
      alan.select();
      document.execCommand('copy');
      document.body.removeChild(alan);
    }

    try {
      if (navigator.share) {
        await navigator.share({ title: detay.baslik, text: detay.net_bilgi, url: adres });
        setKopyalandi(true);
        setTimeout(() => setKopyalandi(false), 2200);
        return;
      }
      await panoyaYaz(adres);
      setKopyalandi(true);
      setTimeout(() => setKopyalandi(false), 2200);
    } catch {
      uyari('Bağlantı kopyalanamadı. Adres çubuğundaki adresi kullanın.');
    }
  }

  async function kaynakcaKopyala() {
    if (typeof window === 'undefined' || !detay?.id) return;

    const kaynakUrl = detay.kaynak_url || `${window.location.origin}/haber/${detay.id}`;
    const yayinTarihi = detay.yayin_tarihi || detay.published_at || detay.created_at;
    const tarih = yayinTarihi && !Number.isNaN(new Date(yayinTarihi).getTime())
      ? (() => {
          const d = new Date(yayinTarihi);
          const gunAy = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', timeZone: 'Europe/Istanbul' }).format(d);
          return `${d.toLocaleDateString('tr-TR', { year: 'numeric', timeZone: 'Europe/Istanbul' })}, ${gunAy}`;
        })()
      : 't.y.';

    let yayin = String(detay.kaynak_adi || '').trim();
    if (!yayin) {
      try { yayin = new URL(kaynakUrl).hostname.replace(/^www\./i, '').replace(/^m\./i, ''); }
      catch { yayin = 'Perspektif365'; }
    }

    // APA 7: kurumsal yazar (yayın), tarih, haber başlığı ve doğrudan kaynak URL'si.
    const metin = `${yayin}. (${tarih}). ${String(detay.baslik || '').trim()}. ${kaynakUrl}`;

    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(metin);
      else {
        const alan = document.createElement('textarea');
        alan.value = metin;
        alan.setAttribute('readonly', '');
        alan.style.position = 'fixed';
        alan.style.left = '-9999px';
        document.body.appendChild(alan);
        alan.select();
        document.execCommand('copy');
        document.body.removeChild(alan);
      }
      setKaynakcaKopyalandi(true);
      setTimeout(() => setKaynakcaKopyalandi(false), 2200);
    } catch {
      uyari('APA 7 kaynakçası kopyalanamadı.');
    }
  }

  function haberDetayindanAktoreGit(isim, haber) {
    // Modalı history.back() ile kapatmak popstate olayını tetikleyip
    // aktör sekmesine geçişle yarışabiliyor. Bu geçişte mevcut kaydı
    // doğrudan temizleyip aktör kartını aç.
    setMakaleler([]);
    setMakaleYorum('');
    setMakaleAnalizleri({});
    setModalAcik(false);
    setCekmeY(0);
    setDetay(null);
    if (typeof window !== 'undefined') {
      try { window.__perspektifBekleyenHaber = null; } catch {}
      try {
        const g = JSON.parse(sessionStorage.getItem('perspektif_gorunum') || 'null');
        if (g && typeof g === 'object') {
          g.detayId = null;
          sessionStorage.setItem('perspektif_gorunum', JSON.stringify(g));
        }
      } catch {}
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete('haber');
        const yeni = url.searchParams.toString();
        window.history.replaceState({ view: 'app' }, '', yeni ? `${url.pathname}?${yeni}` : url.pathname);
      } catch {}
    }
    // Kaynak haber aktör kartına doğrudan aktarılır; ayrıca aktörün arşiv
    // kayıtları yüklenirken bu haber her durumda başlangıç kaydıdır.
    krizZamanTuneliAc(isim, haber);
  }

  function haberiKapat() {
    if (typeof window !== 'undefined' && window.history.state?.view === 'haber') {
      window.history.back();
      return;
    }
    setMakaleler([]);
    setMakaleYorum('');
    setMakaleAnalizleri({});
    setModalAcik(false);
    setCekmeY(0);
    if (typeof window !== 'undefined') {
      try { window.__perspektifBekleyenHaber = null; } catch {}
      try {
        const g = JSON.parse(sessionStorage.getItem('perspektif_gorunum') || 'null');
        if (g && typeof g === 'object') {
          g.detayId = null;
          sessionStorage.setItem('perspektif_gorunum', JSON.stringify(g));
        }
      } catch {}
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete('haber');
        const yeni = url.searchParams.toString();
        window.history.replaceState(window.history.state, '', yeni ? `${url.pathname}?${yeni}` : url.pathname);
      } catch {}
    }
    setTimeout(() => setDetay(null), 430);
  }

  async function makaleleriGetir() {
    if (!kullanici) {
      setAuthMod('giris');
      setAuthModal(true);
      uyari('Akademik makale taraması için giriş yapın.');
      return;
    }
    if (!detay || makalelerYukleniyor) return;
    setMakalelerYukleniyor(true);
    setMakaleler([]);
    setMakaleYorum('');
    try {
      // Sunucu daha önce taranmış haberde kayıtlı sonucu döndürür:
      // haber kapatılıp açılınca tarama ve analizler korunur.
      const res = await fetch('/api/makaleler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(await yetkiBasligi()) },
        body: JSON.stringify({ haber: detay }),
      });
      const data = await res.json();
      if (res.ok) {
        const liste = Array.isArray(data.makaleler) ? data.makaleler : [];
        setMakaleler(liste);
        setMakaleYorum(data.yorum || '');
        if (data.analizler) setMakaleAnalizleri(data.analizler);
      } else {
        uyari(data.error || 'Makaleler alınamadı.');
      }
    } catch {
      uyari('Makale servisine bağlanılamadı.');
    }
    setMakalelerYukleniyor(false);
  }

  async function makaleAnalizEt(makale) {
    if (!kullanici) {
      setAuthMod('giris');
      setAuthModal(true);
      uyari('Akademik analiz için giriş yapın.');
      return;
    }
    if (!detay || !makale?.paperId) return;
    if (makaleAnalizleri[makale.paperId]) return;
    setMakaleAnalizYukleniyor(makale.paperId);
    try {
      const res = await fetch('/api/makaleler', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(await yetkiBasligi()) },
        body: JSON.stringify({ islem: 'analiz', haber: detay, makale }),
      });
      const data = await res.json();
      if (res.ok) {
        setMakaleAnalizleri((prev) => ({ ...prev, [makale.paperId]: data.analiz || '' }));
      } else {
        uyari(data.error || 'Analiz alınamadı.');
      }
    } catch {
      uyari('Analiz servisine bağlanılamadı.');
    }
    setMakaleAnalizYukleniyor(null);
  }

  // Kullanıcının kendi makale klasörlerini okur.
  async function makaleKlasorleriniYukle() {
    if (!kullanici) return;
    try {
      const { data } = await supabase.from('makale_klasorleri').select('id, ad').order('ad');
      setMakaleKlasorleri(data || []);
    } catch {
      // Klasörler okunamazsa seçim kutusu boş kalır.
    }
  }

  // Kullanıcının haber klasörlerini okur (boş klasörler dahil).
  async function haberKlasorleriniYukle() {
    if (!kullanici) return;
    try {
      const { data } = await supabase
        .from('haber_klasorleri')
        .select('id, ad')
        .eq('user_id', kullanici.id)
        .order('ad');
      setHaberKlasorleri(data || []);
    } catch {
      // Klasörler okunamazsa liste boş kalır.
    }
  }

  async function haberKlasoruOlustur(ad) {
    if (!kullanici) {
      setAuthModal(true);
      uyari('Klasör oluşturmak için giriş yapın.');
      return;
    }
    const temiz = (ad || '').trim();
    if (!temiz) return;
    setHaberKlasoruOlusturuluyor(true);
    try {
      const { data, error } = await supabase
        .from('haber_klasorleri')
        .insert({ user_id: kullanici.id, ad: temiz })
        .select('id, ad')
        .single();
      if (error) {
        if (error.code === '23505') {
          // Zaten var; mevcut kaydı oku.
          const { data: mevcut } = await supabase
            .from('haber_klasorleri')
            .select('id, ad')
            .eq('user_id', kullanici.id)
            .eq('ad', temiz)
            .maybeSingle();
          if (mevcut) setHaberKlasorleri((prev) => [...prev.filter((k) => k.id !== mevcut.id), mevcut]);
        } else {
          uyari('Klasör oluşturulamadı: ' + error.message);
        }
      } else if (data) {
        setHaberKlasorleri((prev) => [...prev.filter((k) => k.id !== data.id), data].sort((a, b) => a.ad.localeCompare(b.ad, 'tr')));
        setDosyamKlasorFiltre(data.ad);
        setSekme('dosyam');
        uyari(`"${data.ad}" klasörü oluşturuldu.`);
      }
      setYeniHaberKlasoru('');
    } catch (e) {
      uyari('Klasör oluşturulamadı: ' + (e?.message || ''));
    } finally {
      setHaberKlasoruOlusturuluyor(false);
    }
  }

  // Profile ekleme penceresini açar: kategori ve klasör isteğe bağlıdır.
  function makaleyiProfileEkle(makale) {
    if (!kullanici) {
      setAuthModal(true);
      uyari('Makaleyi profilinize eklemek için giriş yapın.');
      return;
    }
    if (!detay || !makale?.paperId) return;
    setProfilMakaleHedef(makale);
    setProfilMakaleKategori(konuEtiketi(detay));
    setProfilMakaleKlasor('');
    setProfilMakaleYeniKlasor('');
    makaleKlasorleriniYukle();
  }

  // İncelenmiş makaleyi profildeki Okuma Makaleleri sekmesine ekler.
  async function makaleProfileKaydet() {
    const makale = profilMakaleHedef;
    if (!kullanici || !detay || !makale?.paperId) return;
    setProfilMakaleKaydediliyor(true);

    // Analiz yoksa üret: profil kartı yalnızca bağlantı göstermesin.
    let analiz = makaleAnalizleri[makale.paperId] || '';
    if (!analiz) {
      try {
        const res = await fetch('/api/makaleler', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...(await yetkiBasligi()) },
          body: JSON.stringify({ islem: 'analiz', haber: detay, makale }),
        });
        const data = await res.json();
        if (res.ok && data.analiz) {
          analiz = data.analiz;
          setMakaleAnalizleri((prev) => ({ ...prev, [makale.paperId]: analiz }));
        }
      } catch {
        // Analiz alınamazsa haberin ilgi notu kullanılır.
      }
    }

    // Yeni klasör adı yazıldıysa önce klasörü oluştur.
    let klasorId = profilMakaleKlasor ? Number(profilMakaleKlasor) : null;
    const yeniAd = profilMakaleYeniKlasor.trim();
    if (yeniAd) {
      const { data, error } = await supabase
        .from('makale_klasorleri')
        .insert({ user_id: kullanici.id, ad: yeniAd })
        .select('id')
        .single();
      if (error) {
        if (error.code === '23505') {
          const { data: mevcut } = await supabase
            .from('makale_klasorleri')
            .select('id')
            .eq('user_id', kullanici.id)
            .eq('ad', yeniAd)
            .maybeSingle();
          klasorId = mevcut?.id || null;
        } else {
          setProfilMakaleKaydediliyor(false);
          uyari('Klasör oluşturulamadı: ' + error.message);
          return;
        }
      } else {
        klasorId = data?.id || null;
      }
    }

    const { error } = await supabase.from('makale_kayitlari').insert({
      user_id: kullanici.id,
      paper_id: makale.paperId,
      title: makale.title,
      url: makale.url,
      pdf_url: makale.openAccessPdf || null,
      authors: makale.authors || [],
      year: makale.year ? Number(makale.year) : null,
      citation_count: makale.citationCount || 0,
      journal: makale.sourceProvider || 'Semantic Scholar',
      kategori: profilMakaleKategori || konuEtiketi(detay),
      klasor_id: klasorId,
      not_metni: analiz || makale.ilgi || null,
    });

    setProfilMakaleKaydediliyor(false);
    if (error) {
      uyari('Makale profilinize eklenemedi: ' + error.message);
    } else {
      setProfilMakaleHedef(null);
      setMakaleKlasorleri([]);
      uyari('Makale profilinize eklendi. Profil > Okuma Makaleleri.');
    }
  }

  // Kişisel akıştan ana sekmelere dönerken seçili görünümü koru.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hedef = new URLSearchParams(window.location.search).get('sekme');
    if (['gunluk', 'haftalik', 'kisiler'].includes(hedef)) setSekme(hedef);
    if (hedef === 'analiz-araclari') setAnalizMenuAcik(true);
  }, []);

  // Derin bağlantı: /haber/<id> veya ?haber=<id> ile açılan haber.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const eslesme = window.location.pathname.match(/^\/haber\/([^/]+)\/?$/);
    const id = eslesme
      ? decodeURIComponent(eslesme[1])
      : new URLSearchParams(window.location.search).get('haber');
    if (!id) return;
    let iptal = false;
    (async () => {
      const { data } = await supabase.from('haberler').select('*').eq('id', id).maybeSingle();
      if (!iptal && data) haberiAc(data, 'analiz');
    })();
    return () => { iptal = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
      if (error) {
        uyari('Beğeni kaydedilemedi: ' + error.message);
      } else {
        // Beğeni takipçilere bildirilir; hata akışı bozmaz.
        const begenilenBaslik =
          haberler.find((h) => h.id === haberId)?.baslik || detay?.baslik || '';
        try {
          await fetch('/api/takip/bildirim', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(await yetkiBasligi()) },
            body: JSON.stringify({ haberId, baslik: begenilenBaslik, tur: 'begeni' }),
          });
        } catch {
          // Bildirim gönderilemezse beğeni geçerli kalır.
        }
      }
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

  async function reaksiyonVer(tip, icerikId, oy) {
    if (!kullanici) { setAuthModal(true); return; }
    const anahtar = `${tip}-${icerikId}`;
    const onceki = kullaniciReaksiyonlari[anahtar] || null;
    // Toggle: aynı oy tekrar basılırsa kaldır.
    const yeniOy = onceki === oy ? null : oy;

    // Optimistic update.
    setKullaniciReaksiyonlari((prev) => {
      const yeni = { ...prev };
      if (yeniOy) yeni[anahtar] = yeniOy;
      else delete yeni[anahtar];
      return yeni;
    });
    setReaksiyonSayilari((prev) => {
      const mevcut = prev[anahtar] || { begeni: 0, begenmeme: 0 };
      const yeni = { ...mevcut };
      if (onceki === 'begeni') yeni.begeni = Math.max(0, yeni.begeni - 1);
      if (onceki === 'begenmeme') yeni.begenmeme = Math.max(0, yeni.begenmeme - 1);
      if (yeniOy === 'begeni') yeni.begeni += 1;
      if (yeniOy === 'begenmeme') yeni.begenmeme += 1;
      return { ...prev, [anahtar]: yeni };
    });

    try {
      if (yeniOy) {
        const { error } = await supabase.from('icerik_reaksiyonlari').upsert(
          { user_id: kullanici.id, icerik_tipi: tip, icerik_id: icerikId, oy: yeniOy },
          { onConflict: 'user_id,icerik_tipi,icerik_id' }
        );
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('icerik_reaksiyonlari')
          .delete()
          .eq('user_id', kullanici.id)
          .eq('icerik_tipi', tip)
          .eq('icerik_id', icerikId);
        if (error) throw error;
      }
    } catch (e) {
      // Geri al.
      setKullaniciReaksiyonlari((prev) => {
        const yeni = { ...prev };
        if (onceki) yeni[anahtar] = onceki;
        else delete yeni[anahtar];
        return yeni;
      });
      setReaksiyonSayilari((prev) => {
        const mevcut = prev[anahtar] || { begeni: 0, begenmeme: 0 };
        const yeni = { ...mevcut };
        if (yeniOy === 'begeni') yeni.begeni = Math.max(0, yeni.begeni - 1);
        if (yeniOy === 'begenmeme') yeni.begenmeme = Math.max(0, yeni.begenmeme - 1);
        if (onceki === 'begeni') yeni.begeni += 1;
        if (onceki === 'begenmeme') yeni.begenmeme += 1;
        return { ...prev, [anahtar]: yeni };
      });
      uyari('Reaksiyon kaydedilemedi: ' + (e?.message || ''));
    }
  }

  // Takip listesini, takipçi sayılarını ve takip edilen uzmanların şerh
  // düştüğü haberleri sunucudan tazeler. Tarayıcıdaki RLS / tablo izni
  // sorunları takibi bozmasın diye okuma API üzerinden yapılır.
  // Liste yalnızca sunucudan okunur. Tarayıcıdan tabloya yapılan okuma
  // kaldırıldı: telefonda bu istek düşünce "Failed to fetch" çıkıyordu.
  async function takipOzetiniYenile() {
    const basliklar = await yetkiBasligi();
    if (!basliklar.Authorization) return;

    try {
      const res = await fetch('/api/takip', { headers: basliklar, cache: 'no-store' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Takip listeniz okunamadı.');

      setTakipEdilenIdler(data.takipEdilenIdler || []);
      setTakipSayilari(data.sayilar || {});
      setTakipIstekIdler(data.takipIstekIdler || []);
      setGelenTakipIstekleri(data.gelenTakipIstekleri || []);
      setUzmanSerhliHaberIdler(new Set(data.serhliHaberIdler || []));
    } catch (err) {
      uyari('Takip listeniz okunamadı: ' + err.message);
    }
  }

  async function takipIstekYonet(istekId, istekIslemi) {
    const basliklar = await yetkiBasligi();
    try {
      const res = await fetch('/api/takip', {
        method: 'POST',
        headers: { ...basliklar, 'Content-Type': 'application/json' },
        body: JSON.stringify({ istekId, istekIslemi }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Takip isteği işlenemedi.');
      setTakipEdilenIdler(data.takipEdilenIdler || []);
      setTakipSayilari(data.sayilar || {});
      setTakipIstekIdler(data.takipIstekIdler || []);
      setGelenTakipIstekleri(data.gelenTakipIstekleri || []);
      setUzmanSerhliHaberIdler(new Set(data.serhliHaberIdler || []));
      uyari(istekIslemi === 'kabul' ? 'Takip isteği kabul edildi.' : 'Takip isteği reddedildi.');
    } catch (err) {
      uyari('Takip isteği işlenemedi: ' + err.message);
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
    const istekBekliyor = takipIstekIdler.includes(hedefUserId);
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
        body: JSON.stringify({ hedefUserId, takip: !(takipEdiyor || istekBekliyor) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Takip güncellenemedi.');

      setTakipEdilenIdler(data.takipEdilenIdler || []);
      setTakipSayilari(data.sayilar || {});
      setTakipIstekIdler(data.takipIstekIdler || []);
      setGelenTakipIstekleri(data.gelenTakipIstekleri || []);
      setUzmanSerhliHaberIdler(new Set(data.serhliHaberIdler || []));
      uyari(takipEdiyor ? 'Takip bırakıldı.' : istekBekliyor ? 'Takip isteği geri çekildi.' : (data.takipIstekIdler || []).includes(hedefUserId) ? 'Takip isteği gönderildi.' : 'Uzman takip edilmeye başlandı.');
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
    if (!kayitlarYuklendi) {
      uyari('Kayıtlarınız henüz yüklenmedi. Bir saniye sonra tekrar deneyin.');
      return;
    }
    const mevcut = kayitlarMap[haber.id] || { kayitli: false, okundu: true, kisisel_not: '', klasor: 'Genel' };
    if (!mevcut.kayitli) {
      setKaydetmeHedefi(haber);
      setKaydetmeKlasoru(mevcut.klasor || 'Genel');
      setKaydetmeYeniKlasor('');
      return;
    }
    const { error } = await kayitApiIstek({ action: 'upsert', record: {
      haber_id: haber.id, kayitli: false, okundu: true,
      kisisel_not: mevcut.kisisel_not || '', klasor: mevcut.klasor || 'Genel',
    } });
    if (error) { uyari('Kayıt hatası: ' + error.message); return; }
    setKayitlarMap((prev) => ({ ...prev, [haber.id]: { ...mevcut, kayitli: false } }));
    setArsivHaberler((prev) => prev.filter((x) => x.id !== haber.id));
    uyari('Dosyanızdan çıkarıldı.');
  }

  async function klasorDegistir(secilenKlasor) {
    if (!kullanici || !detay) return;
    if (!kayitlarYuklendi) {
      uyari('Kayıtlarınız henüz yüklenmedi. Bir saniye sonra tekrar deneyin.');
      return;
    }
    const temizKlasor = secilenKlasor.trim() || 'Genel';
    setAktifKlasor(temizKlasor);
    const mevcut = kayitlarMap[detay.id] || { kayitli: false, okundu: true, kisisel_not: '' };
    const { error } = await kayitApiIstek({
      action: 'upsert',
      record: {
        haber_id: detay.id,
        kayitli: true,
        okundu: true,
        kisisel_not: aktifNot,
        alinti_metni: mevcut.alinti_metni || '',
        // Kayıt yoksa yayın durumu bilinmez: yayındaki şerhi sessizce kapatma.
        ...(kayitlarMap[detay.id] ? { herkese_acik: Boolean(mevcut.herkese_acik) } : {}),
        klasor: temizKlasor,
      },
    });

    if (error) {
      uyari('Klasör güncellenemedi: ' + error.message);
      return;
    }

    setKayitlarMap((prev) => ({
      ...prev,
      [detay.id]: {
        ...mevcut,
        kayitli: true,
        kisisel_not: aktifNot,
        klasor: temizKlasor,
        klasor_adi: temizKlasor,
      },
    }));
    if (!arsivHaberler.some((x) => x.id === detay.id)) {
      setArsivHaberler((prev) => [detay, ...prev]);
    }
    uyari(`Klasör "${temizKlasor}" olarak güncellendi.`);
  }

  // tur: 'not' kişisel notu kaydeder, 'serh' uzman şerhini yayınlar.
  async function notuKaydet(tur = 'not') {
    if (!kullanici || !detay) return;
    if (!kayitlarYuklendi) {
      uyari('Kayıtlarınız henüz yüklenmedi. Bir saniye sonra tekrar deneyin.');
      return;
    }
    if (tur === 'serh' && !aktifNot.trim()) {
      uyari('Yayınlamak için önce şerh metnini yazın.');
      return;
    }
    setNotKaydediliyor(true);
    const mevcut = kayitlarMap[detay.id] || { kayitli: false, okundu: true, klasor: 'Genel' };
    const yeniKayitli = aktifNot.trim().length > 0 ? true : mevcut.kayitli;
    const hedefKlasor = aktifKlasor || mevcut.klasor || 'Genel';
    const akademisyenMi = akademisyenMiKontrol(kullaniciProfil);
    const izinliUnvanlar = meslekUnvanlari(kullaniciProfil?.meslek);
    const guvenliUnvan =
      kullaniciProfil?.unvan && izinliUnvanlar.includes(kullaniciProfil.unvan)
        ? kullaniciProfil.unvan
        : '';
    // Uzman şerhi iki koşula bağlıdır: akademik kimlik ve yönetici onayı.
    const onayliMi = Boolean(kullaniciProfil?.onayli);
    const yayinla =
      akademisyenMi && onayliMi && (tur === 'serh' || Boolean(mevcut.herkese_acik));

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
      alinti_metni: mevcut.alinti_metni || '',
      herkese_acik: yayinla,
      anonim: tur === 'serh' ? Boolean(serhAnonim) : Boolean(mevcut.anonim),
      yazar_adi: kullaniciAdSoyad || kullanici.email?.split('@').at(0),
      yazar_unvan: yazarUnvanBilgi,
      yazar_uzmanlik: kullaniciProfil?.uzmanlik_alanlari || [],
      klasor: hedefKlasor,
      updated_at: new Date().toISOString(),
    };

    // `.select()` kullanılmaz: kişisel not sütunu istemciye okuma izniyle
    // verilmez. Kayıt kimliği zaten haritada tutulur.
    const { error } = await kayitApiIstek({
      action: 'upsert',
      record: kayitVerisi,
    });

    setNotKaydediliyor(false);
    if (error) {
      uyari('Not kaydedilemedi: ' + error.message);
      return;
    }

    setKayitlarMap((prev) => ({
      ...prev,
      [detay.id]: {
        ...mevcut,
        id: mevcut.id,
        haber_id: detay.id,
        kayitli: yeniKayitli,
        kisisel_not: aktifNot,
        herkese_acik: yayinla,
        anonim: tur === 'serh' ? Boolean(serhAnonim) : Boolean(mevcut.anonim),
        klasor: hedefKlasor,
        klasor_adi: hedefKlasor,
      },
    }));

    if (yeniKayitli && !arsivHaberler.some((x) => x.id === detay.id)) {
      setArsivHaberler((prev) => [detay, ...prev]);
    }

    // Şerh yeni yayınlandıysa ya da yayındaki metni değiştiyse takipçilere
    // push gönder; sonucu kullanıcıya açıkça söyle.
    const icerikDegisti = (mevcut.kisisel_not || '') !== aktifNot;
    let bildirimNotu = '';

    if (
      yayinla &&
      (!mevcut.herkese_acik || icerikDegisti) &&
      aktifNot.trim()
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

    if (yayinla && aktifNot.trim()) {
      setAktifUzmanSerhleri((prev) => [
        {
          id: guncelKayit?.id || `${kullanici.id}-${detay.id}`,
          user_id: kullanici.id,
          kisisel_not: aktifNot,
          onayli: true,
          yazar_adi: kayitVerisi.yazar_adi,
          yazar_unvan: kayitVerisi.yazar_unvan,
          yazar_uzmanlik: kayitVerisi.yazar_uzmanlik,
          updated_at: kayitVerisi.updated_at,
        },
        ...prev.filter((s) => s.user_id !== kullanici.id),
      ]);
      uyari('Uzman şerhiniz yayınlandı.' + bildirimNotu);
    } else {
      if (tur === 'serh' && !onayliMi) {
        uyari(
          'Şerh yayınlanmadı: hesabınız onaylı uzman değil. Metin kişisel notunuz olarak kaydedildi.'
        );
      } else {
        setAktifUzmanSerhleri((prev) => prev.filter((s) => s.user_id !== kullanici.id));
        uyari('Araştırma notunuz kişisel dosyanıza kaydedildi.');
      }
    }
    if (tur === 'serh') setAcikPanel(null);
  }

  // Yayınlanmış uzman şerhini kamuya kapatır (kişisel not korunur).
  async function serhYayindanKaldir(serh) {
    if (!kullanici || !serh) return;

    const hedefHaberId = serh.haber_id || detay?.id;
    if (!hedefHaberId) {
      uyari('Şerh kaydı bulunamadı.');
      return;
    }

    // Kayıt kimliği için tablo okunmaz; satır doğrudan sahibine ve habere
    // göre güncellenir.
    const { error } = await kayitApiIstek({
      action: 'update',
      haberId: hedefHaberId,
      updates: { herkese_acik: false },
    });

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

  async function googleIleGiris() {
    if (authYukleniyor) return;
    setAuthYukleniyor(true);
    try {
      // Yönlendirme adresi her zaman mevcut origin üzerinden üretilir;
      // böylece yabancı bir adrese sıçrama (open redirect) engellenir.
      const hedefOrigin = window.location.origin;
      const yonlendirmeAdresi = `${hedefOrigin}/auth/callback`;
      if (new URL(yonlendirmeAdresi).origin !== hedefOrigin) {
        throw new Error('Geçersiz yönlendirme adresi.');
      }
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: yonlendirmeAdresi,
          scopes: 'openid email profile',
        },
      });
      if (error) throw error;
      // Başarılıysa tarayıcı Google'a yönlendirilir; buraya dönmez.
    } catch (err) {
      uyari(err?.message || 'Google ile giriş başlatılamadı.');
      setAuthYukleniyor(false);
    }
  }

  async function authIslem(e) {
    e.preventDefault();
    setAuthYukleniyor(true);
    try {
      if (authMod === 'sifre') {
        if (!email.trim()) throw new Error('E-posta adresinizi girin.');
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/?sifre=sifirla`,
        });
        if (error) throw error;
        uyari('Şifre sıfırlama bağlantısı e-postanıza gönderildi. Gelen kutunuzu kontrol edin.');
        setAuthMod('giris');
        setAuthYukleniyor(false);
        return;
      }

      if (authMod === 'yeniSifre') {
        if (sifre.length < 6) throw new Error('Yeni şifre en az 6 karakter olmalı.');
        if (sifre !== sifreTekrar) throw new Error('Şifreler birbiriyle uyuşmuyor.');
        const { error } = await supabase.auth.updateUser({ password: sifre });
        if (error) throw error;
        uyari('Şifreniz güncellendi. Artık giriş yapabilirsiniz.');
        setAuthMod('giris');
        setSifre('');
        setSifreTekrar('');
        setAuthYukleniyor(false);
        return;
      }

      if (authMod === 'kayit') {
        const temizAd = adSoyad.trim();
        if (!temizAd) throw new Error('Lütfen isim ve soyisminizi girin.');
        if (sifre.length < 6) throw new Error('Şifre en az 6 karakter olmalı.');
        if (sifre !== sifreTekrar) throw new Error('Şifreler birbiriyle uyuşmuyor.');

        const { data, error } = await supabase.auth.signUp({
          email,
          password: sifre,
          options: {
            data: {
              ad_soyad: temizAd,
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
            meslek: kayitMeslek || null,
            unvan: kayitUnvan || null,
            kurum: kayitKurum.trim() || null,
            uzmanlik_alanlari: kayitUzmanliklar,
          };
          const { error: profilHatasi } = await supabase.from('profiller').upsert(profilVeri);
          if (profilHatasi) {
            throw new Error('Hesap açıldı ama profil kaydedilemedi: ' + profilHatasi.message);
          }
          setKullaniciAdSoyad(temizAd);
          setKullaniciProfil(profilVeri);
        }

        // E-posta doğrulaması açıksa oturum açılmaz: kullanıcıya söyle.
        if (!data?.session) {
          uyari(
            `Kayıt alındı, ${temizAd}. E-postanıza gelen doğrulama bağlantısına tıklayın, sonra giriş yapın.`
          );
          setAuthModal(false);
          setAuthMod('giris');
          setSifre('');
          return;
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
      setSifreTekrar('');
      setSifreGorunur(false);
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

  async function kayitApiIstek(govde) {
    try {
      const basliklar = await yetkiBasligi();
      const res = await fetch('/api/kayitlarim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...basliklar },
        body: JSON.stringify(govde),
      });
      const data = await res.json().catch(() => ({}));
      return { error: res.ok ? null : new Error(data.error || 'Kayıt işlemi başarısız.'), data };
    } catch (error) {
      return { error: error instanceof Error ? error : new Error('Kayıt servisine bağlanılamadı.') };
    }
  }

  const liste = useMemo(() => {
    if (sekme === 'dosyam') return filtrelenmisDosyam;
    if (aramaMetni.trim().length > 0) {
      let sonuclar = arsivAramaSonuclari || [];
      if (aramaKaynak) {
        sonuclar = sonuclar.filter((h) => kaynakAdiBul(h.kaynak_url) === aramaKaynak);
      }
      if (aramaTarih !== 'tumu') {
        const gun = aramaTarih === '7' ? 7 : 30;
        const esik = Date.now() - gun * 86400000;
        sonuclar = sonuclar.filter((h) => new Date(h.created_at).getTime() >= esik);
      }
      return sonuclar;
    }

    const filtreAktif = kategori !== 'Tümü' || tematikEksen !== 'Tümü' || sadeceKritik;
    const kaynakListe = filtreAktif && filtreliArsivHaberler !== null ? filtreliArsivHaberler : haberler;

    return kaynakListe.filter((h) => {
      if ((Number(h.onem_puani) || 0) < 7) return false;
      const anaKonuId = konuBul(h)?.id;
      const altKonuId = altKonuBul(h)?.id || '';
      const ulusalMi = anaKonuId === 'turkiye' || altKonuId.startsWith('tr-') || altKonuId.startsWith('turkiye-');
      if (hizliGundem === 'ulusal' && !ulusalMi) return false;
      if (hizliGundem === 'uluslararasi' && ulusalMi) return false;
      if (hizliGundem === 'ekonomi' && !['ekonomi', 'finans', 'ticaret', 'sanayi', 'enerji'].includes(anaKonuId)) return false;
      if (hizliGundem === 'guvenlik' && !['guvenlik', 'savunma', 'bolge'].includes(anaKonuId)) return false;
      if (hizliGundem === 'diplomasi' && anaKonuId !== 'diplomasi') return false;
      if (hizliGundem === 'teknoloji' && !['teknoloji', 'dijital'].includes(anaKonuId)) return false;
      if (sadeceTakipEdilenUzmanlar && !uzmanSerhliHaberIdler.has(h.id)) return false;
      if (kategori !== 'Tümü' && konuEtiketi(h) !== kategori) return false;
      if (!haberEksenEslesiyor(h, tematikEksen)) return false;
      if (sadeceKritik && (h.onem_puani || 0) < 9) return false;
      if (gizliKaynaklar.length > 0 && gizliKaynaklar.includes(kaynakAdiBul(h.kaynak_url))) return false;
      if (sadeceTakiptekiOngoruler && !takipEdilenOngoruler.includes(h.id)) return false;
      return true;
    });
  }, [sekme, filtrelenmisDosyam, aramaMetni, arsivAramaSonuclari, kategori, tematikEksen, sadeceKritik, haberler, filtreliArsivHaberler, sadeceTakipEdilenUzmanlar, uzmanSerhliHaberIdler, gizliKaynaklar, sadeceTakiptekiOngoruler, takipEdilenOngoruler, aramaKaynak, aramaTarih, hizliGundem]);

  // Kişisel akış için kaynak listesi: akışta görünen kaynaklar ve haber sayıları.
  const kaynakSecenekleri = useMemo(() => {
    const harita = new Map();
    [...haberler, ...arsivHaberler].forEach((h) => {
      const ad = kaynakAdiBul(h.kaynak_url);
      if (!ad) return;
      harita.set(ad, (harita.get(ad) || 0) + 1);
    });
    // Veritabanında olup ilk sayfada görünmeyen kaynaklar da listeye eklensin.
    dbKaynakAdlari.forEach((ad) => {
      if (!harita.has(ad)) harita.set(ad, 0);
    });
    return Array.from(harita.entries()).sort((a, b) => b.at(1) - a.at(1) || a.at(0).localeCompare(b.at(0), 'tr'));
  }, [haberler, arsivHaberler, dbKaynakAdlari]);

  // Aynı gün birden çok dosya varsa etikete saat eklenir.
  const haftalikGunEtiketleri = useMemo(() => {
    const tarihYaz = (deger) => new Date(deger || Date.now());
    const gunEtiketi = (tarih) =>
      tarih.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
    const sayac = new Map();
    haftaliklar.forEach((dosya) => {
      const gun = gunEtiketi(tarihYaz(dosya.created_at));
      sayac.set(gun, (sayac.get(gun) || 0) + 1);
    });
    return new Map(
      haftaliklar.map((dosya) => {
        const tarih = tarihYaz(dosya.created_at);
        const gun = gunEtiketi(tarih);
        const etiket =
          (sayac.get(gun) || 0) > 1
            ? `${gun} ${tarih.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`
            : gun;
        return [dosya.id, etiket];
      })
    );
  }, [haftaliklar]);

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

  // İlk haber kimliğini bir kez hesapla; her kartta findIndex ile listeyi yeniden tarama.
  const ilkHaberId = useMemo(
    () => gunlukGorunum.find((oge) => oge.tip === 'haber')?.haber?.id ?? null,
    [gunlukGorunum]
  );

  // Kritik gündemin tamamlanma durumunu JSX render'ı dışında hesapla.
  const kritikHaberlerTamamlandi = useMemo(() => {
    const kritikHaberler = haberler.filter((h) => (h.onem_puani || 0)  >= 9);
    return kritikHaberler.length > 0 && kritikHaberler.every((h) => okunanlar.includes(h.id));
  }, [haberler, okunanlar]);

  const aktifFiltreSayisi =
    (kategori !== 'Tümü' ? 1 : 0) +
    (tematikEksen !== 'Tümü' ? 1 : 0) +
    (sadeceKritik ? 1 : 0) +
    (gizliKaynaklar.length > 0 ? 1 : 0) +
    (sadeceTakiptekiOngoruler ? 1 : 0);

  // Aktör arama havuzu: gündem nabzı ve haberlerdeki kilit aktörler.
  const aktorHavuzu = useMemo(() => {
    const harita = new Map();
    const ekle = (ad) => {
      const temiz = String(ad || '').split('(').at(0).trim();
      if (temiz.length < 2) return;
      harita.set(temiz, (harita.get(temiz) || 0) + 1);
    };
    (gununNabzi?.topAktorler || []).forEach(ekle);
    [...haberler, ...arsivHaberler].forEach((h) => (h.kilit_aktorler || []).forEach(ekle));
    return Array.from(harita.entries())
      .sort((a, b) => b.at(1) - a.at(1))
      .map(([ad]) => ad)
      .slice(0, 300);
  }, [gununNabzi, haberler, arsivHaberler]);

  const aktorAramaSonuclari = useMemo(() => {
    const q = aktorArama.trim().toLocaleLowerCase('tr-TR');
    if (!q) return [];
    return aktorHavuzu.filter((a) => a.toLocaleLowerCase('tr-TR').includes(q)).slice(0, 14);
  }, [aktorArama, aktorHavuzu]);

  const toplamOy = ongoruOylari.katiliyorum + ongoruOylari.gerceklesmez;
  const katiliyorumYuzde = toplamOy > 0 ? Math.round((ongoruOylari.katiliyorum / toplamOy) * 100) : 50;
  const gerceklesmezYuzde = 100 - katiliyorumYuzde;

  // Öngörü penceresi, haber tarihinden sabit 30 gün değil, tahminin
  // kendisi için belirlenen son tarihe göre hesaplanır.
  const ongoruTakipEdiliyor = Boolean(detay?.id && takipEdilenOngoruler.includes(detay.id));
  const ongoruBaslangicMs = Date.parse(detay?.ongoruler?.olusturma_tarihi || detay?.created_at || '');
  const ongoruBitisMs = ongoruSonGunMs(detay?.ongoruler, detay?.created_at);
  const toplamOngoruGun = Number.isFinite(ongoruBaslangicMs) && Number.isFinite(ongoruBitisMs) ? Math.max(1, Math.ceil((ongoruBitisMs - ongoruBaslangicMs) / 86400000)) : 30;
  const gecenGunSayisi = Number.isFinite(ongoruBaslangicMs) ? Math.min(toplamOngoruGun, Math.max(0, Math.floor((saat - ongoruBaslangicMs) / 86400000))) : 0;
  const kalanGunSayisi = Number.isFinite(ongoruBitisMs) ? Math.max(0, Math.ceil((ongoruBitisMs - saat) / 86400000)) : 0;
  const ongoruDurumGoster = ongoruDurumGorunumu(detay?.ongoruler, detay?.created_at, saat);

  useEffect(() => { const timer = setInterval(() => setSaat(Date.now()), 60000); return () => clearInterval(timer); }, []);

  useEffect(() => {
    if (!detay?.id) return;
    let iptal = false;
    setSurecAnalizi({ haberId: detay.id, metin: '', hata: '' });
    setSurecAnaliziYukleniyor(true);
    fetch('/api/haber-surec-analizi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ haberId: detay.id }) })
      .then(async (res) => { const data = await res.json(); if (!res.ok || !data.analiz) throw new Error(data.error || 'Süreç analizi alınamadı.'); if (!iptal) setSurecAnalizi({ haberId: detay.id, metin: data.analiz, hata: '' }); })
      .catch((error) => { if (!iptal) setSurecAnalizi({ haberId: detay.id, metin: '', hata: error?.message || 'Süreç analizi üretilemedi.' }); })
      .finally(() => { if (!iptal) setSurecAnaliziYukleniyor(false); });
    return () => { iptal = true; };
  }, [detay?.id]);

  useEffect(() => {
    if (acikPanel !== 'yorum') return;
    const frame = requestAnimationFrame(() => { yorumInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); yorumInputRef.current?.focus(); });
    return () => cancelAnimationFrame(frame);
  }, [acikPanel, detay?.id]);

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
    { id: 'notlar', ad: `${perspektifVar ? '04' : '03'}. Katkı & Tartışma (${aktifUzmanSerhleri.length + aktifYorumlar.length})` },
  ];


  // Sabit callback referansları, haber kartlarının gereksiz yeniden çizilmesini önler.
  const kartIslemRef = useRef({});
  kartIslemRef.current = { haberiAc, setSekme, setTematikEksen, begeniDegistir, arsivDurumuDegistir };
  const kartIslemleri = useMemo(() => ({
    onOpen: (...args) => kartIslemRef.current.haberiAc(...args),
    onFilterTema: (id) => { kartIslemRef.current.setSekme('gunluk'); kartIslemRef.current.setTematikEksen(id); },
    onLike: (...args) => kartIslemRef.current.begeniDegistir(...args),
    onArchive: (...args) => kartIslemRef.current.arsivDurumuDegistir(...args),
  }), []);

    const gosterilenTakipOngoruleri = takipOngoruleriHaberler.filter((h) => {
    const durum = ongoruDurumGorunumu(h.ongoruler, h.created_at, saat);
    if (ongoruGorunumFiltresi === 'aktif') return durum === 'bekliyor';
    if (ongoruGorunumFiltresi === 'sonuclanan') return ['tuttu', 'kismen', 'degisti', 'belirsiz'].includes(durum);
    return true;
  });

  const brifingKarti = (
      <section className={'briefing-editorial relative overflow-hidden rounded-[24px] ' + (karanlik ? 'briefing-editorial-dark' : 'briefing-editorial-light')}>
        <div className="briefing-editorial-glow" aria-hidden="true" />
        <div className="relative z-10 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="briefing-brand-mark"><Activity className="w-3.5 h-3.5" /></span>
              <span className={'text-[10px] font-bold tracking-[.2em] uppercase ' + (karanlik ? 'text-amber-300' : 'text-amber-600')}>PERSPEKTİF365 / BRİFİNG</span>
            </div>
            <span className={'briefing-live-label ' + (brifingCalisiyor ? 'is-live' : '')}>
              <span />
              {brifingYukleniyor ? 'HAZIRLANIYOR' : brifingCalisiyor ? 'YAYINDA' : 'DÜNÜN BRİFİNGİ'}
            </span>
          </div>
          <div className="grid grid-cols-[1fr_auto] items-end gap-3">
            <div className="min-w-0">
              <div className={'text-[11px] mb-2 ' + (karanlik ? 'text-slate-400' : 'text-slate-500')}>{brifingKisiselMi ? 'SİZE ÖZEL GÜNDEM' : `DÜNÜN BRİFİNGİ${brifingTarihi ? ' • ' + new Date(brifingTarihi + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) : ''}`}</div>
              <h2 className={'briefing-editorial-title ' + (karanlik ? 'text-white' : 'text-slate-950')}>Dünün<br /><span>gündem özeti.</span></h2>
              <p className={'mt-2 max-w-[34rem] text-xs leading-relaxed ' + (karanlik ? 'text-slate-400' : 'text-slate-600')}>Dün yaşanan en önemli gelişmeler, birbirleriyle bağlantıları ve Türkiye açısından anlamları.</p>
            </div>
            <button type="button" onClick={() => sabahBrifingiBaslat(false, false)} disabled={brifingYukleniyor} aria-label={brifingYukleniyor ? 'Brifing hazırlanıyor' : brifingCalisiyor ? 'Brifingi duraklat' : 'Brifingi dinle'} title={brifingCalisiyor ? 'Duraklat' : 'Brifingi dinle'} className="briefing-editorial-play disabled:opacity-50">
              {brifingYukleniyor ? <Loader2 className="w-5 h-5 animate-spin" /> : brifingCalisiyor ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
            </button>
          </div>
          <div className="briefing-editorial-divider my-4" />
          <div className="flex items-center justify-between gap-3">
            <div className={'flex items-center gap-2 text-[10px] ' + (karanlik ? 'text-slate-400' : 'text-slate-500')}>
              <Volume2 className="w-3.5 h-3.5" />
              <span>{brifingYukleniyor ? 'Editoryal özet hazırlanıyor' : brifingCalisiyor ? (sesDurumu.durumMetni || 'Sesli anlatım sürüyor') : sesDurumu.aktif && sesDurumu.tur === 'brifing' && sesDurumu.duraklatildi ? 'Dinleme duraklatıldı' : 'Yaklaşık 3 dakikalık dinleme'}</span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {brifingMetni && <button type="button" onClick={() => sabahBrifingiBaslat(false, true)} disabled={brifingYukleniyor} className={'text-[10px] font-semibold transition ' + (karanlik ? 'text-slate-400 hover:text-amber-300' : 'text-slate-500 hover:text-amber-600')} aria-label="Brifingi yenile"><RefreshCw className={'inline w-3 h-3 mr-1 ' + (brifingYukleniyor ? 'animate-spin' : '')} /> Yenile</button>}
              {brifingMetni && <button type="button" onClick={() => setBrifingAcik(!brifingAcik)} className={'text-[10px] font-semibold transition ' + (karanlik ? 'text-amber-300' : 'text-amber-600')}>{brifingAcik ? 'Metni gizle' : 'Metni oku'}<ChevronDown className={'inline w-3 h-3 ml-1 transition-transform ' + (brifingAcik ? 'rotate-180' : '')} /></button>}
            </div>
          </div>
          <div className={'briefing-editorial-progress mt-3 ' + (brifingCalisiyor ? 'is-playing' : '')}><span /></div>
          {brifingAcik && brifingMetni && <div className={'briefing-editorial-transcript mt-4 pt-4 text-[13px] leading-[1.85] max-h-64 overflow-y-auto ' + (karanlik ? 'text-slate-300' : 'text-slate-700')}>{brifingMetni}</div>}
        </div>
      </section>
    );

  return (
    <div
      data-tema={karanlik ? 'karanlik' : 'aydinlik'}
      className={`min-h-screen font-sans antialiased transition-colors duration-200 ${
        sesDurumu.aktif ? 'pb-32 lg:pb-24' : 'pb-16 lg:pb-8'
      } bg-[var(--p-bg)] text-[var(--p-ink)]`}
    >
      {mesaj && (
        <div role="status" aria-live="polite" className={`p-toast fixed left-1/2 z-[90] flex max-w-[min(92vw,440px)] -translate-x-1/2 items-center gap-3 rounded-2xl border px-4 py-3 text-xs font-semibold shadow-2xl backdrop-blur-xl ${
          sesDurumu.aktif ? 'bottom-32 lg:bottom-20' : 'bottom-16 lg:bottom-6'
        } ${karanlik ? 'border-slate-700 bg-slate-900/95 text-slate-100' : 'border-slate-200 bg-white/95 text-slate-800'}`}>
          <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${/(hata|başarısız|olamadı|üretilemedi|geçersiz)/i.test(mesaj) ? 'bg-rose-500/12 text-rose-500' : 'bg-amber-400/15 text-amber-500'}`}>{/(hata|başarısız|olamadı|üretilemedi|geçersiz)/i.test(mesaj) ? <AlertCircle className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}</span>
          <span className="min-w-0 flex-1 leading-relaxed">{mesaj}</span>
          <button type="button" onClick={() => setMesaj('')} aria-label="Bildirimi kapat" className="rounded-lg p-1 text-[var(--p-ink-soft)] hover:bg-[var(--p-surface-2)]"><X className="h-3.5 w-3.5" /></button>
        </div>
      )}

      <header
        className="sticky top-0 z-30 border-b border-[var(--p-line)] bg-[var(--p-header)]/95 backdrop-blur-md transition-colors"
      >
        <div className="p-header-inner relative max-w-7xl mx-auto px-3 sm:px-4 py-1.5 sm:py-0 sm:h-12 flex flex-wrap sm:flex-nowrap items-center justify-between gap-1.5 sm:gap-2">
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => { setSekme('gunluk'); setKategori('Tümü'); setTematikEksen('Tümü'); setSadeceKritik(false); setSadeceTakipEdilenUzmanlar(false); setAramaMetni(''); }}
              style={SERIF}
              className="whitespace-nowrap text-base sm:text-xl font-bold tracking-tight text-[var(--p-ink)]"
            >
              Perspektif365
            </button>
            <nav aria-label="Ana gezinme" className="p-desktop-icon-nav hidden lg:flex items-center gap-1">
              <button type="button" onClick={() => { setSekme('gunluk'); setKategori('Tümü'); setTematikEksen('Tümü'); setSadeceKritik(false); setSadeceTakipEdilenUzmanlar(false); setAramaMetni(''); }} aria-label="Günlük Akış" title="Günlük Akış" className={`p-desktop-nav-icon ${sekme === 'gunluk' ? 'is-active' : ''}`}>
                <LayoutList className="h-[17px] w-[17px]" /><span className="p-desktop-nav-tooltip">Günlük Akış</span>
              </button>
              <Link href="/takip-akis" aria-label="Kişisel Akış" title="Kişisel Akış" className={`p-desktop-nav-icon ${sekme === 'kisisel-akis' ? 'is-active' : ''}`}>
                <Users className="h-[17px] w-[17px]" /><span className="p-desktop-nav-tooltip">Kişisel Akış</span>
              </Link>
              <button type="button" onClick={() => krizZamanTuneliAc('', null)} aria-label="Aktör ve Tünel" title="Aktör & Tünel" className="p-desktop-nav-icon">
                <GitCommit className="h-[17px] w-[17px]" /><span className="p-desktop-nav-tooltip">Aktör & Tünel</span>
              </button>
              <button type="button" onClick={() => setSekme('haftalik')} aria-label="Pazar Dosyası" title="Pazar Dosyası" className={`p-desktop-nav-icon ${sekme === 'haftalik' ? 'is-active' : ''}`}>
                <Calendar className="h-[17px] w-[17px]" /><span className="p-desktop-nav-tooltip">Pazar Dosyası</span>
              </button>
              <button type="button" onClick={() => setSekme('kisiler')} aria-label="Kişiler ve Uzmanlar" title="Kişiler & Uzmanlar" className={`p-desktop-nav-icon ${sekme === 'kisiler' ? 'is-active' : ''}`}>
                <Users className="h-[17px] w-[17px]" /><span className="p-desktop-nav-tooltip">Kişiler & Uzmanlar</span>
              </button>
              <button type="button" onClick={() => (kullanici ? setProfilMerkeziAcik(true) : setAuthModal(true))} aria-label="Profil ve Dosyam" title="Profil & Dosyam" className="p-desktop-nav-icon">
                <Folder className="h-[17px] w-[17px]" /><span className="p-desktop-nav-tooltip">Profil & Dosyam</span>
              </button>
            </nav>
            <div className={`p-header-search-wrapper transition-all duration-200 ease-out sm:absolute sm:left-1/2 sm:top-1/2 sm:z-10 sm:-translate-x-1/2 sm:-translate-y-1/2 ${aramaGenis ? 'absolute left-3 right-3 top-[calc(100%+6px)] z-50 sm:static sm:left-1/2 sm:right-auto sm:top-1/2 sm:w-[340px]' : 'relative w-[62px] sm:w-[150px]'}`}>
              <div
                onClick={() => {
                  setAramaGenis(true);
                  aramaInputRef.current?.focus();
                }}
                className={`flex min-h-9 w-full items-center gap-2 rounded-2xl px-2.5 py-1.5 transition-all duration-200 cursor-text shadow-sm ${
                  aramaGenis
                    ? karanlik
                      ? 'border border-white/10 bg-[#1b222e]/95 text-slate-100 shadow-black/20'
                      : 'border border-slate-200 bg-white/95 text-slate-800 shadow-slate-900/10'
                    : 'border border-transparent bg-transparent shadow-none'
                }`}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setAramaGenis(true);
                    aramaInputRef.current?.focus();
                  }}
                  aria-label="Arama Yap"
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--p-ink-soft)]"
                >
                  <Search className="h-4 w-4" />
                </button>
                {!aramaGenis && (
                  <span className="select-none whitespace-nowrap text-xs text-[var(--p-ink-soft)]">Ara</span>
                )}
                <input
                  ref={aramaInputRef}
                  onFocus={() => setAramaGenis(true)}
                  onBlur={() => { if (!aramaMetni) setAramaGenis(false); }}
                  type="search"
                  enterKeyHint="search"
                  aria-label="Haberlerde ara"
                  value={aramaMetni}
                  onChange={(e) => {
                    if (sekme !== 'gunluk') setSekme('gunluk');
                    setAramaMetni(e.target.value);
                  }}
                  placeholder="Ülke, aktör veya kavram ara..."
                  className={`min-w-0 flex-1 bg-transparent text-xs placeholder:text-[var(--p-ink-soft)] focus:outline-none text-[var(--p-ink)] ${aramaGenis ? 'block w-full opacity-100' : 'hidden w-0 opacity-0'}`}
                />
                {aramaMetni && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setAramaMetni('');
                      aramaInputRef.current?.focus();
                    }}
                    aria-label="Aramayı temizle"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--p-ink-soft)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="p-header-actions flex items-center gap-0.5 sm:gap-1 shrink-0 order-2 sm:order-3">
            <div className="relative">
              <button
                type="button"
                onClick={() => setAnalizMenuAcik((acik) => !acik)}
                aria-haspopup="menu"
                aria-expanded={analizMenuAcik}
                title="Analiz Araçları"
                className={`hidden sm:flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 text-xs2 font-bold rounded-xl transition border ${
                  karanlik
                    ? 'text-slate-200 bg-slate-800/90 border-slate-700 hover:bg-slate-800'
                    : 'text-slate-800 bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Sparkles className={`w-3.5 h-3.5 shrink-0 ${karanlik ? 'text-amber-300' : 'text-amber-500'}`} />
                <span className="hidden sm:inline">Analiz Araçları</span>
                <ChevronDown
                  className={`w-3 h-3 shrink-0 transition-transform ${analizMenuAcik ? 'rotate-180' : ''}`}
                />
              </button>

              {analizMenuAcik && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setAnalizMenuAcik(false)}
                    aria-hidden="true"
                  />
                  <div
                    role="menu"
                    className={`fixed left-3 right-3 top-14 z-50 max-h-[70vh] overflow-y-auto rounded-2xl border shadow-2xl sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-72 ${
                      karanlik
                        ? 'bg-[#161A22] border-slate-800 text-slate-100'
                        : 'bg-white border-slate-200 text-slate-900'
                    }`}
                  >
                    {ANALIZ_ARACLARI.map((arac) => {
                      const Ikon = arac.ikon;
                      return (
                        <Link
                          key={arac.href}
                          href={arac.href}
                          role="menuitem"
                          onClick={() => setAnalizMenuAcik(false)}
                          className={`flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition border-b last:border-b-0 ${
                            karanlik
                              ? 'border-slate-800 hover:bg-slate-800/60'
                              : 'border-slate-100 hover:bg-slate-50'
                          }`}
                        >
                          <Ikon className={`mt-0.5 w-3.5 h-3.5 shrink-0 ${karanlik ? 'text-amber-300' : 'text-amber-500'}`} />
                          <span className="min-w-0">
                            <span className="block text-xs font-bold">{arac.ad}</span>
                            <span className={`block text-2xs text-[var(--p-ink-soft)]`}>{arac.aciklama}</span>
                          </span>
                        </Link>
                      );
                    })}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => { setAnalizMenuAcik(false); krizZamanTuneliAc('', null); }}
                      className={`flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition border-t ${karanlik ? 'border-slate-800 hover:bg-slate-800/60' : 'border-slate-100 hover:bg-slate-50'}`}
                    >
                      <GitCommit className={`mt-0.5 w-3.5 h-3.5 shrink-0 ${karanlik ? 'text-amber-300' : 'text-amber-500'}`} />
                      <span className="min-w-0"><span className="block text-xs font-bold">Aktör & Tünel</span><span className="block text-2xs text-[var(--p-ink-soft)]">Aktörleri ve gelişmeleri izle</span></span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => { setAnalizMenuAcik(false); setGunlukOkumaAcik(true); }}
                      className={`flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition border-t ${
                        karanlik
                          ? 'border-slate-800 hover:bg-slate-800/60'
                          : 'border-slate-100 hover:bg-slate-50'
                      }`}
                    >
                      <BookOpen className={`mt-0.5 w-3.5 h-3.5 shrink-0 ${karanlik ? 'text-amber-300' : 'text-amber-500'}`} />
                      <span className="min-w-0">
                        <span className="block text-xs font-bold">Okuma Zamanı</span>
                        <span className={`block text-2xs text-[var(--p-ink-soft)]`}>Günün okuma önerileri</span>
                      </span>
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  if (!kullanici) { setAuthModal(true); return; }
                  setBildirimPanelAcik((acik) => !acik);
                  uygulamaBildirimleriniYenile();
                }}
                aria-label="Uygulama içi bildirimler"
                aria-expanded={bildirimPanelAcik}
                title="Bildirimler"
                className={`p-notification-trigger relative grid h-9 w-9 place-items-center rounded-xl border-0 transition hover:bg-slate-500/10 ${bildirimPanelAcik ? 'bg-amber-400/10 text-amber-500' : 'text-[var(--p-ink-soft)]'}`}
              >
                <Bell className="h-4 w-4" />
                {uygulamaBildirimleri.some((x) => !x.read_at) && (
                  <span className="absolute -right-1 -top-1 min-w-4 h-4 rounded-full bg-rose-500 px-1 text-[9px] font-bold leading-4 text-white ring-2 ring-[var(--p-header)]">{uygulamaBildirimleri.filter((x) => !x.read_at).length > 9 ? '9+' : uygulamaBildirimleri.filter((x) => !x.read_at).length}</span>
                )}
              </button>
              {bildirimPanelAcik && (
                <>
                  <button type="button" aria-label="Bildirim panelini kapat" className="fixed inset-0 z-40 cursor-default" onClick={() => setBildirimPanelAcik(false)} />
                  {createPortal(<section className="p-notification-popover fixed right-3 top-[calc(env(safe-area-inset-top)+60px)] z-[70] w-[min(390px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] shadow-2xl">
                    <div className="flex items-center justify-between gap-3 border-b border-[var(--p-line)] px-4 py-3">
                      <div>
                        <h2 className="text-sm font-bold">Bildirimler</h2>
                        <p className="text-2xs text-[var(--p-ink-soft)]">Cihazına gelen bildirimlerin uygulama geçmişi</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={uygulamaBildirimleriniYenile} aria-label="Bildirimleri yenile" className="rounded-lg p-1.5 text-[var(--p-ink-soft)] hover:bg-[var(--p-surface-2)]"><RefreshCw className={`h-3.5 w-3.5 ${bildirimlerYukleniyor ? 'animate-spin' : ''}`} /></button>
                        {uygulamaBildirimleri.some((x) => !x.read_at) && <button type="button" onClick={uygulamaBildirimlerininTumunuOku} className="text-2xs font-semibold text-amber-500">Tümünü okundu yap</button>}
                      </div>
                    </div>
                    <div className="max-h-[min(65vh,520px)] overflow-y-auto">
                      {bildirimlerYukleniyor && uygulamaBildirimleri.length === 0 && <p className="p-5 text-center text-xs text-[var(--p-ink-soft)]">Bildirimler yükleniyor…</p>}
                      {!bildirimlerYukleniyor && uygulamaBildirimleri.length === 0 && <p className="p-6 text-center text-xs leading-relaxed text-[var(--p-ink-soft)]">Henüz bir bildirimin yok. Kritik gelişmeler ve takip ettiğin öngörülerin sonuçları burada birikecek.</p>}
                      {uygulamaBildirimleri.map((b) => (
                        <button key={b.id} type="button" onClick={() => uygulamaBildiriminiAc(b)} className={`block w-full border-b border-[var(--p-line)] px-4 py-3 text-left transition hover:bg-[var(--p-surface-2)] ${b.read_at ? 'opacity-70' : 'bg-amber-400/[.045]'}`}>
                          <span className="flex items-start gap-2">
                            {!b.read_at && <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />}
                            <span className="min-w-0 flex-1">
                              <span className="block text-xs font-bold">{b.title}</span>
                              <span className="mt-1 block text-xs leading-relaxed text-[var(--p-ink-soft)]">{b.body}</span>
                              <span className="mt-1.5 block text-2xs text-[var(--p-ink-soft)]">{new Date(b.created_at).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>, document.body)}
                </>
              )}
            </div>

            <button
              type="button"
              onClick={temaDegistir}
              title={karanlik ? 'Aydınlık Moda Geç' : 'Karanlık Moda Geç'}
              aria-label={karanlik ? 'Aydınlık moda geç' : 'Karanlık moda geç'}
              className={`p-2 sm:p-2.5 rounded-xl transition ${
                karanlik
                  ? 'text-amber-300 bg-slate-800/90 hover:bg-slate-800'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {karanlik ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {kullanici ? (
              <div className="relative flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setHesapMenuAcik((acik) => !acik)}
                  aria-haspopup="menu"
                  aria-expanded={hesapMenuAcik}
                  title="Hesabım"
                  className={`flex items-center gap-1.5 px-2 py-1.5 text-xs2 font-bold rounded-xl transition border ${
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
                  <span className="p-header-profile-name max-w-[75px] sm:max-w-[130px] truncate">
                    {kullaniciProfil?.unvan && kullaniciProfil.unvan !== 'Belirtmek İstemiyorum'
                      ? `${kullaniciProfil.unvan} `
                      : ''}
                    {kullaniciProfil?.ad_soyad || kullaniciAdSoyad || kullanici.email.split('@').at(0)}
                  </span>
                  <ChevronDown
                    className={`p-header-profile-chevron w-3 h-3 shrink-0 transition-transform ${hesapMenuAcik ? 'rotate-180' : ''}`}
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
                            className={`block text-2xs truncate text-[var(--p-ink-soft)]`}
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
                      {kullaniciProfil?.rol === 'admin' && (
                        <a
                          href="/yonetim"
                          role="menuitem"
                          onClick={() => setHesapMenuAcik(false)}
                          className={`flex w-full items-center gap-2.5 px-3.5 py-2.5 text-xs font-semibold transition ${
                            karanlik ? 'hover:bg-slate-800/60' : 'hover:bg-slate-50'
                          }`}
                        >
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                          Yönetim Paneli
                        </a>
                      )}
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
            <div className="relative">
              <button
                type="button"
                onClick={() => setDahaFazlaAcik((acik) => !acik)}
                aria-haspopup="menu"
                aria-expanded={dahaFazlaAcik}
                aria-label="Diğer işlemler"
                className="p-2 sm:p-2.5 rounded-xl text-[var(--p-ink-soft)] transition hover:bg-slate-500/10"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
              {dahaFazlaAcik && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setDahaFazlaAcik(false)}
                    aria-hidden="true"
                  />
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] shadow-2xl"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      disabled={bildirimIslemde}
                      onClick={() => { setDahaFazlaAcik(false); bildirimTiklandi(); }}
                      className="flex w-full items-center gap-2.5 border-t border-[var(--p-line)] px-3.5 py-2.5 text-left text-xs font-semibold text-[var(--p-ink)] transition hover:bg-slate-500/10 disabled:opacity-50"
                    >
                      {bildirimAktif ? <BellRing className="w-3.5 h-3.5 shrink-0 text-amber-500" /> : <Bell className="w-3.5 h-3.5 shrink-0" />}
                      {bildirimAktif ? 'Bildirimler Açık' : 'Bildirimleri Aç'}
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={uygulamayiYukle}
                      className="flex w-full items-center gap-2.5 border-t border-[var(--p-line)] px-3.5 py-2.5 text-left text-xs font-semibold text-[var(--p-ink)] transition hover:bg-slate-500/10"
                    >
                      {kurulumYuklendi ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                      ) : (
                        <Download className="w-3.5 h-3.5 shrink-0" />
                      )}
                      {kurulumYuklendi ? 'Uygulama Yüklü' : 'Uygulamayı Yükle'}
                    </button>

                  </div>
                </>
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
              <BellRing className={`w-4 h-4 ${karanlik ? 'text-amber-400' : 'text-amber-500'}`} />
              <h3 style={SERIF} className="text-base font-bold">Bildirim Tercihi</h3>
            </div>
            <p className={`text-xs leading-relaxed mb-4 text-[var(--p-ink-soft)]`}>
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

      {kurulumModalAcik && (
        <div
          onClick={() => setKurulumModalAcik(false)}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-sm rounded-2xl p-5 shadow-2xl border ${
              karanlik ? 'bg-[#161A22] border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-start justify-between gap-3 mb-1">
              <div className="flex items-center gap-2">
                <Download className={`w-4 h-4 ${karanlik ? 'text-amber-300' : 'text-slate-900'}`} />
                <h3 style={SERIF} className="text-base font-bold">Uygulamayı Yükle</h3>
              </div>
              <button
                type="button"
                onClick={() => setKurulumModalAcik(false)}
                aria-label="Kapat"
                className="p-2 rounded-lg text-[var(--p-ink-soft)] transition hover:bg-slate-500/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs leading-relaxed mb-4 text-[var(--p-ink-soft)]">
              Perspektif365 ana ekranınıza eklenir. Uygulama gibi açılır, adres çubuğu görünmez.
            </p>

            {kurulumYuklendi ? (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-3 text-xs leading-relaxed">
                Bu cihazda uygulama zaten yüklü. Ana ekranınızdaki Perspektif365 simgesinden açabilirsiniz.
              </div>
            ) : (
              <>
                {kurulumIstemi && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        kurulumIstemi.prompt();
                        const secim = await kurulumIstemi.userChoice;
                        setKurulumIstemi(null);
                        if (secim?.outcome === 'accepted') {
                          setKurulumYuklendi(true);
                          setKurulumModalAcik(false);
                          uyari('Perspektif365 ana ekranınıza eklendi.');
                        }
                      } catch {
                        setKurulumIstemi(null);
                      }
                    }}
                    className="w-full mb-4 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-slate-900 text-white transition hover:bg-slate-800"
                  >
                    Tek Dokunuşla Ekle
                  </button>
                )}

                <div className="text-2xs font-bold uppercase tracking-widest text-slate-400 mb-2">
                  Adım Adım
                </div>
                <ol className="space-y-2 text-xs leading-relaxed">
                  {(kurulumPlatform === 'ios'
                    ? [
                        'Safari\'de sayfanın altındaki Paylaş düğmesine dokunun.',
                        'Açılan listede "Ana Ekrana Ekle" seçin.',
                        'Sağ üstteki "Ekle" düğmesine dokunun.',
                      ]
                    : kurulumPlatform === 'android'
                    ? [
                        'Tarayıcının sağ üstündeki üç noktaya dokunun.',
                        '"Uygulamayı yükle" veya "Ana ekrana ekle" seçin.',
                        '"Yükle" düğmesine dokunun.',
                      ]
                    : [
                        'Adres çubuğunun sağındaki yükle simgesine tıklayın.',
                        'Açılan pencerede "Yükle" düğmesine tıklayın.',
                        'Uygulama masaüstünüze kısayol olarak eklenir.',
                      ]
                  ).map((adim, i) => (
                    <li key={i} className="flex gap-2.5">
                      <span
                        className={`w-5 h-5 shrink-0 rounded-full text-2xs font-bold flex items-center justify-center ${
                          karanlik ? 'bg-slate-800 text-amber-300' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {i + 1}
                      </span>
                      <span>{adim}</span>
                    </li>
                  ))}
                </ol>

                {kurulumPlatform === 'android' && (
                  <p className="mt-3 text-2xs leading-relaxed text-[var(--p-ink-soft)]">
                    Chrome kullanmıyorsanız bu adımlar farklı olabilir. Chrome ile açmanız önerilir.
                  </p>
                )}
                {kurulumPlatform === 'ios' && (
                  <div className="mt-3 space-y-2">
                    <div
                      className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${
                        karanlik ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200 bg-slate-50'
                      }`}
                    >
                      <span className="w-9 h-9 shrink-0 rounded-full flex items-center justify-center bg-amber-400 text-slate-950">
                        <Share2 className="w-4 h-4" />
                      </span>
                      <span className="text-2xs leading-relaxed">
                        Safari'nin alt çubuğunda bu simgeye dokunun. Açılan listede "Ana Ekrana Ekle" yazar.
                      </span>
                    </div>
                    <p className="text-2xs leading-relaxed text-[var(--p-ink-soft)]">
                      Bu adımlar yalnızca Safari'de çalışır. iPhone bildirimlerini açmak için de Ana Ekrana Ekle gerekir.
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {onboardingAcik && (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-[#10151d] text-slate-100">
          <div className="pointer-events-none fixed -left-24 -top-24 h-80 w-80 rounded-full bg-amber-400/10 blur-3xl motion-safe:animate-pulse" />
          <div className="pointer-events-none fixed -bottom-28 -right-24 h-96 w-96 rounded-full bg-sky-400/10 blur-3xl motion-safe:animate-pulse" />
          <div className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-center px-5 py-10 sm:px-8 lg:px-12">
            {onboardingModu === 'ziyaretci' ? (
              <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_.9fr]">
                <div className="max-w-2xl">
                  <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-amber-400/10 px-3 py-1.5 text-[10px] font-bold tracking-[.2em] text-amber-300"><Sparkles className="h-3.5 w-3.5" /> PERSPEKTİF365 · DÜNYAYA BİR DE PERSPEKTİF</div>
                  <p className="mb-3 text-xs font-semibold uppercase tracking-[.22em] text-slate-400">Haberin ötesinde. Bağlamın içinde.</p>
                  <h1 style={SERIF} className="max-w-2xl text-4xl font-bold leading-[1.04] tracking-tight sm:text-6xl">Dünyada ne oluyor, <span className="text-amber-300">neden oluyor?</span></h1>
                  <p className="mt-6 max-w-xl text-sm leading-7 text-slate-300 sm:text-base">Uluslararası gündemi, dış politikayı ve güç dengelerini tek tek haberlerden ibaret görmeyin. Gelişmelerin arka planını, aktörlerini ve Türkiye'ye yansımalarını birlikte okuyun.</p>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <button type="button" onClick={() => { try { localStorage.setItem('perspektif_karsilama_ziyaretci_v2', '1'); } catch {} setOnboardingAcik(false); setAuthMod('kayit'); setAuthModal(true); }} className="rounded-full bg-amber-400 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-400/10 transition hover:-translate-y-0.5 hover:bg-amber-300">Ücretsiz hesap oluştur <ArrowUpRight className="ml-1 inline h-4 w-4" /></button>
                    <button type="button" onClick={() => { try { localStorage.setItem('perspektif_karsilama_ziyaretci_v2', '1'); } catch {} setOnboardingAcik(false); }} className="rounded-full border border-white/15 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:border-white/35 hover:bg-white/5">Hesap açmadan keşfet</button>
                    <button type="button" onClick={() => { try { localStorage.setItem('perspektif_karsilama_ziyaretci_v2', '1'); } catch {} setOnboardingAcik(false); setAuthMod('giris'); setAuthModal(true); }} className="px-3 py-3 text-xs font-semibold text-slate-400 transition hover:text-white">Zaten hesabım var</button>
                  </div>
                  <p className="mt-7 text-[11px] leading-relaxed text-slate-500">Kayıt olmadan haberleri okuyabilirsiniz. Hesap açtığınızda ilgi alanlarınızı seçip kişisel gündeminizi oluşturabilirsiniz.</p>
                </div>
                <div className="relative mx-auto w-full max-w-md">
                  <div className="absolute inset-8 rounded-[36px] bg-amber-300/10 blur-3xl" />
                  <div className="relative space-y-3 rounded-[30px] border border-white/10 bg-white/[.045] p-5 shadow-2xl backdrop-blur-xl sm:p-7">
                    <div className="flex items-center justify-between border-b border-white/10 pb-4"><span className="text-[10px] font-bold tracking-[.2em] text-amber-300">PLATFORMU TANI</span><span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_14px_rgba(52,211,153,.8)]" /></div>
                    {[
                      ['01', 'Önemli haber akışı', 'Önem puanı 7+ gelişmeler ve kaynak çeşitliliği'],
                      ['02', 'Yapay zekâ analizleri', 'Arka plan, aktörler ve olası etkiler'],
                      ['03', 'Akademik araştırma', 'Haberlerle ilişkili bilimsel makaleler'],
                      ['04', 'Kişisel gündem', 'Takip ettiğin konulara özel öneriler ve haftalık analiz'],
                    ].map(([sayi, baslik, aciklama]) => (
                      <div key={sayi} className="group flex items-center gap-4 rounded-2xl border border-white/[.07] bg-slate-950/30 p-4 transition duration-500 hover:translate-x-1 hover:border-amber-300/30">
                        <span className="font-mono text-sm text-amber-300/70">{sayi}</span><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-slate-100">{baslik}</p><p className="mt-1 text-[11px] text-slate-400">{aciklama}</p></div><ArrowUpRight className="h-4 w-4 text-slate-500 transition group-hover:text-amber-300" />
                      </div>
                    ))}
                    <div className="pt-2 text-center text-[10px] tracking-[.18em] text-slate-500">BİLGİ · BAĞLAM · ANALİZ</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mx-auto w-full max-w-4xl">
                <div className="mb-8 flex items-center justify-between gap-4"><div><p className="text-[10px] font-bold tracking-[.2em] text-amber-300">PERSPEKTİF365 · KİŞİSEL GÜNDEM</p><p className="mt-1 text-xs text-slate-400">İstediğiniz zaman profilinizden değiştirebilirsiniz.</p></div><button type="button" onClick={() => { try { localStorage.setItem('perspektif_karsilama_uye_v2', '1'); } catch {} setOnboardingAcik(false); }} className="rounded-full border border-white/15 px-4 py-2 text-xs text-slate-300 hover:bg-white/5">Şimdilik atla</button></div>
                <div className="mb-7 flex items-center gap-2"><span className="h-1.5 flex-1 rounded-full bg-amber-300" /><span className={`h-1.5 flex-1 rounded-full ${onboardingAdim >= 2 ? 'bg-amber-300' : 'bg-white/10'}`} /></div>
                {onboardingAdim === 1 ? (
                  <>
                    <h1 style={SERIF} className="text-3xl font-bold tracking-tight sm:text-5xl">Neleri takip etmek istersiniz?</h1>
                    <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400">Ana konuları ve isterseniz alt başlıkları seçin. Uluslararası gündem varsayılan odağımız; Türkiye gündemini de listenize ekleyebilirsiniz.</p>
                    <div className="mt-7 grid gap-3 sm:grid-cols-2">
                      {KATEGORILER.map((k) => {
                        const secili = onboardingSecili.includes(k.id);
                        return <div key={k.id} className={`rounded-2xl border p-4 transition ${secili ? 'border-amber-300/50 bg-amber-300/[.07]' : 'border-white/10 bg-white/[.025]'}`}>
                          <button type="button" onClick={() => setOnboardingSecili((onceki) => {
                            const konuIdleri = [k.id, ...(k.altKonular || []).map((alt) => alt.id)];
                            return secili ? onceki.filter((x) => !konuIdleri.includes(x)) : [...onceki, k.id];
                          })} className="flex w-full items-center justify-between gap-3 text-left"><span className="text-sm font-semibold">{k.ad}</span><span className={`grid h-5 w-5 place-items-center rounded-full border text-[10px] ${secili ? 'border-amber-300 bg-amber-300 text-slate-950' : 'border-white/25 text-slate-500'}`}>{secili ? '✓' : '+'}</span></button>
                          {secili && (k.altKonular || []).length > 0 && <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/10 pt-3">{k.altKonular.map((alt) => {
                            const altSecili = onboardingSecili.includes(alt.id);
                            return <button key={alt.id} type="button" onClick={() => setOnboardingSecili((onceki) => onceki.includes(alt.id) ? onceki.filter((x) => x !== alt.id) : [...onceki, alt.id])} className={`rounded-full border px-2.5 py-1 text-[10px] transition ${altSecili ? 'border-amber-300 bg-amber-300 text-slate-950' : 'border-white/10 text-slate-400 hover:border-white/30'}`}>{alt.ad}</button>;
                          })}</div>}
                        </div>;
                      })}
                    </div>
                    <div className="mt-7 flex items-center justify-between gap-3"><span className="text-xs text-slate-500">{onboardingSecili.length} seçim · İsterseniz boş bırakabilirsiniz</span><button type="button" onClick={() => setOnboardingAdim(2)} className="rounded-full bg-amber-400 px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-300">Devam et <ArrowUpRight className="ml-1 inline h-4 w-4" /></button></div>
                  </>
                ) : (
                  <>
                    <h1 style={SERIF} className="text-3xl font-bold tracking-tight sm:text-5xl">Gündeminizin aktörlerini belirleyin.</h1>
                    <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-400">Takip etmek istediğiniz lider, kurum veya ülkeleri virgülle ayırarak ekleyin. Haber önerileriniz ve bildirimleriniz bu tercihlerden yararlanır.</p>
                    <div className="mt-7 rounded-2xl border border-white/10 bg-white/[.035] p-4 sm:p-5"><label className="mb-2 block text-xs font-semibold text-slate-300">Takip etmek istediğiniz aktörler</label><textarea value={onboardingAktorler} onChange={(e) => setOnboardingAktorler(e.target.value)} rows={3} placeholder="Örn. ABD, Çin, NATO, Avrupa Birliği, Birleşmiş Milletler" className="w-full resize-y rounded-xl border border-white/10 bg-slate-950/50 px-3 py-3 text-sm text-white outline-none placeholder:text-slate-600 focus:border-amber-300/50" /></div>
                    <button type="button" onClick={() => setOnboardingBildirim((v) => !v)} className="mt-4 flex w-full items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[.035] p-4 text-left"><span><span className="block text-sm font-semibold">Önemli gelişme bildirimleri</span><span className="mt-1 block text-xs text-slate-400">Kritik gelişmeler ve sabah brifingi için bildirim izni iste.</span></span><span className={`relative h-6 w-11 shrink-0 rounded-full transition ${onboardingBildirim ? 'bg-amber-400' : 'bg-slate-700'}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${onboardingBildirim ? 'left-[22px]' : 'left-0.5'}`} /></span></button>
                    <div className="mt-7 flex flex-wrap items-center justify-between gap-3"><button type="button" onClick={() => setOnboardingAdim(1)} className="px-3 py-2 text-xs font-semibold text-slate-400 hover:text-white">Geri dön</button><div className="flex gap-2"><button type="button" disabled={onboardingKaydediliyor} onClick={() => onboardingTamamla(false)} className="rounded-full border border-white/15 px-4 py-3 text-xs font-semibold text-slate-300 disabled:opacity-50">Bildirim olmadan bitir</button><button type="button" disabled={onboardingKaydediliyor} onClick={() => onboardingTamamla(onboardingBildirim)} className="rounded-full bg-amber-400 px-5 py-3 text-xs font-bold text-slate-950 disabled:opacity-50">{onboardingKaydediliyor ? 'Kaydediliyor…' : onboardingBildirim ? 'Kaydet ve bildirimleri aç' : 'Tercihlerimi kaydet'}</button></div></div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {cevrimdisi && (
        <div className="mx-auto mt-3 max-w-7xl px-3 sm:px-4">
          <div className="flex items-start gap-2 rounded-xl border border-rose-400/40 bg-rose-400/10 px-3.5 py-2 text-xs2 leading-relaxed text-[var(--p-ink)]">
            <span>Çevrimdışı mod: son yüklenen haberler gösteriliyor.</span>
          </div>
        </div>
      )}

      {duyuru && (
        <div className="mx-auto mt-3 max-w-7xl px-3 sm:px-4">
          <div className="flex items-start gap-2 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3.5 py-2 text-xs2 leading-relaxed text-[var(--p-ink)]">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
            <span>{duyuru}</span>
          </div>
        </div>
      )}

      <div className="p-editorial-masthead max-w-7xl mx-auto px-3 sm:px-6"><div className="flex items-center justify-between gap-3 py-1.5 border-b border-[var(--p-line)]"><span className="text-[10px] font-semibold tracking-[0.16em] uppercase text-[var(--p-ink-soft)]">Bağımsız gündem ve analiz</span><span className="text-[10px] font-medium text-[var(--p-ink-soft)]">{new Date().toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span></div></div><div className="max-w-7xl mx-auto px-3 sm:px-5 pt-1.5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <aside className="hidden lg:block lg:col-span-2 sticky top-20 space-y-5">
          <div className={`p-desktop-bulletin text-[var(--p-ink)]`}>
            <div className="px-2 pb-3 pt-1 text-[10px] font-bold tracking-[.2em] text-amber-500">PERSPEKTİF365 · BÜLTEN</div>
            {[
              { id: 'gunluk', ad: 'Günlük Akış', aciklama: 'Günün öne çıkan haberleri', ikon: LayoutList },
              { id: 'kisisel-akis', ad: 'Kişisel Akış', aciklama: 'Takip ettiğin uzmanların şerhleri', ikon: Users, href: '/takip-akis' },
              { id: 'tunel', ad: 'Aktör & Tünel', aciklama: 'Aktörler ve gelişmeler', ikon: GitCommit, onClick: () => krizZamanTuneliAc('', null) },
              { id: 'haftalik', ad: 'Pazar Dosyası', aciklama: 'Haftalık değerlendirmeler', ikon: Calendar },
              { id: 'kisiler', ad: 'Kişiler & Uzmanlar', aciklama: 'İsimler ve uzman görüşleri', ikon: Users },
              { id: 'dosyam', ad: 'Profil & Dosyam', aciklama: 'Kaydettiklerin ve profilin', ikon: User, onClick: () => (kullanici ? setProfilMerkeziAcik(true) : setAuthModal(true)) },
            ].map((item) => {
              const Ikon = item.ikon; const aktif = sekme === item.id;
              const ortakSinif = `p-bulletin-link flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition-all duration-300 ${aktif ? 'is-active' : ''}`;
              const icerik = <><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-500/10 text-amber-500"><Ikon className="h-4 w-4" /></span><span className="min-w-0 flex-1"><span className="block text-xs font-semibold">{item.ad}</span><span className="mt-0.5 block text-[10px] leading-snug opacity-55">{item.aciklama}</span></span><ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-30 transition-transform duration-300 group-hover:translate-x-1" /></>;
              return item.href
                ? <Link key={item.id} href={item.href} className={ortakSinif}>{icerik}</Link>
                : <button key={item.id} type="button" onClick={() => item.onClick ? item.onClick() : setSekme(item.id)} className={ortakSinif}>{icerik}</button>;
            })}
          </div>

          {kullanici && (
            <div className={`space-y-1 pt-2 border-t border-[var(--p-line)]`}>
              <div className="px-2.5 pb-1.5 text-2xs font-bold uppercase tracking-widest text-slate-400">
                KLASÖRLERİM
              </div>
              {dosyamKlasorleri.map((k) => (
                <button
                  key={k}
                  onClick={() => { setSekme('dosyam'); setDosyamKlasorFiltre(k); setDosyaSentezRaporu(null); }}
                  className={`w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs transition ${
                    sekme === 'dosyam' && dosyamKlasorFiltre === k
                      ? karanlik ? 'bg-amber-500/20 text-amber-300 font-bold' : 'bg-amber-50 text-slate-800 font-bold'
                      : karanlik ? 'text-slate-400 hover:bg-[#161A22]' : 'text-slate-600 hover:bg-white'
                  }`}
                >
                  <Folder className={`w-3.5 h-3.5 shrink-0 ${karanlik ? 'text-amber-400' : 'text-amber-500'}`} />
                  <span className="truncate">{k}</span>
                </button>
              ))}
              <form onSubmit={(e) => { e.preventDefault(); haberKlasoruOlustur(yeniHaberKlasoru); }} className={`mt-2 flex items-center gap-2 rounded-2xl border p-1.5 ${karanlik ? 'border-slate-700/80 bg-[#121923]/75' : 'border-slate-200 bg-white/80'}`}>
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-amber-400/12 text-amber-500"><FolderPlus className="h-4 w-4" /></span>
                <input
                  type="text"
                  value={yeniHaberKlasoru}
                  onChange={(e) => setYeniHaberKlasoru(e.target.value)}
                  maxLength={48}
                  placeholder="Klasör adı"
                  aria-label="Yeni klasör adı"
                  className="h-8 min-w-0 flex-1 border-0 bg-transparent px-1 text-xs outline-none focus:ring-0"
                />
                <button type="submit" disabled={haberKlasoruOlusturuluyor || !yeniHaberKlasoru.trim()} className="inline-flex h-8 shrink-0 items-center gap-1 rounded-xl bg-amber-400 px-2.5 text-[11px] font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-45">
                  {haberKlasoruOlusturuluyor ? <Loader2 className="h-3 w-3 animate-spin" /> : <FolderPlus className="h-3 w-3" />} Ekle
                </button>
              </form>
            </div>
          )}
        </aside>

        <div className="p-desktop-briefing">{brifingKarti}</div>

        <main className="p-feed-main lg:col-span-7 space-y-3">
          {sekme === 'gunluk' && (
            <div className="lg:hidden">{brifingKarti}</div>
          )}

          {sekme === 'gunluk' && (
            <div className="space-y-1.5">
              {!filtrePanelAcik && aktifFiltreSayisi > 0 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setKategori('Tümü');
                      setTematikEksen('Tümü');
                      setSadeceKritik(false);
                      setSadeceTakiptekiOngoruler(false);
                      setGizliKaynaklar([]);
                      setHizliGundem('tumu');
                    }}
                    aria-label="Tüm filtreleri temizle"
                    className="text-xs font-semibold text-[var(--p-ink-soft)] hover:text-[var(--p-ink)] hover:underline px-2 py-1"
                  >
                    Filtreleri temizle
                  </button>
                </div>
              )}

              <div className={`p-filter-reveal ${filtrePanelAcik ? 'is-open' : ''}`} aria-hidden={!filtrePanelAcik}>
                <div className="p-filter-reveal-inner">
                <div className="p-filter-content">
                  <div className="p-filter-tabs mb-3 flex gap-2 rounded-2xl border border-[var(--p-line)] p-1.5">
                    <button type="button" onClick={() => setFiltreKategorisi('konular')} className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-300 ${filtreKategorisi === 'konular' ? 'bg-[var(--p-secili-bg)] text-[var(--p-secili-ink)] shadow-sm' : 'text-[var(--p-ink-soft)] hover:bg-[var(--p-surface-2)]'}`}><BookOpen className="mr-1.5 inline h-3.5 w-3.5" />Konular</button>
                    <button type="button" onClick={() => setFiltreKategorisi('kaynaklar')} className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition-all duration-300 ${filtreKategorisi === 'kaynaklar' ? 'bg-[var(--p-secili-bg)] text-[var(--p-secili-ink)] shadow-sm' : 'text-[var(--p-ink-soft)] hover:bg-[var(--p-surface-2)]'}`}><Eye className="mr-1.5 inline h-3.5 w-3.5" />Kaynaklar</button>
                  </div>
                  {filtreKategorisi === 'konular' && (
              <div
                role="group"
                aria-label="Konu filtresi"
                key={filtreKategorisi}
                className="p-filter-category flex flex-wrap items-center gap-1.5 py-0.5"
              >
                {TEMATIK_EKSENLER.map((eksen) => {
                  const aktif = tematikEksen === eksen.id;
                  const icinde = !aktif && seciliKategori?.id === eksen.id;
                  return (
                    <button
                      key={eksen.id}
                      type="button"
                      aria-pressed={aktif}
                      aria-expanded={icinde || aktif ? seciliKategori?.altKonular.length > 0 : undefined}
                      onClick={() => { setTematikEksen(eksen.id); setAramaMetni(''); }}
                      className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                        aktif
                          ? 'bg-amber-400 text-slate-950 border-amber-400 shadow-sm'
                          : icinde
                          ? 'bg-[var(--p-surface)] text-[var(--p-ink)] border-[var(--p-ink-soft)]'
                          : 'bg-[var(--p-surface)] text-[var(--p-ink-soft)] border-[var(--p-line)] hover:border-[var(--p-ink-soft)]'
                      }`}
                    >
                      {eksen.ad}
                    </button>
                  );
                })}

                {seciliKategoriler.some((kategori) => kategori.altKonular?.length > 0) && (
                  <div className="flex w-full flex-col gap-2 py-1">
                    {seciliKategoriler.filter((kategori) => kategori.altKonular?.length > 0).map((kategori) => (
                      <div
                        key={kategori.id}
                        role="group"
                        aria-label={`${kategori.ad} alt başlıkları`}
                        className="flex w-full flex-wrap items-center gap-1.5"
                      >
                        {seciliKategoriler.length > 1 && (
                          <span className="w-full pt-1 text-[10px] font-bold uppercase tracking-wider text-[var(--p-ink-soft)]">{kategori.ad}</span>
                        )}
                        {seciliKategoriler.length === 1 && (
                          <span className="shrink-0 pr-0.5 text-2xs font-bold uppercase tracking-wider text-[var(--p-ink-soft)]">Alt başlıklar</span>
                        )}
                        <button
                          type="button"
                          aria-pressed={tematikEksen === kategori.id}
                          onClick={() => { setTematikEksen(kategori.id); setAramaMetni(''); }}
                          className={`shrink-0 rounded-full border px-2.5 py-1 text-2xs font-semibold transition ${
                            tematikEksen === kategori.id
                              ? 'border-amber-400 bg-amber-400 text-slate-950 shadow-sm'
                              : 'border-[var(--p-line)] text-[var(--p-ink-soft)] hover:border-[var(--p-ink-soft)]'
                          }`}
                        >Tümü</button>
                        {kategori.altKonular.map((alt) => {
                          const altAktif = tematikEksen === alt.id;
                          return (
                            <button
                              key={alt.id}
                              type="button"
                              aria-pressed={altAktif}
                              onClick={() => { setTematikEksen(alt.id); setAramaMetni(''); }}
                              className={`shrink-0 rounded-full border px-2.5 py-1 text-2xs font-semibold transition ${
                                altAktif
                                  ? 'border-[var(--p-secili-bg)] bg-[var(--p-secili-bg)] text-[var(--p-secili-ink)]'
                                  : 'border-[var(--p-line)] text-[var(--p-ink-soft)] hover:border-[var(--p-ink-soft)]'
                              }`}
                            >{alt.ad}</button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                )}

                <span className="w-px h-4 bg-[var(--p-line)] shrink-0" aria-hidden="true" />

                <button
                  type="button"
                  aria-pressed={sadeceKritik}
                  onClick={() => setSadeceKritik((onceki) => !onceki)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                    sadeceKritik
                      ? 'bg-amber-500 text-slate-950 border-amber-500'
                      : 'bg-[var(--p-surface)] text-[var(--p-ink-soft)] border-[var(--p-line)] hover:border-[var(--p-ink-soft)]'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                  Kritik (9+)
                </button>

                <button
                  type="button"
                  aria-pressed={sadeceTakiptekiOngoruler}
                  onClick={() => setSadeceTakiptekiOngoruler((onceki) => !onceki)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                    sadeceTakiptekiOngoruler
                      ? 'bg-amber-500 text-white border-amber-500'
                      : 'bg-[var(--p-surface)] text-[var(--p-ink-soft)] border-[var(--p-line)] hover:border-[var(--p-ink-soft)]'
                  }`}
                >
                  <Bookmark className={`w-3 h-3 ${sadeceTakiptekiOngoruler ? 'fill-white' : ''}`} />
                  Takipteki Öngörüler
                  {takipEdilenOngoruler.length > 0 && (
                    <span className="rounded bg-black/15 px-1 text-2xs font-bold">{takipEdilenOngoruler.length}</span>
                  )}
                </button>

                {aktifFiltreSayisi > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setKategori('Tümü');
                      setTematikEksen('Tümü');
                      setSadeceKritik(false);
                      setHizliGundem('tumu');
                    }}
                    className="shrink-0 px-2 text-xs font-semibold text-[var(--p-ink-soft)] hover:underline"
                  >
                    Temizle
                  </button>
                )}
              </div>

                  )}
                  {filtreKategorisi === 'kaynaklar' && (
              <div
                role="group"
                aria-label="Kaynak filtresi"
                key={filtreKategorisi}
                className="p-filter-category space-y-1.5 border-t border-[var(--p-line)] pt-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
                    Kaynaklar · kişisel akış
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-2xs text-[var(--p-ink-soft)]">{gizliKaynaklar.length} gizli</span>
                    {gizliKaynaklar.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setGizliKaynaklar([])}
                        className="text-2xs font-semibold text-[var(--p-ink)] hover:underline"
                      >
                        Tümünü göster
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {kaynakSecenekleri.length === 0 && (
                    <span className="text-2xs text-[var(--p-ink-soft)]">Henüz kaynak yok.</span>
                  )}
                  {kaynakSecenekleri.map(([ad, sayi]) => {
                    const gizli = gizliKaynaklar.includes(ad);
                    return (
                      <button
                        key={ad}
                        type="button"
                        aria-pressed={!gizli}
                        title={gizli ? 'Akışa geri ekle' : 'Akıştan çıkar'}
                        onClick={() => kaynakGorunurlukDegistir(ad)}
                        className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border transition ${
                          gizli
                            ? 'bg-[var(--p-surface-2)] text-[var(--p-ink-soft)] border-[var(--p-line)] line-through'
                            : 'bg-[var(--p-secili-bg)] text-[var(--p-secili-ink)] border-[var(--p-secili-bg)]'
                        }`}
                      >
                        <span aria-hidden="true" className="font-bold">{gizli ? '+' : '−'}</span>
                        <span>{ad}</span>
                        <span className="opacity-60">{sayi}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-2xs leading-relaxed text-[var(--p-ink-soft)]">
                  Kaynağa dokunarak akışınızdan çıkarın. Tekrar dokununca geri gelir. Tercih bu tarayıcıda saklanır.
                </p>
              </div>
                  )}


              {aramaMetni.trim() && (
                <div className="space-y-2 border-t border-[var(--p-line)] pt-2">
                  <span className="text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
                    Arama filtreleri
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={aramaKaynak}
                      onChange={(e) => setAramaKaynak(e.target.value)}
                      className="rounded-xl border border-[var(--p-line)] bg-[var(--p-surface)] px-2.5 py-1.5 text-xs"
                    >
                      <option value="">Tüm kaynaklar</option>
                      {kaynakSecenekleri.map(([ad]) => (
                        <option key={ad} value={ad}>{ad}</option>
                      ))}
                    </select>
                    <select
                      value={aramaTarih}
                      onChange={(e) => setAramaTarih(e.target.value)}
                      className="rounded-xl border border-[var(--p-line)] bg-[var(--p-surface)] px-2.5 py-1.5 text-xs"
                    >
                      <option value="tumu">Tüm tarihler</option>
                      <option value="7">Son 7 gün</option>
                      <option value="30">Son 30 gün</option>
                    </select>
                    {(aramaKaynak || aramaTarih !== 'tumu') && (
                      <button
                        type="button"
                        onClick={() => { setAramaKaynak(''); setAramaTarih('tumu'); }}
                        className="text-xs font-semibold text-[var(--p-ink-soft)] hover:underline"
                      >
                        Temizle
                      </button>
                    )}
                  </div>
                </div>
              )}
                </div>
                </div>
              </div>
            </div>
          )}

          {sekme === 'gunluk' && !aramaMetni && kullanici && (
            <div className="flex items-center justify-end gap-2 px-0.5 text-xs">
              {kullanici && (
                <button
                  type="button"
                  aria-pressed={sadeceTakipEdilenUzmanlar}
                  onClick={() => setSadeceTakipEdilenUzmanlar((prev) => !prev)}
                  className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border transition ${
                    sadeceTakipEdilenUzmanlar
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-[var(--p-surface)] text-[var(--p-ink-soft)] border-[var(--p-line)] hover:border-[var(--p-ink-soft)]'
                  }`}
                >
                  <Users className="w-3 h-3" />
                  <span>Uzman Akışı</span>
                </button>
              )}
            </div>
          )}

{sekme === 'dosyam' && arsivHaberler.length > 0 && (
            <div className="space-y-3">
              <div
                className={`border rounded-2xl p-4 space-y-3 bg-[var(--p-surface)] border-[var(--p-line)]`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className={`text-2xs font-bold uppercase tracking-widest ${karanlik ? 'text-amber-400' : 'text-amber-500'}`}>
                      ARAŞTIRMA ARŞİVİ • {dosyamIstatistik?.toplam} KAYIT ({dosyamIstatistik?.notluSayisi} NOTLU)
                    </span>
                    <h2 style={SERIF} className={`text-lg font-bold text-[var(--p-ink)]`}>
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
                      aria-label="Panoya kopyala"
                      className={`p-2 rounded-xl transition ${
                        karanlik ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                      }`}
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={dosyamiMarkdownIndir}
                      title="Kaynakçalı Rapor İndir (.md)"
                      aria-label="Kaynakçalı rapor indir"
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-xl transition ${
                        karanlik ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                      }`}
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Rapor</span>
                    </button>
                    <button
                      onClick={dosyamiYazdir}
                      title="Yazdır / PDF"
                      aria-label="Dosyayı yazdır"
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold rounded-xl transition ${
                        karanlik ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                      }`}
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Yazdır</span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <Folder className="w-3.5 h-3.5 text-slate-400 shrink-0 mr-0.5" />
                  {['Tümü', ...dosyamKlasorleri].map((k) => (
                    <button
                      key={k}
                      onClick={() => { setDosyamKlasorFiltre(k); setDosyaSentezRaporu(null); }}
                      className={`text-xs2 px-2.5 py-1 rounded-lg font-semibold whitespace-nowrap transition ${
                        dosyamKlasorFiltre === k
                          ? 'bg-amber-500 text-white'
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
                      { id: 'kritik', ad: 'Kritik (9+)' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setDosyamDurumFiltre(f.id)}
                        className={`text-2xs px-2.5 py-1 rounded-lg font-semibold transition ${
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
                      className={`text-2xs font-bold uppercase tracking-widest flex items-center gap-1.5 ${
                        karanlik ? 'text-amber-400' : 'text-amber-600'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>YAPAY ZEKA DOSYA SENTEZİ</span>
                    </span>
                    <button onClick={() => setDosyaSentezRaporu(null)} className="text-xs text-slate-400 hover:text-slate-600">✕</button>
                  </div>
                  <h3 style={SERIF} className={`text-lg font-bold text-[var(--p-ink)]`}>
                    {dosyaSentezRaporu.rapor_basligi}
                  </h3>
                  <p className={`text-xs leading-relaxed text-[var(--p-ink-soft)]`}>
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
                        <p className={`text-xs leading-relaxed text-[var(--p-ink-soft)]`}>{t.analiz}</p>
                      </div>
                    ))}
                  </div>
                  {dosyaSentezRaporu.sonuc_ve_ongoru && (
                    <div
                      className={`p-3.5 rounded-xl border ${
                        karanlik ? 'bg-amber-500/10 border-amber-500/30' : 'bg-amber-50 border-amber-200'
                      }`}
                    >
                      <span className={`text-2xs font-bold uppercase tracking-widest block mb-1 ${
                        karanlik ? 'text-amber-300' : 'text-slate-800'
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
              takipIstekIdler={takipIstekIdler}
              uzmanTakipDegistir={uzmanTakipDegistir}
              kisiSec={(id) => setProfilModalId(id)}
              kendiProfil={() => setProfilMerkeziAcik(true)}
            />
          ) : sekme === 'gunluk' || sekme === 'dosyam' ? (
            <div className="space-y-3.5">
              {sadeceTakiptekiOngoruler && (
                <section className="overflow-hidden rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)]">
                  <header className="border-b border-[var(--p-line)] p-4 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="text-2xs font-bold uppercase tracking-[.2em] text-amber-500">PERSPEKTİF365 · ÖNGÖRÜ MERKEZİ</span>
                        <h2 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">Gelecek için izlediğin tahminler</h2>
                        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[var(--p-ink-soft)]">
                          Burada yalnızca takip listene eklediğin öngörüler bulunur. Her tahminin olasılığını, hedef tarihini ve gerçekleşip gerçekleşmediğini somut göstergeler üzerinden izleyebilirsin.
                        </p>
                      </div>
                      <span className="rounded-full border border-amber-500/25 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-500">
                        {takipOngoruleriHaberler.length} öngörü takipte
                      </span>
                    </div>
                    <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <div className="rounded-xl bg-[var(--p-surface-2)] p-3">
                        <strong className="block text-2xl tabular-nums">{takipOngoruleriHaberler.filter((h) => ongoruDurumGorunumu(h.ongoruler, h.created_at, saat) === 'bekliyor').length}</strong>
                        <span className="text-2xs font-medium text-[var(--p-ink-soft)]">Aktif takip</span>
                      </div>
                      <div className="rounded-xl bg-[var(--p-surface-2)] p-3">
                        <strong className="block text-2xl tabular-nums text-emerald-500">{takipOngoruleriHaberler.filter((h) => h.ongoruler?.durum === 'tuttu').length}</strong>
                        <span className="text-2xs font-medium text-[var(--p-ink-soft)]">Gerçekleşti</span>
                      </div>
                      <div className="rounded-xl bg-[var(--p-surface-2)] p-3">
                        <strong className="block text-2xl tabular-nums text-amber-500">{takipOngoruleriHaberler.filter((h) => h.ongoruler?.durum === 'kismen').length}</strong>
                        <span className="text-2xs font-medium text-[var(--p-ink-soft)]">Kısmen gerçekleşti</span>
                      </div>
                      <div className="rounded-xl bg-[var(--p-surface-2)] p-3">
                        <strong className="block text-2xl tabular-nums">{takipOngoruleriHaberler.filter((h) => ['degisti', 'belirsiz'].includes(ongoruDurumGorunumu(h.ongoruler, h.created_at, saat))).length}</strong>
                        <span className="text-2xs font-medium text-[var(--p-ink-soft)]">Senaryo / belirsiz</span>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Öngörü durumuna göre filtrele">
                      {[
                        { id: 'tumu', ad: 'Tümü', sayi: takipOngoruleriHaberler.length },
                        { id: 'aktif', ad: 'Aktif', sayi: takipOngoruleriHaberler.filter((h) => ongoruDurumGorunumu(h.ongoruler, h.created_at, saat) === 'bekliyor').length },
                        { id: 'sonuclanan', ad: 'Sonuçlanan', sayi: takipOngoruleriHaberler.filter((h) => ['tuttu', 'kismen', 'degisti', 'belirsiz'].includes(ongoruDurumGorunumu(h.ongoruler, h.created_at, saat))).length },
                      ].map((filtre) => (
                        <button
                          key={filtre.id}
                          type="button"
                          aria-pressed={ongoruGorunumFiltresi === filtre.id}
                          onClick={() => setOngoruGorunumFiltresi(filtre.id)}
                          className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${ongoruGorunumFiltresi === filtre.id ? 'border-amber-500 bg-amber-500 text-slate-950' : 'border-[var(--p-line)] text-[var(--p-ink-soft)] hover:border-amber-500/60'}`}
                        >
                          {filtre.ad} <span className="ml-1 opacity-75">{filtre.sayi}</span>
                        </button>
                      ))}
                    </div>
                  </header>
                  <div className="space-y-3 p-3 sm:p-4">
                    {gosterilenTakipOngoruleri.length === 0 ? (
                      <div className="rounded-xl bg-[var(--p-surface-2)] px-4 py-8 text-center">
                        <TrendingUp className="mx-auto h-7 w-7 text-[var(--p-ink-soft)]" />
                        <p className="mt-2 text-sm font-semibold">{takipOngoruleriHaberler.length === 0 ? 'Henüz takip ettiğin bir öngörü yok.' : 'Bu filtrede gösterilecek öngörü bulunmuyor.'}</p>
                        <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[var(--p-ink-soft)]">
                          Haber analizini açıp “Öngörüyü takip et” seçeneğini kullanarak bir tahmini buraya ekleyebilirsin.
                        </p>
                      </div>
                    ) : gosterilenTakipOngoruleri.map((h) => {
                      const ongoru = h.ongoruler || {};
                      const durum = ongoruDurumGorunumu(ongoru, h.created_at, saat);
                      const olasilik = ongoru.olasilik != null && Number.isFinite(Number(ongoru.olasilik)) ? Math.max(0, Math.min(100, Number(ongoru.olasilik))) : null;
                      const hedefTarihMetni = ongoruTarihGorunumu(ongoru, h.created_at);
                      const durumMetni = durum === 'tuttu' ? 'Gerçekleşti' : durum === 'kismen' ? 'Kısmen gerçekleşti' : durum === 'degisti' ? 'Senaryo değişti' : durum === 'belirsiz' ? 'Belirsiz kaldı' : 'Aktif takip';
                      const durumStili = durum === 'tuttu' ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-500' : durum === 'bekliyor' ? 'border-amber-500/25 bg-amber-500/10 text-amber-500' : 'border-[var(--p-line)] bg-[var(--p-surface-2)] text-[var(--p-ink-soft)]';
                      return (
                        <article key={h.id} className="rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-4 transition hover:border-amber-500/40 sm:p-5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-2xs font-bold ${durumStili}`}>{durumMetni}</span>
                            <span className="text-2xs font-medium text-[var(--p-ink-soft)]">
                              {'Hedef tarih · ' + hedefTarihMetni}
                            </span>
                          </div>
                          <h3 className="mt-3 text-sm font-bold leading-relaxed sm:text-base">{ongoru.tahmin || 'Bu haber için yapılandırılmış bir öngörü bulunmuyor.'}</h3>
                          <p className="mt-2 text-xs leading-relaxed text-[var(--p-ink-soft)]">Dayanak haber: <span className="font-semibold text-[var(--p-ink)]">{h.baslik}</span></p>
                          {ongoru.basari_kosulu ? (
                            <div className="mt-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
                              <span className="text-2xs font-bold uppercase tracking-wider text-amber-500">Başarı koşulu</span>
                              <p className="mt-1 text-xs leading-relaxed">{ongoru.basari_kosulu}</p>
                            </div>
                          ) : (
                            <p className="mt-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs leading-relaxed text-[var(--p-ink-soft)]">
                              Bu eski öngörüde açık bir başarı koşulu bulunmuyor; yanlış sonuç üretmemek için otomatik başarı değerlendirmesine alınmaz.
                            </p>
                          )}
                          {ongoru.baslangic_durumu && <p className="mt-2 text-xs leading-relaxed text-[var(--p-ink-soft)]"><strong>Başlangıç durumu:</strong> {ongoru.baslangic_durumu}</p>}
                          {olasilik !== null && (
                            <div className="mt-4">
                              <div className="mb-1.5 flex items-center justify-between gap-2">
                                <span className="text-2xs font-semibold text-[var(--p-ink-soft)]">Başlangıç olasılığı</span>
                                <strong className="text-sm tabular-nums">%{olasilik}</strong>
                              </div>
                              <div className="h-2 overflow-hidden rounded-full bg-[var(--p-line)]">
                                <div className="h-full rounded-full bg-amber-500 transition-all" style={{ width: String(olasilik) + '%' }} />
                              </div>
                            </div>
                          )}
                          <div className="mt-4 grid gap-3 sm:grid-cols-2">
                            {ongoru.olculebilir_gosterge && (
                              <div className="rounded-xl bg-[var(--p-surface-2)] p-3">
                                <span className="text-2xs font-bold uppercase tracking-wider text-[var(--p-ink-soft)]">Nasıl doğrulanacak?</span>
                                <p className="mt-1 text-xs leading-relaxed">{ongoru.olculebilir_gosterge}</p>
                              </div>
                            )}
                            {ongoru.tetikleyici && (
                              <div className="rounded-xl bg-[var(--p-surface-2)] p-3">
                                <span className="text-2xs font-bold uppercase tracking-wider text-[var(--p-ink-soft)]">Hangi gelişme değiştirebilir?</span>
                                <p className="mt-1 text-xs leading-relaxed">{ongoru.tetikleyici}</p>
                              </div>
                            )}
                          </div>
                          {ongoru.kanit && (
                            <div className="mt-3 border-l-2 border-amber-500/70 pl-3">
                              <span className="text-2xs font-bold uppercase tracking-wider text-[var(--p-ink-soft)]">Son değerlendirme / kanıt</span>
                              <p className="mt-1 text-xs leading-relaxed text-[var(--p-ink-soft)]">{ongoru.kanit}</p>
                              {ongoru.kanit_url && <a href={ongoru.kanit_url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="mt-1 inline-flex text-2xs font-semibold text-amber-500 hover:underline">Kanıt haberini aç ↗</a>}
                            </div>
                          )}
                          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--p-line)] pt-3">
                            <button type="button" onClick={() => haberiAc(h, 'etki')} className="rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300">Analizi ve sonucu aç</button>
                            <button type="button" onClick={() => ongoruTakipDegistir(h.id)} className="rounded-lg border border-[var(--p-line)] px-3.5 py-2 text-xs font-semibold text-[var(--p-ink-soft)] transition hover:border-rose-400/60 hover:text-rose-500">Takipten çıkar</button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              )}
              {sekme === 'dosyam' && sonOkunanlar.length > 0 && (
                <div className={`rounded-2xl border p-4 ${karanlik ? 'bg-[#141820] border-slate-800' : 'bg-white border-slate-200/60'}`}>
                  <p className={`text-2xs font-bold uppercase tracking-widest mb-2 ${karanlik ? 'text-amber-300' : 'text-amber-500'}`}>
                    Son okunanlar (çevrimdışı)
                  </p>
                  <div className="space-y-1.5">
                    {sonOkunanlar.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => {
                          const h = haberler.find((x) => x.id === o.id) || o;
                          haberiAc(h, 'analiz');
                        }}
                        className={`block w-full text-left text-xs truncate ${karanlik ? 'text-slate-300 hover:text-amber-200' : 'text-slate-700 hover:text-slate-900'}`}
                      >
                        {o.baslik}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {sekme === 'gunluk' && !aramaMetni.trim() && (
                <div className="p-headline-toolbar flex flex-wrap items-center gap-1.5 py-1">
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                    <span className="w-full px-1 pb-0.5 text-[10px] font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">Gündem başlıkları</span>
                  {[
                    ['tumu', 'Tümü'],
                    ['uluslararasi', 'Uluslararası Gelişmeler'],
                    ['ulusal', 'Ulusal Gelişmeler'],
                    ['ekonomi', 'Ekonomi'],
                    ['guvenlik', 'Güvenlik'],
                    ['diplomasi', 'Diplomasi'],
                    ['teknoloji', 'Teknoloji & Bilim'],
                  ].map(([id, ad]) => {
                    const aktif = hizliGundem === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={aktif}
                        onClick={() => setHizliGundem(id)}
                        className={`rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-all ${aktif
                          ? 'border-amber-400 bg-amber-400 text-slate-950 shadow-sm shadow-amber-500/20'
                          : 'border-[var(--p-line)] bg-[var(--p-surface-2)] text-[var(--p-ink-soft)] hover:border-amber-400/70 hover:text-[var(--p-ink)]'}`}
                      >
                        {ad}
                      </button>
                    );
                  })}
                  </div>
                  <button type="button" onClick={() => setFiltrePanelAcik((onceki) => !onceki)} aria-expanded={filtrePanelAcik} aria-label={filtrePanelAcik ? 'Filtreleri kapat' : 'Filtreleri aç'} title={filtrePanelAcik ? 'Filtreleri kapat' : 'Filtreleri aç'} className={`p-filter-icon-trigger relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${filtrePanelAcik || aktifFiltreSayisi > 0 ? 'border-amber-400/70 bg-amber-400/12 text-[var(--p-ink)]' : 'border-[var(--p-line)] bg-[var(--p-surface)] text-[var(--p-ink-soft)] hover:border-[var(--p-ink-soft)]'}`}>
                    <Filter className="h-4 w-4" />
                    {aktifFiltreSayisi > 0 && <span className="absolute -right-1 -top-1 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-amber-400 px-1 text-[9px] font-black text-slate-950">{aktifFiltreSayisi}</span>}
                  </button>
                </div>
              )}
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
                  <div className={sekme === 'gunluk' && !aramaMetni.trim() ? 'p-daily-grid grid grid-cols-1 md:grid-cols-2 gap-3 items-start' : 'space-y-3.5'}>
                  {gunlukGorunum.map((oge) => {
                    if (oge.tip === 'gun') {
                      return (
                        <div key={oge.anahtar} className="col-span-full flex items-center gap-3 pt-2 pb-0.5">
                          <span
                            style={SERIF}
                            className={`text-base2 sm:text-base font-bold tracking-tight ${karanlik ? 'text-amber-300' : 'text-slate-900'}`}
                          >
                            {gunBasligi(oge.gun)}
                          </span>
                          <div className={`h-px flex-1 ${karanlik ? 'bg-slate-800' : 'bg-slate-200'}`} />
                        </div>
                      );
                    }
                    const h = oge.haber;
                    const oncuHaber = sekme === "gunluk" && !aramaMetni && h.id === ilkHaberId;
                    const okundu = sekme === 'gunluk' && okunanlar.includes(h.id);
                    const kritik = (h.onem_puani || 0)  >= 9;
                    const onemli = !kritik && (h.onem_puani || 0) > 7;
                    const secili = detay?.id === h.id;
                    const kayitliMi = kayitlarMap[h.id]?.kayitli;
                    const kayitKlasoru = kayitlarMap[h.id]?.klasor || 'Genel';
                    const notVarMi = Boolean(kayitlarMap[h.id]?.kisisel_not?.trim());
                    const onerilenMi = sekme === 'gunluk' && !aramaMetni && ilginiziCekebilirMi(h);
                    const ongoruDurum = ongoruDurumGorunumu(h.ongoruler, h.created_at, saat);
                    const begenildi = kullaniciBegenileri.has(h.id);
                    const bSayi = begeniSayilari[h.id] || 0;
                    const ySayi = yorumSayilari[h.id] || 0;
                    const hKonu = konuEtiketi(h);
                    const hAltKonu = altKonuBul(h);
                    const stil = KATEGORI_STIL[hKonu] || { dot: 'bg-slate-600', badge: 'bg-slate-100 text-slate-800' };
                    const kaynak = kaynakAdiBul(h.kaynak_url);
                    // Alt başlık varsa kart onu gösterir ve filtreyi ona daraltır.
                    const tema = hAltKonu ? { id: hAltKonu.id, ad: hAltKonu.ad } : haberTemasiBul(h);
                    const baglantiliHaberler = h.olay_id
                      ? liste.filter((aday) => aday.id !== h.id && aday.olay_id && String(aday.olay_id) === String(h.olay_id) && new Date(aday.created_at) < new Date(h.created_at))
                          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 3)
                      : [];

                    return (
                      <HaberKarti
                        key={h.id} h={h} karanlik={karanlik} kritik={kritik} onemli={onemli}
                        oncuHaber={oncuHaber} okundu={okundu} secili={secili} kayitliMi={kayitliMi}
                        kayitKlasoru={kayitKlasoru} notVarMi={notVarMi}
                        kisiselNot={notVarMi ? kayitlarMap[h.id].kisisel_not : ''}
                        onerilenMi={onerilenMi} ongoruDurum={ongoruDurum} begenildi={begenildi}
                        bSayi={bSayi} ySayi={ySayi} hKonu={hKonu} tema={tema} stil={stil}
                        kaynak={kaynak} uzmanSerhiVar={uzmanSerhliHaberIdler.has(h.id)}
                        takipte={takipEdilenOngoruler.includes(h.id)} dosyamSekmesi={sekme === 'dosyam'}
                        baglantiliHaberler={baglantiliHaberler}
                        {...kartIslemleri}
                      />
                    );
                  })}
                  </div>

                  {sekme === 'gunluk' && !aramaMetni && kritikHaberlerTamamlandi && (
                    <div className={`mb-3 rounded-xl border px-4 py-3 text-xs font-semibold ${karanlik ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-emerald-300 bg-emerald-50 text-emerald-800'}`}>
                      Bugünün kritik gündemini tamamladınız.
                    </div>
                  )}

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
                className={`border rounded-2xl p-5 sm:p-6 space-y-4 bg-[var(--p-surface)] border-[var(--p-line)]`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span
                      className={`inline-flex items-center gap-1.5 text-2xs font-bold uppercase tracking-widest ${
                        karanlik ? 'text-amber-400' : 'text-amber-500'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>AKTÖR İSTİHBARAT KARTI & İLİŞKİ AĞI</span>
                    </span>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <h2 style={SERIF} className={`text-xl sm:text-2xl font-bold text-[var(--p-ink)]`}>
                        {tunelKonu}
                      </h2>
                      {tunelIkinciAktor && (
                        <>
                          <ArrowLeftRight className="w-4 h-4 text-amber-400" />
                          <h2 style={SERIF} className={`text-xl sm:text-2xl font-bold ${karanlik ? 'text-amber-300' : 'text-amber-600'}`}>
                            {tunelIkinciAktor}
                          </h2>
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => aktorTakipDegistir(tunelKonu)}
                      disabled={aktorTakipIsleniyor}
                      className={`mt-2 inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs2 font-bold transition disabled:opacity-50 ${
                        takipEdilenAktorler.some((a) => String(a).toLocaleLowerCase('tr-TR') === tunelKonu.toLocaleLowerCase('tr-TR'))
                          ? karanlik ? 'border-amber-400/40 bg-amber-400/15 text-amber-300' : 'border-amber-300 bg-amber-50 text-amber-600'
                          : karanlik ? 'border-slate-700 bg-slate-800 text-slate-200 hover:border-amber-400/50' : 'border-slate-200 bg-white text-slate-700 hover:border-amber-400'
                      }`}
                    >
                      <Bookmark className={`h-3.5 w-3.5 ${
                        takipEdilenAktorler.some((a) => String(a).toLocaleLowerCase('tr-TR') === tunelKonu.toLocaleLowerCase('tr-TR')) ? 'fill-current' : ''
                      }`} />
                      {takipEdilenAktorler.some((a) => String(a).toLocaleLowerCase('tr-TR') === tunelKonu.toLocaleLowerCase('tr-TR')) ? 'Takipten Çıkar' : 'Takip Et'}
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {tunelIkinciAktor ? (
                      <button
                        type="button"
                        onClick={() => krizZamanTuneliAc(tunelKonu, null, '')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs2 font-bold border transition ${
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
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs2 font-bold border transition ${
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

                <div className="space-y-2">
                  <div
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${
                      karanlik ? 'bg-[#0F1218] border-slate-800' : 'bg-[#F8F7F4] border-slate-200'
                    }`}
                  >
                    <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <input
                      type="search"
                      value={aktorArama}
                      onChange={(e) => setAktorArama(e.target.value)}
                      placeholder="Aktör ara: ülke, kurum, lider..."
                      aria-label="Aktör ara"
                      className="w-full bg-transparent text-xs text-[var(--p-ink)] placeholder:text-slate-400 focus:outline-none"
                    />
                    {aktorArama && (
                      <button
                        type="button"
                        onClick={() => setAktorArama('')}
                        aria-label="Aramayı temizle"
                        className="text-slate-400 hover:text-slate-600"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  {aktorArama.trim() && (
                    <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
                      {aktorAramaSonuclari.map((aktor) => (
                        <button
                          key={aktor}
                          type="button"
                          onClick={() => {
                            setAktorArama('');
                            krizZamanTuneliAc(aktor, null, '');
                          }}
                          className={`text-xs2 font-semibold px-2.5 py-1 rounded-lg transition ${
                            karanlik
                              ? 'bg-slate-800 text-amber-300 hover:bg-slate-700'
                              : 'bg-white border border-slate-200 text-slate-800 hover:bg-amber-50'
                          }`}
                        >
                          + {aktor}
                        </button>
                      ))}
                      {aktorAramaSonuclari.length === 0 && (
                        <span className="text-xs text-slate-400">Eşleşen aktör yok.</span>
                      )}
                    </div>
                  )}
                </div>

                {kiyasSeciciAcik && !tunelIkinciAktor && (
                  <div
                    className={`p-3 rounded-xl border space-y-2 ${
                      karanlik ? 'bg-[#0F1218] border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <span className="text-2xs font-bold uppercase tracking-wider text-slate-400 block">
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
                            className={`text-xs2 font-semibold px-2.5 py-1 rounded-lg transition ${
                              karanlik ? 'bg-slate-800 text-amber-300 hover:bg-slate-700' : 'bg-white border border-slate-200 text-slate-800 hover:bg-amber-50'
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
                      <span className="text-2xs font-bold uppercase tracking-wider text-slate-400 block">ARŞİV KAYDI</span>
                      <span style={SERIF} className={`text-lg font-bold text-[var(--p-ink)]`}>
                        {aktorProfilAnalizi.vakaSayisi} Vaka
                      </span>
                    </div>
                    <div className={`p-3 rounded-xl border ${karanlik ? 'bg-[#0F1218] border-slate-800' : 'bg-[#F8F7F4] border-slate-200/80'}`}>
                      <span className="text-2xs font-bold uppercase tracking-wider text-slate-400 block">KRİTİK SKOR</span>
                      <span style={SERIF} className={`text-lg font-bold ${karanlik ? 'text-amber-300' : 'text-amber-600'}`}>
                        {aktorProfilAnalizi.ortPuan} / 10
                      </span>
                    </div>
                    <div className={`p-3 rounded-xl border ${karanlik ? 'bg-[#0F1218] border-slate-800' : 'bg-[#F8F7F4] border-slate-200/80'}`}>
                      <span className="text-2xs font-bold uppercase tracking-wider text-slate-400 block">BASKIN EKSEN</span>
                      <span className={`text-xs font-bold block mt-1 truncate ${karanlik ? 'text-slate-200' : 'text-slate-800'}`}>
                        {aktorProfilAnalizi.baskinTema}
                      </span>
                    </div>
                  </div>
                )}

                {aktorProfilAnalizi?.baglantiliAktorler?.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-2xs font-bold uppercase tracking-widest text-slate-400 block">
                      EN SIK TEMAS HALİNDE OLDUĞU AKTÖRLER
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {aktorProfilAnalizi.baglantiliAktorler.map((b) => (
                        <button
                          key={b.isim}
                          type="button"
                          onClick={() => krizZamanTuneliAc(tunelKonu, null, b.isim)}
                          title={`${tunelKonu} ve ${b.isim} ortak gündemini incele`}
                          className={`inline-flex items-center gap-1.5 text-xs2 font-semibold px-2.5 py-1 rounded-lg border transition ${
                            tunelIkinciAktor.toLocaleLowerCase('tr-TR') === b.isim.toLocaleLowerCase('tr-TR')
                              ? karanlik ? 'bg-amber-400 text-slate-950 border-amber-400' : 'bg-amber-500 text-white border-amber-500'
                              : karanlik ? 'bg-[#181C25] text-slate-200 border-slate-700 hover:border-amber-400/50' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-amber-50'
                          }`}
                        >
                          <span>{b.isim}</span>
                          <span className="text-2xs opacity-60">({b.sayi})</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {gununNabzi?.topAktorler?.length > 0 && (
                  <div className={`pt-3 border-t flex flex-wrap items-center gap-1.5 ${karanlik ? 'border-slate-800' : 'border-slate-100'}`}>
                    <span className="text-2xs font-bold uppercase tracking-wider text-slate-400 mr-1">GÜNDEM:</span>
                    {gununNabzi.topAktorler.map((a) => (
                      <button
                        key={a}
                        onClick={() => krizZamanTuneliAc(a, null, '')}
                        className={`text-xs2 font-semibold px-2.5 py-1 rounded-lg transition ${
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
                className={`border rounded-2xl p-6 space-y-5 bg-[var(--p-surface)] border-[var(--p-line)]`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-2xs font-bold uppercase tracking-widest ${karanlik ? 'text-amber-400' : 'text-amber-500'}`}>
                    {tunelIkinciAktor
                      ? `KARŞILAŞTIRMALI ZAMAN TÜNELİ (${aktorProfilAnalizi?.ortakHaberler?.length || 0} ORTAK GÜNDEM)`
                      : 'KRONOLOJİK OLAY ÖRGÜSÜ'}
                  </span>
                  <span className="text-xs2 text-slate-400">{tunelHaberler.length} kayıt</span>
                </div>

                {tunelYukleniyor ? (
                  <div className="py-10 text-center text-xs text-slate-400">Kronolojik akış oluşturuluyor...</div>
                ) : tunelHaberler.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400">Bu başlık için kronolojik kayıt bulunamadı.</div>
                ) : (
                  <div className={`relative border-l-2 ml-3 pl-6 space-y-6 border-[var(--p-line)]`}>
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
                                : 'bg-amber-600'
                            }`}
                          />
                          <div className="flex items-center flex-wrap gap-2 text-xs2 text-slate-400 mb-1">
                            <span className={`font-bold ${karanlik ? 'text-slate-200' : 'text-slate-700'}`}>
                              {new Date(zh.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
                            </span>
                            <span>•</span>
                            <span>{konuEtiketi(zh)}</span>
                            {tunelIkinciAktor && (
                              <span
                                className={`text-2xs font-bold px-2 py-0.2 rounded ${
                                  ortakMi
                                    ? karanlik ? 'bg-emerald-500/20 text-emerald-300' : 'bg-emerald-100 text-emerald-900'
                                    : birinciVar
                                    ? karanlik ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-100 text-slate-800'
                                    : karanlik ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-100 text-slate-800'
                                }`}
                              >
                                {ortakMi ? `Ortak Gündem (${tunelKonu} & ${tunelIkinciAktor})` : birinciVar ? tunelKonu : tunelIkinciAktor}
                              </span>
                            )}
                            {idx === tunelHaberler.length - 1 && (
                              <span
                                className={`text-2xs font-bold px-2 py-0.2 rounded ${
                                  karanlik ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-100 text-slate-800'
                                }`}
                              >
                                Son Durum
                              </span>
                            )}
                          </div>
                          <h3
                            style={SERIF}
                            className={`text-base font-bold mb-1 transition ${
                              karanlik ? 'text-white group-hover:text-amber-300' : 'text-slate-950 group-hover:text-amber-600'
                            }`}
                          >
                            {zh.baslik}
                          </h3>
                          <p className={`text-xs leading-relaxed text-[var(--p-ink-soft)]`}>{zh.net_bilgi}</p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {tunelIliskiliHaberler.length > 0 && (
                  <div className="pt-3 border-t border-[var(--p-line)]">
                    <span className="text-2xs font-bold uppercase tracking-widest text-slate-400">
                      İLİŞKİLİ GELİŞMELER (AYNI OLAY KİMLİĞİ DIŞINDA)
                    </span>
                    <ul className="mt-2 space-y-2">
                      {tunelIliskiliHaberler.map((zh) => (
                        <li key={zh.id}>
                          <button
                            type="button"
                            onClick={() => haberiAc(zh, 'analiz')}
                            className="w-full text-left text-xs leading-relaxed text-[var(--p-ink-soft)] transition hover:text-[var(--p-ink)]"
                          >
                            <span className="font-semibold text-[var(--p-ink)]">{zh.baslik}</span>
                            <span className="ml-1 text-2xs text-slate-400">
                              {new Date(zh.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          ) : haftalik ? (
            <div className="space-y-4">
              {haftaliklar.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-2xs font-bold uppercase tracking-wider text-slate-400">
                    GEÇMİŞ DOSYALAR
                  </span>
                  {haftaliklar.map((dosya) => {
                    const secili = dosya.id === haftalik.id;
                    return (
                      <button
                        key={dosya.id}
                        type="button"
                        onClick={() => setHaftalik(dosya)}
                        className={`rounded-full border px-2.5 py-1 text-2xs font-bold transition ${
                          secili
                            ? 'border-slate-900 bg-slate-900 text-white'
                            : 'border-[var(--p-line)] bg-[var(--p-surface)] text-[var(--p-ink-soft)] hover:border-slate-400'
                        }`}
                      >
                        {haftalikGunEtiketleri.get(dosya.id) ||
                          new Date(dosya.created_at || Date.now()).toLocaleDateString('tr-TR', {
                            day: 'numeric',
                            month: 'short',
                          })}
                      </button>
                    );
                  })}
                  {haftalik.id && !haftalik.kisisel && (
                    <Link
                      href={`/pazar/${haftalik.id}`}
                      className="ml-auto text-2xs font-bold text-[var(--p-ink-soft)] underline underline-offset-4 hover:text-[var(--p-ink)]"
                    >
                      Dosyayı paylaş
                    </Link>
                  )}
                </div>
              )}
              <div
                className={`overflow-hidden rounded-2xl border bg-[var(--p-surface)] border-[var(--p-line)]`}
              >
                <div className={`border-b px-5 py-4 sm:px-7 ${karanlik ? 'border-slate-800 bg-[#141820]' : 'border-slate-200 bg-[#F8F7F4]'}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-2xs font-bold uppercase tracking-widest text-slate-400">
                      PAZAR DOSYASI • HAFTALIK SENTEZ
                    </span>
                    <span className="text-2xs font-semibold text-[var(--p-ink-soft)]">
                      {new Date(haftalik.created_at || Date.now()).toLocaleDateString('tr-TR', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <h2 style={SERIF} className="mt-1.5 text-xl font-bold leading-snug text-[var(--p-ink)] sm:text-2xl">
                    {haftalik.hafta_basligi}
                  </h2>
                  {(() => {
                    const idx = haftaliklar.findIndex((d) => d.id === haftalik.id);
                    const onceki = idx >= 0 ? haftaliklar[idx + 1] : null;
                    const simdikiTemalar = Array.isArray(haftalik.temalar) ? haftalik.temalar : [];
                    const oncekiTemalar = Array.isArray(onceki?.temalar) ? onceki.temalar : [];
                    const yeni = simdikiTemalar.filter((t) => !oncekiTemalar.includes(t));
                    if (!onceki || yeni.length === 0) return null;
                    return (
                      <p className="mt-1 text-2xs font-semibold text-amber-500">
                        Gündem hafızası: geçen haftaya göre yeni tema{yeni.length > 1 ? 'lar' : ''} — {yeni.join(', ')}
                      </p>
                    );
                  })()}
                </div>

                {haftalik.nabiz && (
                  <div className="grid grid-cols-2 gap-px border-b border-[var(--p-line)] bg-[var(--p-line)] sm:grid-cols-4">
                    {[
                      { ad: 'GELİŞME', deger: haftalik.nabiz.toplam ?? '—' },
                      { ad: 'KRİTİK EŞİK', deger: haftalik.nabiz.kritik ?? '—' },
                      {
                        ad: 'ÖNCEKİ HAFTAYA GÖRE',
                        deger:
                          typeof haftalik.nabiz.degisim === 'number'
                            ? `${haftalik.nabiz.degisim > 0 ? '+' : ''}${haftalik.nabiz.degisim}%`
                            : '—',
                      },
                      { ad: 'ÖNE ÇIKAN AKTÖR', deger: (() => { const a = haftalik.nabiz.one_cikan_aktorler?.[0]; return typeof a === 'string' ? a : a?.isim || a?.ad || '—'; })() },
                    ].map((kutu) => (
                      <div key={kutu.ad} className="bg-[var(--p-surface)] px-4 py-3">
                        <span className="block text-2xs font-bold uppercase tracking-wider text-slate-400">
                          {kutu.ad}
                        </span>
                        <span style={SERIF} className="mt-0.5 block truncate text-lg font-bold text-[var(--p-ink)]">
                          {kutu.deger}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-4 px-5 py-5 sm:px-7">
                  <p className={`text-sm leading-relaxed text-[var(--p-ink-soft)]`}>{haftalik.ozet}</p>

                  {haftalik.nabiz?.kategori_dagilimi?.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="block text-2xs font-bold uppercase tracking-wider text-slate-400">
                        HAFTANIN KONU DAĞILIMI
                      </span>
                      {haftalik.nabiz.kategori_dagilimi.map((k) => {
                        const toplam = haftalik.nabiz.toplam || 1;
                        const oran = Math.max(4, Math.round((k.sayi / toplam) * 100));
                        return (
                          <div key={k.ad} className="flex items-center gap-2 text-xs2">
                            <span className="w-24 shrink-0 truncate text-[var(--p-ink-soft)]">{k.ad}</span>
                            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--p-line)]">
                              <span
                                className={`block h-full rounded-full ${karanlik ? 'bg-amber-400' : 'bg-slate-900'}`}
                                style={{ width: `${oran}%` }}
                              />
                            </span>
                            <span className="w-6 shrink-0 text-right font-bold text-[var(--p-ink)]">{k.sayi}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {haftalik.temalar?.length > 0 && (
                <div className="space-y-2.5">
                  <span className="block px-0.5 text-2xs font-bold uppercase tracking-widest text-slate-400">
                    HAFTANIN ÜÇ ANA EKSENİ
                  </span>
                  {haftalik.temalar.map((t, i) => {
                    const risk = String(t.risk || '').toLocaleLowerCase('tr-TR');
                    const riskStil =
                      risk.startsWith('yüksek') || risk.startsWith('yuksek')
                        ? karanlik ? 'bg-rose-500/15 text-rose-300' : 'bg-rose-50 text-rose-800'
                        : risk.startsWith('orta')
                        ? karanlik ? 'bg-amber-500/15 text-amber-300' : 'bg-amber-50 text-slate-800'
                        : karanlik ? 'bg-emerald-500/15 text-emerald-300' : 'bg-emerald-50 text-emerald-900';
                    return (
                      <div
                        key={i}
                        className={`rounded-2xl border bg-[var(--p-surface)] p-4 sm:p-5 border-[var(--p-line)]`}
                      >
                        <div className="mb-1.5 flex items-start justify-between gap-2">
                          <h3 style={SERIF} className="text-base font-bold text-[var(--p-ink)]">
                            {t.baslik}
                          </h3>
                          {t.risk && (
                            <span className={`shrink-0 rounded-md px-2 py-0.5 text-2xs font-bold ${riskStil}`}>
                              {t.risk} risk
                            </span>
                          )}
                        </div>
                        <p className="text-sm2 leading-relaxed text-[var(--p-ink-soft)]">{t.detay}</p>
                      </div>
                    );
                  })}
                </div>
              )}

              {haftalik.aktorler?.length > 0 && (
                <div className={`rounded-2xl border p-4 sm:p-5 bg-[var(--p-surface)] border-[var(--p-line)]`}>
                  <span className="mb-2 block text-2xs font-bold uppercase tracking-widest text-slate-400">
                    AKTÖR HAMLELERİ
                  </span>
                  <div className="divide-y divide-[var(--p-line)]">
                    {haftalik.aktorler.map((a, i) => (
                      <div key={i} className="flex items-start gap-3 py-2 first:pt-0 last:pb-0">
                        <button
                          type="button"
                          onClick={() => krizZamanTuneliAc(a.isim, null, '')}
                          className="w-32 shrink-0 truncate text-left text-xs font-bold text-[var(--p-ink)] hover:underline"
                        >
                          {a.isim}
                        </button>
                        <p className="min-w-0 flex-1 text-xs leading-relaxed text-[var(--p-ink-soft)]">{a.hamle}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {haftalik.senaryolar?.length > 0 && (
                <div className={`rounded-2xl border p-4 sm:p-5 space-y-3 bg-[var(--p-surface)] border-[var(--p-line)]`}>
                  <span className="block text-2xs font-bold uppercase tracking-widest text-slate-400">
                    GELECEK 30 GÜN — SENARYOLAR
                  </span>
                  {haftalik.senaryolar.map((s, i) => {
                    const olasilik = Math.max(0, Math.min(100, Number(s.olasilik) || 0));
                    return (
                      <div key={i} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--p-ink)]">
                          <span className="min-w-0 truncate">{s.baslik}</span>
                          <span className="shrink-0 text-2xs text-[var(--p-ink-soft)]">%{olasilik}</span>
                        </div>
                        <span className="block h-1.5 overflow-hidden rounded-full bg-[var(--p-line)]">
                          <span
                            className={`block h-full rounded-full ${karanlik ? 'bg-amber-400' : 'bg-amber-500'}`}
                            style={{ width: `${olasilik}%` }}
                          />
                        </span>
                        <p className="text-xs leading-relaxed text-[var(--p-ink-soft)]">{s.sonuc}</p>
                      </div>
                    );
                  })}
                </div>
              )}

              {haftalik.takvim?.length > 0 && (
                <div className={`rounded-2xl border p-4 sm:p-5 space-y-2 bg-[var(--p-surface)] border-[var(--p-line)]`}>
                  <span className="block text-2xs font-bold uppercase tracking-widest text-slate-400">
                    GELECEK HAFTA TAKVİMİ
                  </span>
                  {haftalik.takvim.map((t, i) => (
                    <div key={i} className="flex items-start gap-2.5 text-xs">
                      <span className={`shrink-0 rounded-md px-2 py-0.5 text-2xs font-bold ${karanlik ? 'bg-slate-800 text-amber-300' : 'bg-slate-100 text-slate-800'}`}>
                        {t.gun}
                      </span>
                      <span className="min-w-0 leading-relaxed text-[var(--p-ink-soft)]">{t.olay}</span>
                    </div>
                  ))}
                </div>
              )}

              {haftalik.gelecek_hafta && (
                <div className={`rounded-2xl border p-4 sm:p-5 bg-[var(--p-surface)] border-[var(--p-line)]`}>
                  <h4 className={`mb-1 text-xs font-bold uppercase tracking-wider ${karanlik ? 'text-amber-300' : 'text-slate-900'}`}>
                    Gelecek Hafta Gündemi
                  </h4>
                  <p className="text-sm2 leading-relaxed text-[var(--p-ink-soft)]">{haftalik.gelecek_hafta}</p>
                </div>
              )}
            </div>
          ) : (
            <div
              className={`rounded-2xl p-8 text-center text-xs border ${
                karanlik ? 'bg-[#141820] border-slate-800 text-slate-400' : 'bg-white border-slate-200/60 text-slate-500'
              }`}
            >
              {kullanici ? 'Haftalık analiz henüz yayınlanmadı.' : 'Kişisel haftalık analizinizi görmek için giriş yapın.'}
              {!kullanici && (
                <button type="button" onClick={() => { setAuthMod('giris'); setAuthModal(true); }} className="mt-3 inline-flex rounded-full bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300">
                  Giriş yap
                </button>
              )}
            </div>
          )}
        </main>

        <aside className="lg:col-span-3 lg:sticky lg:top-20 space-y-5">
          {gununNabzi && gununNabzi.topAktorler.length > 0 && (
            <div
              className={`border rounded-2xl p-5 space-y-3.5 bg-[var(--p-surface)] border-[var(--p-line)]`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-2xs font-bold uppercase tracking-widest text-slate-400">
                  <Activity className="w-3.5 h-3.5 text-amber-500" />
                  <span>GÜNDEM NABZI</span>
                </span>
                {gununNabzi.kritikSayisi > 0 && (
                  <span
                    className={`text-2xs font-bold px-2 py-0.5 rounded-md ${
                      karanlik ? 'text-amber-300 bg-amber-500/15' : 'text-amber-600 bg-amber-50'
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

          <div className="overflow-hidden rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)]">
            <div className="border-b border-[var(--p-line)] px-4 py-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-2xs font-bold uppercase tracking-[.16em] text-amber-500">ÖNGÖRÜ MERKEZİ</span>
                  <h2 className="mt-1 text-base font-bold">Tahmin karnesi</h2>
                </div>
                <span className="rounded-full bg-amber-400/12 px-2.5 py-1 text-2xs font-bold text-amber-500">{takipOngoruleriHaberler.length} takip</span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-[var(--p-surface-2)] p-2"><strong className="block text-lg tabular-nums">{tahminKarnesi.tuttu}</strong><span className="text-2xs text-[var(--p-ink-soft)]">Tuttu</span></div>
                <div className="rounded-xl bg-[var(--p-surface-2)] p-2"><strong className="block text-lg tabular-nums">{tahminKarnesi.degisti + tahminKarnesi.kismen + tahminKarnesi.belirsiz}</strong><span className="text-2xs text-[var(--p-ink-soft)]">Sonuçlandı</span></div>
                <div className="rounded-xl bg-[var(--p-surface-2)] p-2"><strong className="block text-lg tabular-nums">{tahminKarnesi.bekliyor}</strong><span className="text-2xs text-[var(--p-ink-soft)]">Bekliyor</span></div>
              </div>
              {tahminKarnesi.oran !== null && <p className="mt-2 text-2xs font-semibold text-emerald-500">Sonuçlanan öngörülerde isabet: %{tahminKarnesi.oran}</p>}
            </div>
            <div className="p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">Takip ettiğin öngörüler</span>
                <button type="button" onClick={() => { setSadeceTakiptekiOngoruler(true); setKategori('Tümü'); setTematikEksen('Tümü'); }} className="text-2xs font-semibold text-amber-500">Tümünü gör</button>
              </div>
              {takipOngoruleriHaberler.length === 0 ? (
                <p className="rounded-xl bg-[var(--p-surface-2)] p-3 text-xs leading-relaxed text-[var(--p-ink-soft)]">Henüz takip ettiğin bir öngörü yok. Haber analizindeki “Öngörüyü takip et” seçeneğiyle burada biriktirebilirsin.</p>
              ) : (
                <div className="space-y-2">
                  {takipOngoruleriHaberler.slice(0, 4).map((h) => (
                    <button key={h.id} type="button" onClick={() => haberiAc(h, 'etki')} className="block w-full rounded-xl border border-[var(--p-line)] p-3 text-left transition hover:border-amber-400/60">
                      <span className="mb-1 flex items-center justify-between gap-2">
                        <span className="text-2xs font-bold uppercase tracking-wide text-amber-500">{h.ongoruler?.durum === 'tuttu' ? 'Gerçekleşti' : h.ongoruler?.durum === 'degisti' ? 'Senaryo değişti' : h.ongoruler?.durum === 'kismen' ? 'Kısmen gerçekleşti' : 'Takipte'}</span>
                        {h.ongoruler?.olasilik != null && <span className="text-2xs font-semibold text-[var(--p-ink-soft)]">%{h.ongoruler.olasilik}</span>}
                      </span>
                      <span className="block text-xs font-semibold leading-snug">{h.ongoruler?.tahmin || h.baslik}</span>
                      <span className="mt-1 block text-2xs text-[var(--p-ink-soft)]">{'Hedef: ' + ongoruTarihGorunumu(h.ongoruler, h.created_at)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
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
                <span className="text-2xs font-bold uppercase tracking-widest text-amber-300 block truncate">
                  {sesDurumu.hazirlaniyor
                    ? sesDurumu.durumMetni
                    : sesDurumu.duraklatildi
                    ? 'DURAKLATILDI'
                    : sesDurumu.durumMetni || 'TÜRKÇE SESLİ OKUMA AKTİF'}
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
                aria-label="Okuma hızını değiştir"
                className="px-2.5 py-1.5 rounded-lg text-xs2 font-bold bg-slate-800 hover:bg-slate-700 text-amber-300 transition"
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
                onClick={sesOynaticiyiGizle}
                title="Dinlemeyi duraklat ve oynatıcıyı gizle"
                aria-label="Dinlemeyi duraklat"
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}


      {mobileBultenAcik && (
        <div className="fixed inset-0 z-[70]">
          <button type="button" aria-label="Bülteni kapat" onClick={() => setMobileBultenAcik(false)} className="absolute inset-0 bg-slate-950/35 backdrop-blur-sm" />
          <section className={`mobile-news-drawer absolute inset-x-0 bottom-0 rounded-t-[28px] px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] ${karanlik ? 'mobile-news-drawer-dark' : 'mobile-news-drawer-light'}`}>
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-current opacity-20" />
            <div className="mb-4 flex items-center justify-between">
              <div><p className="text-[10px] font-bold tracking-[.2em] text-amber-500">PERSPEKTİF365</p><h2 className="mt-1 text-lg font-semibold">Bülten</h2></div>
              <button type="button" onClick={() => setMobileBultenAcik(false)} aria-label="Kapat" className="rounded-full p-2 opacity-60 hover:opacity-100"><X className="h-5 w-5" /></button>
            </div>
            <nav className="grid grid-cols-2 gap-x-5">
              {[
                { id: 'gunluk', ad: 'Günlük Akış', ikon: LayoutList },
                { id: 'tunel', ad: 'Aktör & Tünel', ikon: GitCommit, onClick: () => krizZamanTuneliAc('', null) },
                { id: 'haftalik', ad: 'Pazar Dosyası', ikon: Calendar },
                { id: 'kisiler', ad: 'Kişiler & Uzmanlar', ikon: Users },
                { id: 'dosyam', ad: 'Profil & Dosyam', ikon: User, onClick: () => (kullanici ? setProfilMerkeziAcik(true) : setAuthModal(true)) },
              ].map((item) => {
                const Ikon = item.ikon; const aktif = sekme === item.id;
                return <button key={item.id} type="button" onClick={() => { setMobileBultenAcik(false); item.onClick ? item.onClick() : setSekme(item.id); }} className={`flex items-center gap-3 border-b py-4 text-left text-sm transition ${aktif ? 'border-amber-400/60 font-semibold text-[var(--p-ink)]' : 'border-[var(--p-line)] text-[var(--p-ink-soft)]'}`}>
                  <Ikon className={`h-4 w-4 shrink-0 ${aktif ? 'text-amber-500' : 'opacity-60'}`} /><span>{item.ad}</span>{aktif && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-amber-400" />}
                </button>;
              })}
            </nav>
          </section>
        </div>
      )}

      {analizMenuAcik && (
        <div className="fixed inset-0 z-[70]">
          <button type="button" aria-label="Analiz araçlarını kapat" onClick={() => setAnalizMenuAcik(false)} className="absolute inset-0 bg-slate-950/35 backdrop-blur-sm" />
          <section className={`mobile-news-drawer absolute inset-x-0 bottom-0 rounded-t-[28px] px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] ${karanlik ? 'mobile-news-drawer-dark' : 'mobile-news-drawer-light'}`}>
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-current opacity-20" />
            <div className="mb-4 flex items-center justify-between">
              <div><p className="text-[10px] font-bold tracking-[.2em] text-amber-500">PERSPEKTİF365</p><h2 className="mt-1 text-lg font-semibold">Analiz Araçları</h2></div>
              <button type="button" onClick={() => setAnalizMenuAcik(false)} aria-label="Kapat" className="rounded-full p-2 opacity-60 hover:opacity-100"><X className="h-5 w-5" /></button>
            </div>
            <nav className="grid gap-1">
              {ANALIZ_ARACLARI.map((arac) => { const Ikon = arac.ikon; return <Link key={arac.href} href={arac.href} onClick={() => setAnalizMenuAcik(false)} className={`flex items-center gap-3 border-b py-4 text-sm ${karanlik ? 'border-white/10 text-slate-200' : 'border-slate-900/10 text-slate-700'}`}><Ikon className="h-4 w-4 text-amber-500" /><span>{arac.ad}</span><span className="ml-auto text-xs opacity-55">{arac.aciklama}</span></Link>; })}
              <button type="button" onClick={() => { setAnalizMenuAcik(false); krizZamanTuneliAc('', null); }} className={`flex items-center gap-3 border-b py-4 text-sm ${karanlik ? 'border-white/10 text-slate-200' : 'border-slate-900/10 text-slate-700'}`}><GitCommit className="h-4 w-4 text-amber-500" /><span>Aktör & Tünel</span><span className="ml-auto text-xs opacity-55">Aktörleri ve gelişmeleri izle</span></button>
            </nav>
          </section>
        </div>
      )}
      <nav
        className={`fixed bottom-0 inset-x-0 z-30 lg:hidden backdrop-blur-md border-t flex items-center justify-around h-14 px-2 bg-[var(--p-header)]/95 border-[var(--p-line)]`}
      >
        {[
          { id: 'gunluk', ad: 'Akış', ikon: LayoutList },
          { id: 'kisisel-akis', ad: 'Kişisel', ikon: Users, href: '/takip-akis' },
          { id: 'haftalik', ad: 'Haftalık', ikon: Calendar },
          { id: 'kisiler', ad: 'Kişiler', ikon: Users },
          { id: 'analiz-araclari', ad: 'Analiz', ikon: Sparkles, onClick: () => setAnalizMenuAcik(true) },
        ].map((item) => {
          const Ikon = item.ikon;
          const aktif = sekme === item.id;
          return (
            item.href ? (
              <Link key={item.id} href={item.href} className={`flex flex-col items-center justify-center gap-0.5 py-1 px-3 rounded-lg text-2xs font-bold transition ${aktif ? 'text-[var(--p-ink)]' : 'text-slate-500'}`}>
                <Ikon className={`w-4 h-4 ${aktif ? (karanlik ? 'text-amber-400' : 'text-amber-500') : ''}`} />
                <span>{item.ad}</span>
              </Link>
            ) : (
              <button key={item.id} onClick={() => (item.onClick ? item.onClick() : setSekme(item.id))} className={`flex flex-col items-center justify-center gap-0.5 py-1 px-3 rounded-lg text-2xs font-bold transition ${aktif ? 'text-[var(--p-ink)]' : 'text-slate-500'}`}>
                <Ikon className={`w-4 h-4 ${aktif ? (karanlik ? 'text-amber-400' : 'text-amber-500') : ''}`} />
                <span>{item.ad}</span>
              </button>
            )
          );
        })}
      </nav>

      {authModal && typeof document !== 'undefined' && createPortal(
        <div onClick={() => setAuthModal(false)} className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 overflow-y-auto">
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md rounded-2xl p-6 shadow-2xl border my-auto max-h-[90vh] overflow-y-auto ${
              karanlik ? 'bg-[#161A22] border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <span style={SERIF} className="text-xl font-bold">
                {authMod === 'giris'
                  ? 'Okuyucu Girişi'
                  : authMod === 'kayit'
                  ? 'Hesap Oluştur'
                  : authMod === 'sifre'
                  ? 'Şifremi Unuttum'
                  : 'Yeni Şifre Belirle'}
              </span>
              <button onClick={() => setAuthModal(false)} className="text-xs text-slate-400 hover:text-slate-600">✕</button>
            </div>
            <p className={`text-xs mb-4 leading-relaxed ${karanlik ? 'text-slate-300' : 'text-slate-500'}`}>
              {authMod === 'giris'
                ? 'Kişisel dosyanıza erişmek, öngörü oylamak ve uzman şerhi düşmek için giriş yapın.'
                : authMod === 'kayit'
                ? 'Size özel analiz önerileri almak ve akademik araştırma arşivinizi oluşturmak için bilgilerinizi girin.'
                : authMod === 'sifre'
                ? 'E-posta adresinizi girin. Şifre sıfırlama bağlantısı gönderelim.'
                : 'Hesabınız için yeni bir şifre belirleyin.'}
            </p>
            {(authMod === 'giris' || authMod === 'kayit') && (
              <div className="space-y-3 mb-1">
                <button
                  type="button"
                  onClick={googleIleGiris}
                  disabled={authYukleniyor}
                  className={`w-full flex items-center justify-center gap-2 py-2.5 text-xs font-bold rounded-xl border transition disabled:opacity-50 ${
                    karanlik
                      ? 'bg-[#12151C] border-slate-700 text-white hover:border-slate-500'
                      : 'bg-white border-slate-200 text-slate-900 hover:border-slate-400'
                  }`}
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  Google ile devam et
                </button>
                <div className={`flex items-center gap-3 text-2xs ${karanlik ? 'text-slate-500' : 'text-slate-400'}`}>
                  <span className="h-px flex-1 bg-current opacity-30" />
                  <span>veya e-posta ile</span>
                  <span className="h-px flex-1 bg-current opacity-30" />
                </div>
              </div>
            )}
            <form onSubmit={authIslem} className="space-y-3">
              {authMod === 'kayit' && (
                <>
                  <div>
                    <label className="block text-xs2 font-semibold text-slate-400 mb-1">İsim Soyisim</label>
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
              {authMod !== 'yeniSifre' && (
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
              )}
              {authMod !== 'sifre' && (
                <div className="space-y-3">
                  <div className="relative">
                    <input
                      type={sifreGorunur ? 'text' : 'password'}
                      required
                      minLength={6}
                      placeholder={authMod === 'yeniSifre' ? 'Yeni şifreniz (en az 6 karakter)' : 'Şifreniz (en az 6 karakter)'}
                      value={sifre}
                      onChange={(e) => setSifre(e.target.value)}
                      className={`w-full pl-3.5 pr-11 py-2 text-sm border rounded-xl focus:outline-none ${
                        karanlik ? 'bg-[#12151C] border-slate-700 text-white focus:border-amber-400' : 'border-slate-200 focus:border-slate-900'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setSifreGorunur((o) => !o)}
                      aria-label={sifreGorunur ? 'Şifreyi gizle' : 'Şifreyi göster'}
                      className={`absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg transition ${
                        karanlik ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      {sifreGorunur ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {authMod !== 'giris' && (
                    <div className="relative">
                      <input
                        type={sifreGorunur ? 'text' : 'password'}
                        required
                        minLength={6}
                        placeholder="Şifrenizi tekrar yazın"
                        value={sifreTekrar}
                        onChange={(e) => setSifreTekrar(e.target.value)}
                        className={`w-full pl-3.5 pr-11 py-2 text-sm border rounded-xl focus:outline-none ${
                          karanlik ? 'bg-[#12151C] border-slate-700 text-white focus:border-amber-400' : 'border-slate-200 focus:border-slate-900'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setSifreGorunur((o) => !o)}
                        aria-label={sifreGorunur ? 'Şifreyi gizle' : 'Şifreyi göster'}
                        className={`absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg transition ${
                          karanlik ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'
                        }`}
                      >
                        {sifreGorunur ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  )}
                  {authMod === 'giris' && (
                    <button
                      type="button"
                      onClick={() => { setAuthMod('sifre'); setSifre(''); }}
                      className={`text-2xs font-semibold ${karanlik ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}
                    >
                      Şifremi unuttum
                    </button>
                  )}
                </div>
              )}
              <button
                type="submit"
                disabled={authYukleniyor}
                className={`w-full py-2.5 text-xs font-bold rounded-xl transition disabled:opacity-50 mt-1 ${
                  karanlik ? 'bg-amber-400 text-slate-950 hover:bg-amber-300' : 'bg-slate-900 hover:bg-slate-800 text-white'
                }`}
              >
                {authYukleniyor
                  ? 'İşleniyor...'
                  : authMod === 'giris'
                  ? 'Giriş Yap'
                  : authMod === 'kayit'
                  ? 'Kayıt Ol'
                  : authMod === 'sifre'
                  ? 'Sıfırlama Bağlantısı Gönder'
                  : 'Şifreyi Güncelle'}
              </button>
              {authMod === 'kayit' && (
                <p className={`text-[11px] leading-relaxed text-center ${karanlik ? 'text-slate-400' : 'text-slate-500'}`}>
                  Kayıt oluşturmadan önce{' '}
                  <Link href="/kvkk" target="_blank" className="font-semibold underline underline-offset-2">
                    KVKK Aydınlatma Metni'ni
                  </Link>{' '}
                  inceleyebilirsiniz.
                </p>
              )}
            </form>
            <div className={`mt-4 pt-3 border-t text-center ${karanlik ? 'border-slate-800' : 'border-slate-100'}`}>
              <button
                onClick={() => {
                  if (authMod === 'sifre' || authMod === 'yeniSifre') {
                    setAuthMod('giris');
                    setSifre('');
                    setSifreTekrar('');
                    return;
                  }
                  setAuthMod(authMod === 'giris' ? 'kayit' : 'giris');
                }}
                className={`text-xs font-semibold ${karanlik ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-950'}`}
              >
                {authMod === 'giris'
                  ? 'Hesabınız yok mu? Hemen oluşturun'
                  : authMod === 'kayit'
                  ? 'Zaten hesabınız var mı? Giriş yapın'
                  : 'Girişe dön'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {kaydetmeHedefi && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={() => !kaydetmeIsleniyor && setKaydetmeHedefi(null)}>
          <section role="dialog" aria-modal="true" aria-labelledby="kaydetme-baslik" onClick={(e) => e.stopPropagation()} className={`p-save-dialog w-full max-w-sm overflow-hidden rounded-3xl border shadow-2xl ${karanlik ? 'border-slate-700 bg-[#171b24] text-slate-100' : 'border-slate-200 bg-white text-slate-900'}`}>
            <div className="flex items-center justify-between border-b border-[var(--p-line)] px-5 py-4">
              <div>
                <h2 id="kaydetme-baslik" className="text-sm font-bold">Koleksiyona kaydet</h2>
                <p className="mt-1 text-2xs text-[var(--p-ink-soft)]">Bu haberi hangi klasörde saklamak istersin?</p>
              </div>
              <button type="button" onClick={() => setKaydetmeHedefi(null)} aria-label="Kapat" className="rounded-xl p-2 text-[var(--p-ink-soft)] transition hover:bg-[var(--p-surface-2)]"><X className="h-4 w-4" /></button>
            </div>
            <div className="max-h-[45vh] space-y-1 overflow-y-auto p-3">
              {['Genel', ...dosyamKlasorleri.filter((x) => x !== 'Genel')].map((ad) => (
                <button key={ad} type="button" onClick={() => { setKaydetmeKlasoru(ad); setKaydetmeYeniKlasor(''); }} className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left transition ${kaydetmeKlasoru === ad && !kaydetmeYeniKlasor ? 'bg-amber-400/15 text-[var(--p-ink)]' : 'text-[var(--p-ink-soft)] hover:bg-[var(--p-surface-2)]'}`}>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-400/12 text-amber-500"><Folder className="h-4 w-4" /></span>
                  <span className="min-w-0 flex-1 text-xs font-semibold">{ad}</span>
                  {kaydetmeKlasoru === ad && !kaydetmeYeniKlasor && <CheckCircle2 className="h-4 w-4 text-amber-500" />}
                </button>
              ))}
            </div>
            <div className="border-t border-[var(--p-line)] p-4">
              <label className="mb-2 block text-2xs font-bold uppercase tracking-wider text-[var(--p-ink-soft)]">Yeni klasör oluştur</label>
              <div className="flex gap-2">
                <input value={kaydetmeYeniKlasor} onChange={(e) => setKaydetmeYeniKlasor(e.target.value)} placeholder="Örn. Dış politika, Tez notları…" maxLength={40} className={`min-w-0 flex-1 rounded-xl border px-3 py-2.5 text-xs outline-none focus:border-amber-400 ${karanlik ? 'border-slate-700 bg-slate-900 text-white' : 'border-slate-200 bg-slate-50 text-slate-900'}`} />
                <button type="button" onClick={() => haberiKlasoreKaydet(kaydetmeHedefi, kaydetmeYeniKlasor.trim() || kaydetmeKlasoru)} disabled={kaydetmeIsleniyor || !kaydetmeYeniKlasor.trim()} className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-45">
                  {kaydetmeIsleniyor ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Bookmark className="h-3.5 w-3.5" />}
                  Kaydet
                </button>
              </div>
              <button type="button" onClick={() => haberiKlasoreKaydet(kaydetmeHedefi, kaydetmeKlasoru)} disabled={kaydetmeIsleniyor || Boolean(kaydetmeYeniKlasor.trim())} className="mt-2 w-full rounded-xl border border-[var(--p-line)] px-3 py-2.5 text-xs font-semibold text-[var(--p-ink-soft)] transition hover:bg-[var(--p-surface-2)] disabled:opacity-40">Seçili klasöre kaydet</button>
            </div>
          </section>
        </div>
      )}

      {detay && (
        <div
          onClick={haberiKapat}
          className={`p-desktop-article-backdrop fixed inset-0 z-50 flex items-end justify-end overscroll-none transition-all duration-300 sm:items-stretch ${
            modalAcik
              ? 'bg-slate-950/70 backdrop-blur-sm opacity-100'
              : 'bg-slate-950/0 backdrop-blur-none opacity-0 pointer-events-none'
          }`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            onTouchStart={cekmeBasla}
            onTouchMove={cekmeSurukle}
            onTouchEnd={cekmeBitir}
            onTouchCancel={cekmeBitir}
            style={{
              transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
              transform: cekmeY ? `translateY(${cekmeY}px)` : undefined,
              transition: cekmeY ? 'none' : undefined,
            }}
            className={`p-desktop-article-panel flex h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-[var(--p-line)] bg-[var(--p-surface)] text-[var(--p-ink)] shadow-2xl transition-transform duration-300 will-change-transform sm:h-full sm:max-w-3xl sm:rounded-none sm:border-l sm:border-t-0 ${
              modalAcik
                ? 'translate-y-0 sm:translate-x-0'
                : 'translate-y-full sm:translate-y-0 sm:translate-x-full'
            }`}
          >
            <div className="flex shrink-0 justify-center pb-1 pt-2.5 sm:hidden">
              <span className="h-1.5 w-12 rounded-full bg-[var(--p-line)]" />
            </div>

            <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--p-line)] px-4 sm:px-6">
              <div className="flex min-w-0 items-center gap-2 text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
                <span className="truncate">{konuEtiketi(detay)}</span>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={haberSesliOkumaDegistir}
                  aria-label={haberCalisiyor ? 'Dinlemeyi duraklat' : 'Haberi dinle'}
                  className={`inline-flex h-8 items-center gap-2 rounded-lg px-2.5 text-xs font-semibold transition ${
                    haberCalisiyor
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-[var(--p-ink-soft)] hover:bg-slate-500/10 hover:text-[var(--p-ink)]'
                  }`}
                >
                  {haberCalisiyor ? <Pause className="w-3.5 h-3.5 fill-slate-950" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{haberCalisiyor ? 'Duraklat' : 'Dinle'}</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => begeniDegistir(e, detay.id)}
                  aria-label="Beğen"
                  className={`inline-flex h-8 items-center gap-2 rounded-lg px-2.5 text-xs font-semibold transition ${
                    kullaniciBegenileri.has(detay.id)
                      ? 'bg-rose-500/15 text-rose-500'
                      : 'text-[var(--p-ink-soft)] hover:bg-slate-500/10 hover:text-[var(--p-ink)]'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${kullaniciBegenileri.has(detay.id) ? 'fill-rose-500' : ''}`} />
                  <span>{begeniSayilari[detay.id] || 0}</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => arsivDurumuDegistir(e, detay)}
                  aria-label={kayitlarMap[detay.id]?.kayitli ? 'Kayıttan çıkar' : 'Kaydet'}
                  className={`inline-flex h-8 items-center gap-2 rounded-lg px-2.5 text-xs font-semibold transition ${
                    kayitlarMap[detay.id]?.kayitli
                      ? karanlik
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-amber-50 text-amber-500'
                      : 'text-[var(--p-ink-soft)] hover:bg-slate-500/10 hover:text-[var(--p-ink)]'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${kayitlarMap[detay.id]?.kayitli ? (karanlik ? 'fill-amber-300' : 'fill-amber-500') : ''}`} />
                  <span className="hidden sm:inline">{kayitlarMap[detay.id]?.kayitli ? 'Kayıtlı' : 'Kaydet'}</span>
                </button>

                <span className="mx-0.5 h-5 w-px bg-[var(--p-line)]" aria-hidden="true" />

                <button
                  type="button"
                  onClick={haberiKapat}
                  aria-label="Haberi kapat"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--p-ink-soft)] transition hover:bg-slate-500/10 hover:text-[var(--p-ink)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="shrink-0 border-b border-[var(--p-line)] px-4 pt-4 sm:px-8 sm:pt-6">
              <div className="mx-auto w-full max-w-[68ch]">
                <div className="mb-3 flex flex-wrap items-center gap-1.5 text-2xs font-semibold">
                  {detay.created_at && (
                    <span className="rounded-md border border-[var(--p-line)] px-2 py-0.5 text-[var(--p-ink-soft)]">
                      {new Date(detay.created_at).toLocaleDateString('tr-TR', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </span>
                  )}
                  {(detay.onem_puani || 0)  >= 9 ? (
                    <span className="rounded-md bg-amber-400 px-2 py-0.5 font-bold text-slate-950">
                      Kritik • {detay.onem_puani}/10
                    </span>
                  ) : (detay.onem_puani || 0) > 0 ? (
                    <span className="rounded-md border border-[var(--p-line)] px-2 py-0.5 text-[var(--p-ink-soft)]">
                      Önem {detay.onem_puani}/10
                    </span>
                  ) : null}
                  {detay.konu_ekseni && (
                    <span className="rounded-md border border-[var(--p-line)] px-2 py-0.5 text-[var(--p-ink-soft)]">
                      {eksenAdi(detay.konu_ekseni)}
                    </span>
                  )}
                  {(detay.okunma_sayisi || 0) > 0 && (
                    <span
                      className="rounded-md border border-[var(--p-line)] px-2 py-0.5 text-[var(--p-ink-soft)]"
                      title="Bu haberin toplam okunma sayısı"
                    >
                      {detay.okunma_sayisi} okunma
                    </span>
                  )}
                </div>

                <div className="mb-4 flex items-start justify-between gap-3">
                  <h2 style={SERIF} className="min-w-0 text-xl font-bold leading-[1.25] sm:text-[28px]">
                    {detay.baslik}
                  </h2>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <button
                      type="button"
                      onClick={baglantiKopyala}
                      title="Haber bağlantısını kopyala"
                      aria-label="Haber bağlantısını kopyala"
                      className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                        kopyalandi
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-500'
                          : 'border-[var(--p-line)] text-[var(--p-ink-soft)] hover:bg-slate-500/10 hover:text-[var(--p-ink)]'
                      }`}
                    >
                      {kopyalandi ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
                      <span className="hidden sm:inline">{kopyalandi ? 'Kopyalandı' : 'Paylaş'}</span>
                    </button>
                    {kopyalandi && (
                      <span className="text-2xs font-semibold text-emerald-500 sm:hidden">Kopyalandı</span>
                    )}
                    <button
                      type="button"
                      onClick={kaynakcaKopyala}
                      title="APA 7 kaynakça kopyala"
                      aria-label="APA 7 kaynakça kopyala"
                      className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
                        kaynakcaKopyalandi
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-500'
                          : 'border-[var(--p-line)] text-[var(--p-ink-soft)] hover:bg-slate-500/10 hover:text-[var(--p-ink)]'
                      }`}
                    >
                      {kaynakcaKopyalandi ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      <span className="hidden sm:inline">{kaynakcaKopyalandi ? 'Kopyalandı' : 'APA 7'}</span>
                    </button>
                  </div>
                </div>

                <div className="mb-3">
                  <Link
                    href={`/politika-analizi?haber=${encodeURIComponent(detay.id)}`}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      karanlik
                        ? 'border-slate-700 text-slate-200 hover:bg-slate-800/60'
                        : 'border-slate-200 text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <Activity className="w-3.5 h-3.5 shrink-0" />
                    Politika ve Karar Analizi
                  </Link>
                </div>

                <div className="-mb-px flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {cekmeceSekmeleri.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => bolumeGit(tab.id)}
                      className={`shrink-0 whitespace-nowrap border-b-2 px-3 pb-2.5 pt-1 text-xs font-bold transition ${
                        aktifBolum === tab.id
                          ? 'border-[var(--p-secili-bg)] text-[var(--p-ink)]'
                          : 'border-transparent text-[var(--p-ink-soft)] hover:text-[var(--p-ink)]'
                      }`}
                    >
                      {tab.ad}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div
              onScroll={cekmeceKaydirildi}
              data-kaydirici
              className="flex-1 overflow-y-auto overscroll-contain scroll-smooth px-4 py-6 sm:px-8 sm:py-8"
            >
              <SecilebilirHaberMetni
                haberId={detay.id}
                haberBasligi={detay.baslik}
                kaynakUrl={detay.kaynak_url}
                yayinTarihi={detay.yayin_tarihi || detay.created_at}
              >
              <div className="mx-auto w-full max-w-[68ch] space-y-8">
              <section id="bolum-analiz" className="scroll-mt-4 space-y-5">
                <div className="flex items-center gap-3">
                  <span
                    className={`text-xs2 font-black tracking-widest uppercase px-2.5 py-1 rounded ${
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
                  <span className="text-2xs font-bold uppercase tracking-widest text-slate-400 block mb-1">
                    NE OLDU? — KISA ÖZET
                  </span>
                  <p style={SERIF} className={`text-base2 italic leading-relaxed text-[var(--p-ink)]`}>
                    {detay.net_bilgi}
                  </p>
                </div>

                

                {detay.arka_plan && (
                  <div className={`space-y-4 text-base2 leading-[1.8] ${karanlik ? 'text-slate-300' : 'text-slate-800'}`}>
                    {detay.arka_plan.split('\n\n').map((paragraf, idx) => {
                      const temiz = paragraf.trim();
                      return (
                        <p key={idx} className={idx === 0 ? 'ilk-harf' : undefined}>
                          {kavramliMetinRender(temiz)}
                        </p>
                      );
                    })}
                  </div>
                )}

                <UlkeProfilLinkleri haber={detay} karanlik={karanlik} />

                {detay.olasi_etkiler?.length > 0 && (
                  <div className="pt-2">
                    <span className="text-2xs font-bold uppercase tracking-widest text-slate-400 block mb-2">
                      OLASI SONUÇLAR — BU NE DEMEK?
                    </span>
                    <ul className={`space-y-1.5 text-sm2 leading-relaxed text-[var(--p-ink-soft)]`}>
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
                    <span className="text-2xs font-bold uppercase tracking-widest text-slate-400 block mb-2">
                      KİLİT AKTÖRLER — KARTA TIKLAYIN
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {detay.kilit_aktorler.slice(0, 5).map((a, i) => {
                        const { isim, rol } = aktorKisalt(a);
                        return (
                          <button
                            key={i}
                            type="button"
                            onClick={() => haberDetayindanAktoreGit(isim, detay)}
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition ${
                              karanlik
                                ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                                : 'bg-slate-100 hover:bg-amber-50 hover:text-slate-800 text-slate-800'
                            }`}
                          >
                            <GitCommit className="w-3 h-3 text-amber-500" />
                            <span>{isim}</span>
                            {rol && <span className="text-2xs text-slate-400">({rol})</span>}
                          </button>
                        );
                      })}
                    </div>
                    {aktorIliskileriniBul(detay, haberler).length > 0 && (
                      <ul className={`mt-2 space-y-0.5 text-2xs ${karanlik ? 'text-slate-400' : 'text-slate-500'}`}>
                        {aktorIliskileriniBul(detay, haberler).map((r, i) => (
                          <li key={i}>
                            <span className="font-semibold">{r.a} ↔ {r.b}</span>
                            {' · '}{r.tur}
                          </li>
                        ))}
                      </ul>
                    )}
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
                    <span className="text-xs2 font-black tracking-widest uppercase px-2.5 py-1 rounded bg-[var(--p-secili-bg)] text-[var(--p-secili-ink)]">
                      02
                    </span>
                    <span className={`text-xs font-bold uppercase tracking-widest ${karanlik ? 'text-slate-200' : 'text-slate-900'}`}>
                      Çoklu Perspektif & Medyanın Kör Noktası
                    </span>
                    <div className={`h-px flex-1 ${karanlik ? 'bg-slate-800' : 'bg-slate-200'}`} />
                  </div>
                  {perspektifVar && (
                    <p className={`text-2xs leading-relaxed ${karanlik ? 'text-slate-500' : 'text-slate-500'}`}>
                      Bu bölüm yalnızca haberdeki somut bilgiye dayanan okumalarla doldurulur.
                      Dayanak yoksa alan boş bırakılır ve gösterilmez; yorum ve tahmin eklenmez.
                      {detay.karsit_tezler.guven === 'yuksek' && (
                        <span className="ml-1 font-bold text-emerald-600">Doğrulanmış okuma.</span>
                      )}
                    </p>
                  )}
                  {detay.karsit_tezler.kor_nokta && (
                    <div
                      className={`arka-blur rounded-2xl border p-5 space-y-2.5 sm:p-6 ${
                        karanlik ? 'bg-[#181D27] border-amber-500/30 text-white' : 'bg-slate-900 border-slate-900 text-white'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 text-2xs font-bold uppercase tracking-widest text-amber-300">
                        <EyeOff className="w-4 h-4" />
                        <span>MEDYANIN KÖR NOKTASI — PERDE ARKASI</span>
                      </span>
                      <p style={SERIF} className="text-base2 leading-relaxed text-slate-100">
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
                        <div className={`text-2xs font-bold uppercase tracking-wider ${karanlik ? 'text-amber-400' : 'text-slate-800'}`}>
                          Batı & Küresel Piyasa Okuması
                        </div>
                        <p className={`text-xs sm:text-sm2 leading-relaxed text-[var(--p-ink-soft)]`}>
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
                        <div className={`text-2xs font-bold uppercase tracking-wider ${karanlik ? 'text-amber-300' : 'text-slate-800'}`}>
                          Bölgesel & Karşı Blok Perspektifi
                        </div>
                        <p className={`text-xs sm:text-sm2 leading-relaxed text-[var(--p-ink-soft)]`}>
                          {detay.karsit_tezler.bolgesel_okuma}
                        </p>
                      </div>
                    )}
                  </div>
                </section>
              )}

              <section
                id="bolum-makaleler"
                className={`scroll-mt-4 pt-6 border-t-2 space-y-4 ${
                  karanlik ? 'border-slate-800' : 'border-slate-200/80'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-xs2 font-black tracking-widest uppercase px-2.5 py-1 rounded bg-[var(--p-secili-bg)] text-[var(--p-secili-ink)]">
                    {perspektifVar ? '03A' : '02A'}
                  </span>
                  <span className={`text-xs font-bold uppercase tracking-widest ${karanlik ? 'text-slate-200' : 'text-slate-900'}`}>
                    Akademik Zemin & Okuma Listesi
                  </span>
                  <div className={`h-px flex-1 ${karanlik ? 'bg-slate-800' : 'bg-slate-200'}`} />
                </div>

                <p className={`text-xs leading-relaxed ${karanlik ? 'text-slate-400' : 'text-slate-600'}`}>
                  Semantic Scholar üzerinden bu haberle ilgili akademik makaleler taranır; seçilenlerin habere katkısı yorumlanır.
                </p>

                {makaleler.length === 0 && (
                  <button
                    onClick={makaleleriGetir}
                    disabled={makalelerYukleniyor}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
                      karanlik
                        ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-50'
                        : 'bg-slate-100 hover:bg-amber-50 hover:text-slate-800 text-slate-800 disabled:opacity-50'
                    }`}
                  >
                    {makalelerYukleniyor ? 'Taranıyor...' : 'Makaleleri Tara'}
                  </button>
                )}

                {makaleYorum && (
                  <div
                    className={`rounded-2xl border p-4 ${
                      karanlik ? 'bg-[#181C25] border-slate-800' : 'bg-[#F8F7F4] border-slate-200/90'
                    }`}
                  >
                    <div className={`text-2xs font-bold uppercase tracking-wider mb-1.5 ${karanlik ? 'text-amber-400' : 'text-slate-800'}`}>
                      Literatürün Bakışı
                    </div>
                    <p className={`text-xs sm:text-sm2 leading-relaxed ${karanlik ? 'text-slate-200' : 'text-slate-800'}`}>
                      {makaleYorum}
                    </p>
                  </div>
                )}

                {makaleler.length > 0 && (
                  <div className="space-y-3">
                    {makaleler.map((m) => (
                      <div
                        key={m.paperId}
                        className={`rounded-2xl border p-4 space-y-2 ${
                          karanlik ? 'bg-[#181C25] border-slate-800' : 'bg-white border-slate-200/90'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <a
                            href={m.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`text-sm font-semibold leading-snug hover:underline ${karanlik ? 'text-slate-100' : 'text-slate-900'}`}
                          >
                            {m.title}
                            <ExternalLink className="inline w-3 h-3 ml-1 opacity-60" />
                          </a>
                        </div>
                        <div className={`text-2xs ${karanlik ? 'text-slate-400' : 'text-slate-500'}`}>
                          {(m.authors || []).join(', ')}
                          {m.sourceProvider ? ` · ${m.sourceProvider}` : ''}
                          {m.year ? ` · ${m.year}` : ''}
                          {m.citationCount ? ` · ${m.citationCount} atıf` : ''}
                          {m.openAccessPdf ? (
                            <a
                              href={m.openAccessPdf}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ml-2 text-emerald-500 hover:underline"
                            >
                              PDF
                            </a>
                          ) : null}
                        </div>
                        {m.ilgi && (
                          <p className={`text-xs leading-relaxed ${karanlik ? 'text-slate-300' : 'text-slate-700'}`}>
                            {m.ilgi}
                          </p>
                        )}
                        {makaleAnalizleri[m.paperId] && (
                          <div className={`mt-2 pt-2 border-t text-xs leading-relaxed whitespace-pre-line ${karanlik ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-800'}`}>
                            {makaleAnalizleri[m.paperId]}
                          </div>
                        )}
                        {!makaleAnalizleri[m.paperId] ? (
                          <button
                            onClick={() => makaleAnalizEt(m)}
                            disabled={makaleAnalizYukleniyor === m.paperId}
                            className={`text-2xs font-bold px-3 py-1.5 rounded-lg transition ${
                              karanlik
                                ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-50'
                                : 'bg-slate-100 hover:bg-amber-50 hover:text-slate-800 text-slate-800 disabled:opacity-50'
                            }`}
                          >
                            {makaleAnalizYukleniyor === m.paperId ? 'İnceleniyor...' : 'Bu Makaleyi İncele'}
                          </button>
                        ) : (
                          <button
                            onClick={() => makaleyiProfileEkle(m)}
                            className={`text-2xs font-bold px-3 py-1.5 rounded-lg transition ${
                              karanlik
                                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                : 'bg-slate-900 text-white hover:bg-slate-800'
                            }`}
                          >
                            Profile Ekle
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section
                id="bolum-etki"
                className={`scroll-mt-4 pt-6 border-t-2 space-y-4 ${
                  karanlik ? 'border-slate-800' : 'border-slate-200/80'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-xs2 font-black tracking-widest uppercase px-2.5 py-1 rounded bg-[var(--p-secili-bg)] text-[var(--p-secili-ink)]">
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
                          <span className={`text-2xs font-bold uppercase tracking-wider block mb-1.5 ${karanlik ? 'text-rose-300' : 'text-rose-800'}`}>
                            TÜRKİYE & DIŞ POLİTİKA ETKİSİ
                          </span>
                          <p className={`text-xs sm:text-sm2 leading-relaxed ${karanlik ? 'text-slate-200' : 'text-slate-800'}`}>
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
                          <span className={`text-2xs font-bold uppercase tracking-wider block mb-1.5 ${karanlik ? 'text-emerald-300' : 'text-emerald-800'}`}>
                            CÜZDAN & GÜNDELİK HAYAT YANSIMASI
                          </span>
                          <p className={`text-xs sm:text-sm2 leading-relaxed ${karanlik ? 'text-slate-200' : 'text-slate-800'}`}>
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
                            <ul className={`space-y-1.5 text-xs text-[var(--p-ink-soft)]`}>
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
                            <ul className={`space-y-1.5 text-xs text-[var(--p-ink-soft)]`}>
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

                {detay.ongoruler?.tahmin ? (
                  <div
                    className={`arka-blur space-y-4 rounded-2xl border p-5 ${
                      karanlik ? 'bg-[#1A1916] border-amber-500/35' : 'bg-[#FFFDF9] border-amber-300/90'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`text-2xs font-bold uppercase tracking-widest ${karanlik ? 'text-amber-300' : 'text-slate-800'}`}>
                        30 GÜNLÜK STRATEJİK ÖNGÖRÜ
                      </span>
                      <span
                        className={`text-2xs font-bold px-2.5 py-0.5 rounded-full ${
                          ongoruDurumGoster === 'tuttu'
                            ? 'bg-emerald-600 text-white'
                            : ongoruDurumGoster === 'degisti'
                            ? 'bg-slate-700 text-white'
                            : karanlik ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-100 text-slate-800'
                        }`}
                      >
                        {ongoruDurumGoster === 'tuttu' ? 'Öngörü Tuttu' : ongoruDurumGoster === 'kismen' ? 'Kısmen Gerçekleşti' : ongoruDurumGoster === 'degisti' ? 'Senaryo Değişti' : ongoruDurumGoster === 'belirsiz' ? 'Belirsiz Kaldı' : 'Takipte'}
                      </span>
                    </div>

                    <p style={SERIF} className={`text-base2 font-bold leading-relaxed text-[var(--p-ink)]`}>
                      “{detay.ongoruler.tahmin}”
                    </p>
                    {(detay.ongoruler.olasilik != null || detay.ongoruler.hedef_tarih) && (
                      <div className="grid grid-cols-2 gap-2">
                        {detay.ongoruler.olasilik != null && <div className={`rounded-xl p-3 ${karanlik ? 'bg-slate-800/70' : 'bg-amber-50'}`}><span className="block text-2xs font-bold uppercase tracking-wide text-[var(--p-ink-soft)]">Başlangıç olasılığı</span><strong className="mt-1 block text-lg">%{detay.ongoruler.olasilik}</strong></div>}
                        {detay.ongoruler.hedef_tarih && <div className={`rounded-xl p-3 ${karanlik ? 'bg-slate-800/70' : 'bg-slate-100'}`}><span className="block text-2xs font-bold uppercase tracking-wide text-[var(--p-ink-soft)]">Hedef tarih</span><strong className="mt-1 block text-sm">{ongoruTarihGorunumu(detay.ongoruler, detay.created_at)}</strong></div>}
                      </div>
                    )}
                    {detay.ongoruler.basari_kosulu && <p className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs leading-relaxed"><strong>Başarı koşulu:</strong> {detay.ongoruler.basari_kosulu}</p>}
                    {detay.ongoruler.baslangic_durumu && <p className="text-xs leading-relaxed text-[var(--p-ink-soft)]"><strong>Başlangıç durumu:</strong> {detay.ongoruler.baslangic_durumu}</p>}
                    {detay.ongoruler.olculebilir_gosterge && <p className="rounded-xl bg-[var(--p-surface-2)] p-3 text-xs leading-relaxed"><strong>İzlenecek gösterge:</strong> {detay.ongoruler.olculebilir_gosterge}</p>}
                    {detay.ongoruler.tetikleyici && <p className="text-xs leading-relaxed text-[var(--p-ink-soft)]"><strong>Senaryoyu değiştirebilecek gelişme:</strong> {detay.ongoruler.tetikleyici}</p>}
                    <div className="space-y-1.5">
                      <div className={`flex items-center justify-between text-2xs font-semibold ${karanlik ? 'text-amber-200/80' : 'text-slate-800/80'}`}>
                        <span>SON TARİH PENCERESİ</span>
                        <span>
                          {gecenGunSayisi}/{toplamOngoruGun} gün · {kalanGunSayisi > 0 ? `${kalanGunSayisi} gün kaldı` : 'son tarih geçti'}
                        </span>
                      </div>
                      <div className={`h-1.5 w-full overflow-hidden rounded-full ${karanlik ? 'bg-slate-700/60' : 'bg-amber-200/70'}`}>
                        <div
                          className={`h-full rounded-full transition-all ${kalanGunSayisi === 0 ? 'bg-slate-500' : 'bg-amber-500'}`}
                          style={{ width: `${Math.round((gecenGunSayisi / toplamOngoruGun) * 100)}%` }}
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => ongoruTakipDegistir(detay.id)}
                          aria-pressed={ongoruTakipEdiliyor}
                          className={`inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-2xs font-bold border transition ${
                            ongoruTakipEdiliyor
                              ? 'bg-amber-500 text-white border-amber-500'
                              : karanlik
                              ? 'bg-[#12151C] text-slate-200 border-slate-700 hover:border-amber-400/60'
                              : 'bg-white text-slate-800 border-amber-300 hover:border-amber-500'
                          }`}
                        >
                          <Bookmark className={`w-3 h-3 ${ongoruTakipEdiliyor ? 'fill-white' : ''}`} />
                          {ongoruTakipEdiliyor ? 'Takipten Çıkar' : 'Bu Öngörüyü Takip Et'}
                        </button>
                        <button
                          type="button"
                          onClick={() => { setSekme('gunluk'); setSadeceTakiptekiOngoruler(true); haberiKapat(); }}
                          className={`text-2xs font-semibold px-2 py-1.5 rounded-lg transition ${
                            karanlik ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-amber-100'
                          }`}
                        >
                          Takipteki öngörüleri akışta gör
                        </button>
                      </div>
                    </div>

                    <div className={`pt-3 border-t space-y-2.5 ${karanlik ? 'border-slate-800' : 'border-amber-200/70'}`}>
                      <div className="flex items-center justify-between text-xs2 font-semibold text-slate-400">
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
                        {detay.ongoruler.kanit_url && <a href={detay.ongoruler.kanit_url} target="_blank" rel="noopener noreferrer" className="ml-1 font-semibold text-amber-500 hover:underline">Kanıtı aç ↗</a>}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className={`rounded-2xl border p-5 ${karanlik ? 'border-slate-800 bg-slate-900/45' : 'border-slate-200 bg-slate-50/70'}`}>
                    <div className="flex items-center gap-2 text-amber-500"><Sparkles className="h-4 w-4" /><span className="text-xs font-bold">Bu haber için henüz öngörü yok</span></div>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--p-ink-soft)]">Haberin dayanaklarından ölçülebilir bir 30 günlük sonuç üretmeyi deneyebilirsin. Yeterli kanıt yoksa sistem tahmin uydurmaz.</p>
                    <button type="button" onClick={ongoruUret} disabled={ongoruUretiliyor} className="mt-3 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-3.5 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-50">
                      {ongoruUretiliyor ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                      {ongoruUretiliyor ? 'Öngörü hazırlanıyor…' : 'Bu haber için öngörü oluştur'}
                    </button>
                  </div>
                )}
                <div className={`rounded-xl border p-4 ${karanlik ? 'border-slate-800 bg-slate-900/45' : 'border-slate-200 bg-slate-50/70'}`}>
                  <span className="mb-2 inline-flex items-center gap-1.5 text-2xs font-bold uppercase tracking-wider text-amber-500">
                    <Activity className="h-3.5 w-3.5" /> SÜRECİN ARKA PLANI
                  </span>
                  {surecAnaliziYukleniyor && <p className="flex items-center gap-2 text-xs text-[var(--p-ink-soft)]"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Gelişmeler arasındaki bağlantı analiz ediliyor…</p>}
                  {!surecAnaliziYukleniyor && surecAnalizi.haberId === detay.id && surecAnalizi.metin && <p className="whitespace-pre-line text-xs leading-[1.8] text-[var(--p-ink)]">{surecAnalizi.metin}</p>}
                  {!surecAnaliziYukleniyor && surecAnalizi.haberId === detay.id && surecAnalizi.hata && <div><p className="text-xs text-[var(--p-ink-soft)]">{surecAnalizi.hata}</p><button type="button" onClick={() => surecAnaliziniGetir(detay.id)} className="mt-2 text-xs font-semibold text-amber-500 hover:underline">Yeniden dene</button></div>}
                </div>

                {iliskiliGecmisHaberler.length > 0 && (
                  <div className="pt-2">
                    <span className="inline-flex items-center gap-1.5 text-2xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                      <History className="w-3.5 h-3.5" />
                      <span>SÜRECİN ÖNCEKİ ADIMLARI</span>
                    </span>
                    <div className={`space-y-2 border-l-2 pl-3 ml-1 border-[var(--p-line)]`}>
                      {iliskiliGecmisHaberler.map((gh) => (
                        <div key={gh.id} onClick={() => haberiAc(gh, 'analiz')} className="cursor-pointer group">
                          <span className="text-2xs text-slate-400 block">
                            {new Date(gh.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })} • {konuEtiketi(gh)}
                          </span>
                          <p style={SERIF} className={`text-xs font-bold transition ${karanlik ? 'text-slate-200 group-hover:text-amber-300' : 'text-slate-800 group-hover:text-amber-600'}`}>
                            {gh.baslik}
                          </p>
                          <Link
                            href={`/karsilastir-haber/${detay.id}/${gh.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="mt-1 inline-flex items-center gap-1 text-2xs font-bold text-amber-600 underline underline-offset-2 dark:text-amber-400"
                          >
                            <ArrowLeftRight className="w-3 h-3" />
                            Bu haberle karşılaştır
                          </Link>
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
                  <span className="text-xs2 font-black tracking-widest uppercase px-2.5 py-1 rounded bg-[var(--p-secili-bg)] text-[var(--p-secili-ink)]">
                    {perspektifVar ? '04' : '03'}
                  </span>
                  <span className={`text-xs font-bold uppercase tracking-widest ${karanlik ? 'text-slate-200' : 'text-slate-900'}`}>
                    Katkı, Şerh & Tartışma
                  </span>
                  <div className={`h-px flex-1 ${karanlik ? 'bg-slate-800' : 'bg-slate-200'}`} />
                </div>

                <p className="text-xs leading-relaxed text-[var(--p-ink-soft)]">
                  Aşağıdaki düğmeler haberin altında açılır. Kişisel notunuz yalnızca sizde kalır;
                  uzman şerhi ve değerlendirmeler diğer okuyuculara görünür.
                </p>

                {/* Katkı düğmeleri: her biri tıklanınca kendi panelini açar. */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => setAcikPanel(acikPanel === 'not' ? null : 'not')}
                    aria-expanded={acikPanel === 'not'}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left transition ${
                      acikPanel === 'not'
                        ? 'border-[var(--p-secili-bg)] bg-[var(--p-surface-2)]'
                        : 'border-[var(--p-line)] bg-[var(--p-surface)] hover:bg-[var(--p-surface-2)]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <PenLine className="h-4 w-4 shrink-0 text-[var(--p-ink-soft)]" />
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-bold">Araştırma Notu</span>
                        <span className="block truncate text-2xs text-[var(--p-ink-soft)]">
                          Yalnızca siz görürsünüz
                        </span>
                      </span>
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 shrink-0 text-[var(--p-ink-soft)] transition-transform ${
                        acikPanel === 'not' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {akademisyenMiKontrol(kullaniciProfil) && (
                    <button
                      type="button"
                      onClick={() => setAcikPanel(acikPanel === 'serh' ? null : 'serh')}
                      aria-expanded={acikPanel === 'serh'}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left transition ${
                        acikPanel === 'serh'
                          ? 'border-[var(--p-secili-bg)] bg-[var(--p-surface-2)]'
                          : 'border-[var(--p-line)] bg-[var(--p-surface)] hover:bg-[var(--p-surface-2)]'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <GraduationCap className="h-4 w-4 shrink-0 text-amber-500" />
                        <span className="min-w-0">
                          <span className="flex items-center gap-1 truncate text-xs font-bold">
                            Uzman Şerhi
                            {kullaniciProfil?.onayli && (
                              <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-sky-500" />
                            )}
                          </span>
                          <span className="block truncate text-2xs text-[var(--p-ink-soft)]">
                            {kullaniciProfil?.onayli ? 'Onaylı uzman' : 'Onay bekliyor'}
                          </span>
                        </span>
                      </span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 shrink-0 text-[var(--p-ink-soft)] transition-transform ${
                          acikPanel === 'serh' ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => { const acik = acikPanel === 'yorum'; setAcikPanel(acik ? null : 'yorum'); if (!acik) bolumeGit('notlar'); }}
                    aria-expanded={acikPanel === 'yorum'}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left transition ${
                      acikPanel === 'yorum'
                        ? 'border-[var(--p-secili-bg)] bg-[var(--p-surface-2)]'
                        : 'border-[var(--p-line)] bg-[var(--p-surface)] hover:bg-[var(--p-surface-2)]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <MessageSquare className="h-4 w-4 shrink-0 text-[var(--p-ink-soft)]" />
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-bold">Yorum yap</span>
                        <span className="block truncate text-2xs text-[var(--p-ink-soft)]">
                          {aktifYorumlar.length > 0
                            ? `${aktifYorumlar.length} okuyucu yorumu`
                            : 'İlk yorumu siz yazın'}
                        </span>
                      </span>
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 shrink-0 text-[var(--p-ink-soft)] transition-transform ${
                        acikPanel === 'yorum' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </div>

                {acikPanel === 'not' && (
                  <div
                    className={`space-y-3 rounded-2xl border p-4 sm:p-5 ${
                      karanlik ? 'bg-[#181C25] border-slate-800' : 'bg-[#F8F7F4] border-slate-200/90'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-2xs font-bold uppercase tracking-widest text-slate-400">
                        KİŞİSEL NOT & KLASÖR
                      </span>
                      {kullanici && (
                        <div className="flex items-center gap-1.5">
                          <Folder className={`h-3.5 w-3.5 ${karanlik ? 'text-amber-400' : 'text-amber-500'}`} />
                          <select
                            value={aktifKlasor}
                            onChange={(e) => {
                              if (e.target.value === '__yeni__') setYeniKlasorInputAcik(true);
                              else klasorDegistir(e.target.value);
                            }}
                            aria-label="Klasör seç"
                            className={`rounded-lg border px-2.5 py-1 text-xs font-bold focus:outline-none ${
                              karanlik
                                ? 'bg-[#12151C] border-slate-700 text-slate-200'
                                : 'bg-white border-slate-200 text-slate-800'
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
                        <FolderPlus className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                        <input
                          type="text"
                          value={yeniKlasorAdi}
                          onChange={(e) => setYeniKlasorAdi(e.target.value)}
                          placeholder="Örn: Ortadoğu Krizi, Tez Kaynakları..."
                          className={`flex-1 rounded-lg border px-2.5 py-1 text-xs focus:outline-none ${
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
                          className="rounded-lg bg-amber-500 px-2.5 py-1 text-xs2 font-bold text-white"
                        >
                          Ekle
                        </button>
                        <button
                          type="button"
                          onClick={() => setYeniKlasorInputAcik(false)}
                          aria-label="Klasör eklemeyi kapat"
                          className="px-1 text-xs text-slate-400"
                        >
                          ✕
                        </button>
                      </div>
                    )}

                    {kullanici ? (
                      <>
                        <textarea
                          rows={4}
                          value={aktifNot}
                          onChange={(e) => setAktifNot(e.target.value)}
                          placeholder="Bu analizle ilgili notunuzu, tez fikrinizi veya ders notunuzu buraya yazın..."
                          className={`w-full rounded-xl border p-3 text-xs focus:outline-none sm:text-sm2 ${
                            karanlik
                              ? 'bg-[#12151C] border-slate-700 text-slate-100 focus:border-amber-400'
                              : 'bg-white border-slate-200 text-slate-900 focus:border-slate-900'
                          }`}
                        />
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-2xs text-slate-400">
                            {aktifNot.trim().length > 0 ? `${aktifNot.trim().length} karakter` : 'Not boş'}
                          </span>
                          <button
                            type="button"
                            onClick={() => notuKaydet('not')}
                            disabled={notKaydediliyor}
                            className={`rounded-xl px-4 py-2 text-xs font-bold transition disabled:opacity-50 ${
                              karanlik
                                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                : 'bg-slate-900 text-white hover:bg-slate-800'
                            }`}
                          >
                            {notKaydediliyor ? 'Kaydediliyor...' : 'Notu Kaydet'}
                          </button>
                        </div>
                      </>
                    ) : (
                      <button
                        onClick={() => setAuthModal(true)}
                        className="text-xs text-slate-400 underline underline-offset-4 hover:text-amber-400"
                      >
                        Not almak ve klasörlemek için giriş yapın.
                      </button>
                    )}
                  </div>
                )}

                {acikPanel === 'serh' && akademisyenMiKontrol(kullaniciProfil) && (
                  <div
                    className={`space-y-3 rounded-2xl border p-4 sm:p-5 ${
                      karanlik ? 'bg-amber-500/5 border-amber-500/30' : 'bg-amber-50/70 border-amber-300/80'
                    }`}
                  >
                    {kullaniciProfil?.onayli ? (
                      <>
                        <div className="flex items-center gap-1.5 text-2xs font-bold uppercase tracking-widest text-sky-600">
                          <BadgeCheck className="h-4 w-4" />
                          <span>Onaylı uzman hesabı</span>
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--p-ink-soft)]">
                          Yazdığınız metin; adınız, unvanınız ve mavi tik ile birlikte bu haberin
                          altında yayınlanır. Kişisel notunuzla aynı metni kullanır.
                        </p>
                        <textarea
                          rows={4}
                          value={aktifNot}
                          onChange={(e) => setAktifNot(e.target.value)}
                          placeholder="Haberle ilgili akademik değerlendirmenizi yazın..."
                          className={`w-full rounded-xl border p-3 text-xs focus:outline-none sm:text-sm2 ${
                            karanlik
                              ? 'bg-[#12151C] border-slate-700 text-slate-100 focus:border-amber-400'
                              : 'bg-white border-slate-200 text-slate-900 focus:border-slate-900'
                          }`}
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-2xs text-[var(--p-ink-soft)]">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            {kayitlarMap[detay.id]?.herkese_acik ? 'Şu an yayında' : 'Henüz yayınlanmadı'}
                          </span>
                          <label className="inline-flex items-center gap-2 text-2xs text-[var(--p-ink-soft)] cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={serhAnonim}
                              onChange={(e) => setSerhAnonim(e.target.checked)}
                              className="h-3.5 w-3.5 rounded border-slate-400"
                            />
                            Anonim yayınla (isim gizli)
                          </label>
                          <div className="flex items-center gap-2">
                            {kayitlarMap[detay.id]?.herkese_acik && (
                              <button
                                type="button"
                                onClick={() =>
                                  serhYayindanKaldir({
                                    id: kayitlarMap[detay.id]?.id,
                                    haber_id: detay.id,
                                  })
                                }
                                className="rounded-xl border border-[var(--p-line)] px-3 py-2 text-xs font-bold transition hover:bg-rose-500/10 hover:text-rose-500"
                              >
                                Yayından Kaldır
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => notuKaydet('serh')}
                              disabled={notKaydediliyor || !aktifNot.trim()}
                              className={`rounded-xl px-4 py-2 text-xs font-bold transition disabled:opacity-40 ${
                                karanlik
                                  ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                                  : 'bg-slate-900 text-white hover:bg-slate-800'
                              }`}
                            >
                              {notKaydediliyor ? 'Yayınlanıyor...' : 'Şerhi Yayınla'}
                            </button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex items-center gap-1.5 text-2xs font-bold uppercase tracking-widest text-amber-600">
                          <Lock className="h-3.5 w-3.5" />
                          <span>Onay bekliyor</span>
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--p-ink-soft)]">
                          Akademik kimliğiniz kayıtlı. Uzman şerhi yayınlamak için yönetici onayı
                          gerekir. Onaylanan hesapların adının yanında mavi tik görünür.
                        </p>
                        <p className="text-2xs text-[var(--p-ink-soft)]">
                          Bu sırada notlarınızı “Araştırma Notu” panelinden kaydedebilirsiniz.
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {acikPanel === 'yorum' && (
                  <div
                    className={`space-y-3 rounded-2xl border p-4 sm:p-5 ${
                      karanlik ? 'bg-[#181C25] border-slate-800' : 'bg-white border-slate-200/90'
                    }`}
                  >
                    {aktifYorumlar.length === 0 ? (
                      <p className="py-1 text-xs text-slate-500">
                        Henüz değerlendirme yapılmamış. İlk yorumu siz yazın.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {aktifYorumlar.map((y) => (
                          <div
                            key={y.id}
                            className={`space-y-1 rounded-xl border p-3.5 text-xs ${
                              karanlik ? 'bg-[#12151C] border-slate-800' : 'bg-[#F8F7F4] border-slate-200/80'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => setProfilModalId(y.user_id)}
                                className="inline-flex items-center gap-1 font-bold hover:underline underline-offset-2"
                              >
                                {y.yazar_adi}
                                {y.yazar_onayli && (
                                  <BadgeCheck className="h-3.5 w-3.5 text-sky-500" title="Onaylı uzman" />
                                )}
                              </button>
                              <div className="flex items-center gap-2 text-2xs text-slate-400">
                                <span>
                                  {new Date(y.created_at).toLocaleDateString('tr-TR', {
                                    day: 'numeric',
                                    month: 'short',
                                  })}
                                </span>
                                {kullanici?.id === y.user_id && (
                                  <button
                                    onClick={() => yorumSil(y.id)}
                                    title="Sil"
                                    aria-label="Yorumu sil"
                                    className="text-slate-400 hover:text-rose-500"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                            <p className="leading-relaxed text-[var(--p-ink-soft)]">{y.yorum}</p>
                            <div className="flex items-center gap-3 pt-1">
                              {(() => {
                                const anahtar = `yorum-${y.id}`;
                                const sayi = reaksiyonSayilari[anahtar] || { begeni: 0, begenmeme: 0 };
                                const benim = kullaniciReaksiyonlari[anahtar];
                                return (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => reaksiyonVer('yorum', y.id, 'begeni')}
                                      className={`inline-flex items-center gap-1 text-2xs font-semibold transition ${
                                        benim === 'begeni' ? 'text-emerald-500' : 'text-slate-400 hover:text-emerald-500'
                                      }`}
                                    >
                                      <ThumbsUp className="h-3 w-3" />
                                      {sayi.begeni > 0 ? sayi.begeni : ''}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => reaksiyonVer('yorum', y.id, 'begenmeme')}
                                      className={`inline-flex items-center gap-1 text-2xs font-semibold transition ${
                                        benim === 'begenmeme' ? 'text-rose-500' : 'text-slate-400 hover:text-rose-500'
                                      }`}
                                    >
                                      <ThumbsDown className="h-3 w-3" />
                                      {sayi.begenmeme > 0 ? sayi.begenmeme : ''}
                                    </button>
                                  </>
                                );
                              })()}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {kullanici ? (
                      <form onSubmit={yorumEkle} className={`comment-composer rounded-2xl border p-3.5 ${karanlik ? 'border-slate-700 bg-[#11151d]' : 'border-slate-200 bg-white'}`}>
                        <textarea ref={yorumInputRef} id="yorum-yazma-alani" rows={3} value={yeniYorum} onChange={(e) => setYeniYorum(e.target.value)} placeholder="Bu gelişme hakkında ne düşünüyorsunuz?" className="comment-composer-input w-full resize-y bg-transparent text-sm leading-relaxed outline-none placeholder:text-[var(--p-ink-soft)]" />
                        <div className="mt-3 flex items-center justify-between gap-3 border-t border-[var(--p-line)] pt-2.5">
                          <span className="text-2xs text-[var(--p-ink-soft)]">Görüşünüzü saygılı ve konuya bağlı biçimde paylaşın.</span>
                          <button type="submit" disabled={yorumGonderiliyor || !yeniYorum.trim()} className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-40">
                            {yorumGonderiliyor ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />} Gönder
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        onClick={() => setAuthModal(true)}
                        className="text-xs text-slate-400 underline underline-offset-4 hover:text-amber-400"
                      >
                        Yorum yapmak ve beğenmek için giriş yapın.
                      </button>
                    )}
                  </div>
                )}

                {aktifUzmanSerhleri.length > 0 && (
                  <div className="space-y-2.5">
                    <span className="inline-flex items-center gap-1.5 text-2xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
                      <GraduationCap className="h-3.5 w-3.5" />
                      UZMAN ŞERHLERİ ({aktifUzmanSerhleri.length})
                    </span>
                    {aktifUzmanSerhleri.map((serh) => {
                      const takipEdiyor = takipEdilenIdler.includes(serh.user_id);
                      return (
                        <div
                          key={serh.id}
                          className={`space-y-2 rounded-xl border p-4 ${
                            karanlik
                              ? 'bg-amber-500/5 border-amber-500/30'
                              : 'bg-amber-50/70 border-amber-300/80'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {serh.anonim ? (
                                  <span className="text-xs font-bold">Anonim Uzman</span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setProfilModalId(serh.user_id)}
                                    className="text-xs font-bold hover:underline underline-offset-2"
                                  >
                                    {serh.yazar_adi || 'Uzman'}
                                  </button>
                                )}
                                {serh.onayli && (
                                  <BadgeCheck className="h-3.5 w-3.5 text-sky-500" title="Onaylı uzman" />
                                )}
                                {serh.yazar_unvan && (
                                  <span className="rounded border border-amber-400/40 bg-amber-400/15 px-1.5 py-0.5 text-2xs font-bold text-amber-600">
                                    {serh.yazar_unvan}
                                  </span>
                                )}
                              </div>
                              {Array.isArray(serh.yazar_uzmanlik) && serh.yazar_uzmanlik.length > 0 && (
                                <div className="mt-1 flex flex-wrap gap-1">
                                  {serh.yazar_uzmanlik.slice(0, 2).map((u) => (
                                    <span
                                      key={u}
                                      className="rounded bg-slate-500/10 px-1.5 py-0.5 text-2xs text-[var(--p-ink-soft)]"
                                    >
                                      #{u}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>

                            <div className="flex shrink-0 items-center gap-1">
                              {kullanici?.id !== serh.user_id && (
                                <button
                                  type="button"
                                  onClick={() => uzmanTakipDegistir(serh.user_id)}
                                  className={`rounded-lg px-2.5 py-1 text-2xs font-bold transition ${
                                    takipEdiyor
                                      ? karanlik
                                        ? 'bg-slate-800 text-slate-300'
                                        : 'bg-slate-200 text-slate-700'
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
                                  aria-label="Şerhi yayından kaldır"
                                  className="rounded-lg p-1.5 text-slate-400 hover:text-rose-400"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {serh.kisisel_not && (
                            <p className={`text-xs leading-relaxed sm:text-sm2 ${karanlik ? 'text-slate-200' : 'text-slate-800'}`}>
                              {serh.kisisel_not}
                            </p>
                          )}
                          <div className="flex items-center gap-3 pt-1">
                            {(() => {
                              const anahtar = `serh-${serh.id}`;
                              const sayi = reaksiyonSayilari[anahtar] || { begeni: 0, begenmeme: 0 };
                              const benim = kullaniciReaksiyonlari[anahtar];
                              return (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => reaksiyonVer('serh', serh.id, 'begeni')}
                                    className={`inline-flex items-center gap-1 text-2xs font-semibold transition ${
                                      benim === 'begeni' ? 'text-emerald-500' : 'text-slate-400 hover:text-emerald-500'
                                    }`}
                                  >
                                    <ThumbsUp className="h-3 w-3" />
                                    {sayi.begeni > 0 ? sayi.begeni : ''}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => reaksiyonVer('serh', serh.id, 'begenmeme')}
                                    className={`inline-flex items-center gap-1 text-2xs font-semibold transition ${
                                      benim === 'begenmeme' ? 'text-rose-500' : 'text-slate-400 hover:text-rose-500'
                                    }`}
                                  >
                                    <ThumbsDown className="h-3 w-3" />
                                    {sayi.begenmeme > 0 ? sayi.begenmeme : ''}
                                  </button>
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                {detay.kaynak_url && (
                  <div className={`pt-4 border-t flex justify-end border-[var(--p-line)]`}>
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
              </SecilebilirHaberMetni>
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
        takipIstekIdler={takipIstekIdler}
        uzmanTakipDegistir={uzmanTakipDegistir}
        haberiAc={(h) => {
          // Profil panelini detayın altında tut; geri dönünce kaydırma konumu korunur.
          profilHaberGecisiRef.current = profilModalId;
          haberiAc(h, 'analiz');
        }}
        haberUstte={Boolean(detay)}
        serhKaldir={serhYayindanKaldir}
        profilSec={(id) => setProfilModalId(id)}
        kayitlar={arsivHaberler}
        kayitlarMap={kayitlarMap}
        profilDuzenle={() => {
          profilDuzenlemeGecisiRef.current = true;
          setProfilModalId(null);
          setProfilMerkeziAcik(true);
        }}
        koyuTema={karanlik}
      />

      {!supabaseYapilandirildi && (
        <div className="fixed bottom-3 left-1/2 z-[90] w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 rounded-xl border border-amber-300 bg-amber-400 px-4 py-3 text-center text-xs2 font-semibold text-slate-950 shadow-lg">
          Supabase bağlantısı yapılandırılmamış. .env.local içinde NEXT_PUBLIC_SUPABASE_URL ve
          NEXT_PUBLIC_SUPABASE_ANON_KEY tanımlanmalı.
        </div>
      )}

      {profilMakaleHedef && (
        <div
          onClick={() => (!profilMakaleKaydediliyor ? setProfilMakaleHedef(null) : null)}
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-[80] flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md rounded-2xl p-5 shadow-2xl border my-auto max-h-[90vh] overflow-y-auto space-y-4 ${
              karanlik ? 'bg-[#161A22] border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p style={SERIF} className="text-base font-bold leading-snug">
                  Makaleyi profile ekle
                </p>
                <p className={`mt-1 text-xs leading-snug ${karanlik ? 'text-slate-400' : 'text-slate-500'}`}>
                  {profilMakaleHedef.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProfilMakaleHedef(null)}
                className="shrink-0 text-xs text-slate-400 hover:text-slate-600"
                aria-label="Kapat"
              >
                ✕
              </button>
            </div>

            <div>
              <label className={`block text-2xs font-bold uppercase tracking-wider mb-1.5 ${karanlik ? 'text-slate-400' : 'text-slate-500'}`}>
                Kategori (isteğe bağlı)
              </label>
              <select
                value={profilMakaleKategori}
                onChange={(e) => setProfilMakaleKategori(e.target.value)}
                className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-none ${
                  karanlik ? 'bg-[#12151C] border-slate-700 text-white' : 'bg-white border-slate-200'
                }`}
              >
                <option value="">Kategori seçme</option>
                {KATEGORILER.map((k) => (
                  <optgroup key={k.id} label={k.ad}>
                    <option value={k.ad}>{k.ad} (tümü)</option>
                    {k.altKonular.map((a) => (
                      <option key={a.id} value={a.ad}>
                        {a.ad}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className={`block text-2xs font-bold uppercase tracking-wider ${karanlik ? 'text-slate-400' : 'text-slate-500'}`}>
                Klasör (isteğe bağlı)
              </label>
              <select
                value={profilMakaleKlasor}
                onChange={(e) => setProfilMakaleKlasor(e.target.value)}
                className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-none ${
                  karanlik ? 'bg-[#12151C] border-slate-700 text-white' : 'bg-white border-slate-200'
                }`}
              >
                <option value="">Klasörsüz</option>
                {makaleKlasorleri.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.ad}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={profilMakaleYeniKlasor}
                onChange={(e) => setProfilMakaleYeniKlasor(e.target.value)}
                placeholder="Yeni klasör adı (isteğe bağlı)"
                className={`w-full px-3 py-2 text-xs rounded-xl border focus:outline-none ${
                  karanlik ? 'bg-[#12151C] border-slate-700 text-white' : 'bg-white border-slate-200'
                }`}
              />
              <p className={`text-2xs leading-relaxed ${karanlik ? 'text-slate-500' : 'text-slate-400'}`}>
                Yeni klasör adı yazarsanız klasör oluşturulur ve makale ona eklenir.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setProfilMakaleHedef(null)}
                disabled={profilMakaleKaydediliyor}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition disabled:opacity-50 ${
                  karanlik ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={makaleProfileKaydet}
                disabled={profilMakaleKaydediliyor}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-50 transition"
              >
                {profilMakaleKaydediliyor ? 'Kaydediliyor...' : 'Profile ekle'}
              </button>
            </div>
          </div>
        </div>
      )}

      <GunlukOkumaModulu
        acik={gunlukOkumaAcik}
        kapat={() => setGunlukOkumaAcik(false)}
        koyuTema={karanlik}
        kullanici={kullanici}
        supabase={supabase}
      />

      <ProfilMerkeziModal
        acik={profilMerkeziAcik}
        kapat={() => setProfilMerkeziAcik(false)}
        supabase={supabase}
        kullanici={kullanici}
        profil={kullaniciProfil}
        setProfil={setKullaniciProfil}
        kayitlar={Object.values(kayitlarMap).filter((k) => k.kayitli)}
        alintilar={alintilar}
        setAlintilar={setAlintilar}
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
        haberiAc={(h) => {
          // Haber detayından geri dönüldüğünde Profil Merkezi açık ve aynı konumda kalsın.
          profilHaberGecisiRef.current = kullanici?.id || 'profil-merkezi';
          haberiAc(h, 'analiz');
        }}
        haberUstte={Boolean(detay)}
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
        gelenTakipIstekleri={gelenTakipIstekleri}
        takipIstekleriniYonet={takipIstekYonet}
        uzmanTakipDegistir={uzmanTakipDegistir}
        serhYayindanKaldir={serhYayindanKaldir}
      />
      <footer className={`border-t px-4 py-5 text-center text-xs ${karanlik ? 'border-slate-800 text-slate-500' : 'border-slate-200 text-slate-500'}`}>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          <Link href="/kvkk" className="underline underline-offset-2 hover:text-[var(--p-ink)]">KVKK Aydınlatma Metni</Link>
          <Link href="/gizlilik" className="underline underline-offset-2 hover:text-[var(--p-ink)]">Gizlilik Politikası</Link>
          <Link href="/kullanim-kosullari" className="underline underline-offset-2 hover:text-[var(--p-ink)]">Kullanım Koşulları</Link>
        </div>
        <p className="mt-2">© {new Date().getFullYear()} Perspektif365</p>
      </footer>
    </div>
  );
}
