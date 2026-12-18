'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Loader2,
  Megaphone,
  Search,
  ShieldCheck,
  UserCog,
  X,
  Trash2,
  Ban,
  MessageSquare,
} from 'lucide-react';
import { supabase, supabaseYapilandirildi } from '../../lib/supabase';

const SERIF = { fontFamily: 'Georgia, "Times New Roman", Times, serif' };

const ROL_ADI = { okuyucu: 'Okuyucu', uzman: 'Uzman', admin: 'Yönetici' };

function tarihYaz(deger) {
  if (!deger) return '—';
  const d = new Date(deger);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function YonetimSayfasi() {
  const [durum, setDurum] = useState('yukleniyor'); // yukleniyor | yok | yetkisiz | hazir
  const [hata, setHata] = useState('');
  const [veri, setVeri] = useState(null);
  const [arama, setArama] = useState('');
  const [duyuru, setDuyuru] = useState('');
  const [duyuruKaydediliyor, setDuyuruKaydediliyor] = useState(false);
  const [islemdeId, setIslemdeId] = useState('');
  const [banSuresi, setBanSuresi] = useState('168h');
  const [bilgi, setBilgi] = useState('');
  const [kaynakDurumu, setKaynakDurumu] = useState(null);
  const [kaynakYukleniyor, setKaynakYukleniyor] = useState(false);
  const [oneriler, setOneriler] = useState([]);
  const [duzeltmeler, setDuzeltmeler] = useState([]);
  const [oneriYukleniyor, setOneriYukleniyor] = useState(false);

  useEffect(() => {
    let iptal = false;

    (async () => {
      if (!supabaseYapilandirildi) {
        if (!iptal) setDurum('yok');
        return;
      }

      const {
        data: { session },
      } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) {
        if (!iptal) setDurum('yetkisiz');
        return;
      }

      try {
        const res = await fetch('/api/yonetim', {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || 'Yönetim verisi okunamadı.');
        if (iptal) return;
        setVeri(json);
        setDuyuru(json.duyuru || '');
        setDurum('hazir');
      } catch (err) {
        if (!iptal) {
          setHata(err.message);
          setDurum('yetkisiz');
        }
      }
    })();

    return () => {
      iptal = true;
    };
  }, []);

  async function tokenAl() {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session?.access_token || '';
  }

  async function guncelle(govde, basariMesaji) {
    const token = await tokenAl();
    const res = await fetch('/api/yonetim', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(govde),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error || 'Güncelleme yapılamadı.');
    return { json, mesaj: basariMesaji };
  }

  async function profilGuncelle(profil, alan, deger) {
    setIslemdeId(profil.id);
    setHata('');
    try {
      const { json, mesaj } = await guncelle(
        { id: profil.id, [alan]: deger },
        deger === false ? 'Onay kaldırıldı.' : 'Kayıt güncellendi.'
      );
      setVeri((onceki) => {
        if (!onceki) return onceki;
        const liste = onceki.profiller.map((p) => (p.id === profil.id ? { ...p, ...json.profil } : p));
        return {
          ...onceki,
          profiller: liste,
          istatistik: {
            ...onceki.istatistik,
            onayli: liste.filter((p) => p.onayli).length,
            bekleyen: liste.filter((p) => !p.onayli && p.meslek === 'Akademisyen').length,
          },
        };
      });
      setBilgi(mesaj);
      setTimeout(() => setBilgi(''), 2500);
    } catch (err) {
      setHata(err.message);
    }
    setIslemdeId('');
  }

  async function moderasyonIslemi(profil, action) {
    if (action === 'ban' && typeof window !== 'undefined' && !window.confirm(`${profil.ad_soyad || profil.email} hesabını seçilen süre boyunca engellemek istiyor musunuz?`)) return;
    if (action === 'unban' && typeof window !== 'undefined' && !window.confirm('Bu hesabın engelini kaldırmak istiyor musunuz?')) return;
    const reason = action === 'ban' && typeof window !== 'undefined' ? (window.prompt('Engelleme gerekçesi (isteğe bağlı):', '') || '') : '';
    setIslemdeId(profil.id);
    setHata('');
    try {
      const govde = action === 'yorum_engeli'
        ? { id: profil.id, action, enabled: !profil.yorum_engelli }
        : { id: profil.id, action, duration: banSuresi, reason };
      const { json } = await guncelle(govde, '');
      setVeri((onceki) => ({ ...onceki, profiller: onceki.profiller.map((p) => p.id === profil.id ? { ...p, ...json.profil } : p) }));
      setBilgi(action === 'yorum_engeli'
        ? (json.profil.yorum_engelli ? 'Yorum yazma kısıtlandı.' : 'Yorum yazma izni açıldı.')
        : action === 'ban' ? 'Hesap engellendi.' : 'Hesap engeli kaldırıldı.');
      setTimeout(() => setBilgi(''), 3000);
    } catch (err) {
      setHata(err.message);
    }
    setIslemdeId('');
  }

  async function kullaniciSil(profil) {
    if (typeof window !== 'undefined' && !window.confirm(`${profil.ad_soyad || profil.email} hesabı ve hesaba bağlı veriler kalıcı olarak silinecek. Bu işlem geri alınamaz. Devam edilsin mi?`)) return;
    setIslemdeId(profil.id);
    setHata('');
    try {
      const token = await tokenAl();
      const res = await fetch('/api/yonetim', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ userId: profil.id }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Kullanıcı silinemedi.');
      setVeri((onceki) => ({
        ...onceki,
        profiller: onceki.profiller.filter((p) => p.id !== profil.id),
        istatistik: { ...onceki.istatistik, profil: Math.max(0, (onceki.istatistik?.profil || 1) - 1) },
      }));
      setBilgi('Kullanıcı hesabı ve ilişkili verileri silindi.');
      setTimeout(() => setBilgi(''), 3000);
    } catch (err) {
      setHata(err.message);
    }
    setIslemdeId('');
  }

  async function haberSil(haberId) {
    if (typeof window !== 'undefined' && !window.confirm('Bu haberi silmek istediğinizden emin misiniz?')) return;
    setHata('');
    try {
      const token = await tokenAl();
      const res = await fetch('/api/yonetim', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ haberId }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Haber silinemedi.');
      setVeri((onceki) =>
        onceki
          ? { ...onceki, enCokOkunan: (onceki.enCokOkunan || []).filter((h) => h.id !== haberId) }
          : onceki
      );
      setBilgi('Haber silindi.');
      setTimeout(() => setBilgi(''), 2500);
    } catch (err) {
      setHata(err.message);
    }
  }

  async function duyuruKaydet() {
    setDuyuruKaydediliyor(true);
    setHata('');
    try {
      const { mesaj } = await guncelle({ duyuru }, 'Duyuru güncellendi.');
      setBilgi(mesaj);
      setTimeout(() => setBilgi(''), 2500);
    } catch (err) {
      setHata(err.message);
    }
    setDuyuruKaydediliyor(false);
  }

  async function kaynakDurumuYukle() {
    setKaynakYukleniyor(true);
    setHata('');
    try {
      const token = await tokenAl();
      const res = await fetch('/api/kaynak-durumu', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Kaynak durumu okunamadı.');
      setKaynakDurumu(json.kaynaklar || []);
    } catch (err) {
      setHata(err.message);
    }
    setKaynakYukleniyor(false);
  }

  async function onerileriYukle() {
    setOneriYukleniyor(true);
    setHata('');
    try {
      const token = await tokenAl();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user?.id) throw new Error('Giriş gerekli.');
      const [o, d] = await Promise.all([
        supabase.from('kaynak_onerileri').select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from('haber_duzeltme_onerileri').select('*').order('created_at', { ascending: false }).limit(50),
      ]);
      if (o.error) throw o.error;
      if (d.error) throw d.error;
      setOneriler(o.data || []);
      setDuzeltmeler(d.data || []);
    } catch (err) {
      setHata(err.message);
    }
    setOneriYukleniyor(false);
  }

  const liste = useMemo(() => {
    const kaynak = veri?.profiller || [];
    const q = arama.trim().toLocaleLowerCase('tr-TR');
    if (!q) return kaynak;
    return kaynak.filter((p) =>
      `${p.ad_soyad || ''} ${p.email || ''} ${p.provider || ''} ${p.unvan || ''} ${p.kurum || ''} ${p.meslek || ''}`
        .toLocaleLowerCase('tr-TR')
        .includes(q)
    );
  }, [veri, arama]);

  const icerik = (() => {
    if (durum === 'yukleniyor') {
      return (
        <div className="flex items-center gap-2 text-sm text-[var(--p-ink-soft)]">
          <Loader2 className="h-4 w-4 animate-spin" /> Yükleniyor...
        </div>
      );
    }

    if (durum === 'yok') {
      return (
        <p className="text-sm text-[var(--p-ink-soft)]">
          Supabase bağlantısı yapılandırılmamış. Yönetim paneli için Supabase anahtarları gerekir.
        </p>
      );
    }

    if (durum === 'yetkisiz') {
      return (
        <div className="space-y-2">
          <p className="text-sm text-[var(--p-ink)]">
            {hata || 'Bu alan yalnızca yöneticilere açıktır.'}
          </p>
          <p className="text-xs text-[var(--p-ink-soft)]">
            Yönetici hesabıyla giriş yapın. İlk yöneticiyi atamak için supabase/yonetim.sql
            dosyasındaki e-posta satırını kullanın.
          </p>
        </div>
      );
    }

    const ist = veri?.istatistik || {};
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {[
            { ad: 'Profil', deger: ist.profil },
            { ad: 'Onaylı uzman', deger: ist.onayli },
            { ad: 'Onay bekleyen', deger: ist.bekleyen },
            { ad: 'Yayında şerh', deger: ist.serh },
            { ad: 'Değerlendirme', deger: ist.yorum },
          ].map((k) => (
            <div
              key={k.ad}
              className="rounded-xl border border-[var(--p-line)] bg-[var(--p-surface)] px-3 py-2.5"
            >
              <div className="text-2xs font-bold uppercase tracking-wider text-[var(--p-ink-soft)]">
                {k.ad}
              </div>
              <div className="mt-0.5 text-lg font-bold">{k.deger ?? 0}</div>
            </div>
          ))}
        </div>

        <section className="space-y-2 rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-4">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[var(--p-ink-soft)]">
            <Megaphone className="h-3.5 w-3.5" /> Site duyurusu
          </div>
          <p className="text-xs text-[var(--p-ink-soft)]">
            Bu metin ana sayfanın üstünde ince bir şerit olarak görünür. Boş bırakırsanız şerit kapanır.
          </p>
          <textarea
            rows={2}
            maxLength={280}
            value={duyuru}
            onChange={(e) => setDuyuru(e.target.value)}
            placeholder="Örn: Yeni haftalık dosya Pazar 19:00'da yayında."
            className="w-full rounded-xl border border-[var(--p-line)] bg-[var(--p-surface-2)] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400/40"
          />
          <div className="flex items-center justify-between">
            <span className="text-2xs text-[var(--p-ink-soft)]">{duyuru.length}/280</span>
            <button
              type="button"
              onClick={duyuruKaydet}
              disabled={duyuruKaydediliyor}
              className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-50"
            >
              {duyuruKaydediliyor ? 'Kaydediliyor...' : 'Duyuruyu Kaydet'}
            </button>
          </div>
        </section>

        <section className="space-y-3">
          <h2 style={SERIF} className="text-base font-bold">
            En çok okunan haberler
          </h2>
          <div className="overflow-hidden rounded-2xl border border-[var(--p-line)]">
            {(veri?.enCokOkunan || []).length === 0 ? (
              <p className="bg-[var(--p-surface)] px-4 py-6 text-center text-xs text-[var(--p-ink-soft)]">
                Henüz okunma verisi yok.
              </p>
            ) : (
              (veri?.enCokOkunan || []).map((h) => (
                <div
                  key={h.id}
                  className="flex items-center justify-between gap-3 border-b border-[var(--p-line)] bg-[var(--p-surface)] px-4 py-3 last:border-b-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">{h.baslik}</p>
                    <p className="text-2xs text-[var(--p-ink-soft)]">{h.kategori || 'Analiz'}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs font-bold text-amber-600">
                      {h.okunma_sayisi ?? 0} okunma
                    </span>
                    <button
                      type="button"
                      onClick={() => haberSil(h.id)}
                      aria-label="Haberi sil"
                      className="rounded-lg border border-[var(--p-line)] p-1.5 text-rose-500 transition hover:bg-rose-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="space-y-3">
          <h2 style={SERIF} className="text-base font-bold">
            Konu dağılımı (en çok okunanlar)
          </h2>
          <div className="overflow-hidden rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)] p-4">
            {(() => {
              const sayac = new Map();
              (veri?.enCokOkunan || []).forEach((h) => {
                const k = h.kategori || 'Analiz';
                sayac.set(k, (sayac.get(k) || 0) + (h.okunma_sayisi || 1));
              });
              const liste = Array.from(sayac.entries()).sort((a, b) => b[1] - a[1]);
              if (liste.length === 0) {
                return <p className="text-xs text-[var(--p-ink-soft)]">Veri yok.</p>;
              }
              const toplam = liste.reduce((t, x) => t + x[1], 0) || 1;
              return (
                <div className="space-y-2">
                  {liste.map(([konu, sayi]) => (
                    <div key={konu} className="flex items-center gap-2 text-xs">
                      <span className="w-32 truncate font-semibold">{konu}</span>
                      <div className="h-2 flex-1 rounded-full bg-[var(--p-surface-2)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-amber-500"
                          style={{ width: `${Math.round((sayi / toplam) * 100)}%` }}
                        />
                      </div>
                      <span className="w-10 text-right text-2xs text-[var(--p-ink-soft)]">{sayi}</span>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 style={SERIF} className="text-base font-bold">
              RSS kaynak durumu
            </h2>
            <button
              type="button"
              onClick={kaynakDurumuYukle}
              disabled={kaynakYukleniyor}
              className="rounded-xl border border-[var(--p-line)] px-3 py-1.5 text-xs font-bold transition hover:bg-slate-500/10 disabled:opacity-50"
            >
              {kaynakYukleniyor ? 'Kontrol ediliyor...' : 'Kaynakları Kontrol Et'}
            </button>
          </div>
          <div className="overflow-hidden rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)]">
            {!kaynakDurumu ? (
              <p className="px-4 py-6 text-center text-xs text-[var(--p-ink-soft)]">
                Kaynak durumu henüz kontrol edilmedi.
              </p>
            ) : (
              kaynakDurumu.map((k) => (
                <div
                  key={k.url}
                  className="flex items-center justify-between gap-3 border-b border-[var(--p-line)] px-4 py-3 last:border-b-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">{k.ad}</p>
                    <p className="text-2xs text-[var(--p-ink-soft)] truncate">{k.url}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    {k.durum === 'ok' ? (
                      <span className="text-xs font-bold text-emerald-600">OK · {k.kayitSayisi} kayıt</span>
                    ) : (
                      <span className="text-xs font-bold text-rose-600">Hata: {k.hata}</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 style={SERIF} className="text-base font-bold">
              Kullanıcı önerileri
            </h2>
            <button
              type="button"
              onClick={onerileriYukle}
              disabled={oneriYukleniyor}
              className="rounded-xl border border-[var(--p-line)] px-3 py-1.5 text-xs font-bold transition hover:bg-slate-500/10 disabled:opacity-50"
            >
              {oneriYukleniyor ? 'Yükleniyor...' : 'Önerileri Yükle'}
            </button>
          </div>
          <div className="overflow-hidden rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)]">
            {oneriler.length === 0 && duzeltmeler.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-[var(--p-ink-soft)]">
                Öneri listesi henüz yüklenmedi veya boş.
              </p>
            ) : (
              <>
                {oneriler.map((o) => (
                  <div key={o.id} className="border-b border-[var(--p-line)] px-4 py-3 last:border-b-0">
                    <p className="text-sm font-bold">Kaynak: {o.ad || o.url}</p>
                    <p className="text-xs text-[var(--p-ink-soft)]">{o.url}</p>
                    {o.kategori && <p className="text-xs text-[var(--p-ink-soft)]">Kategori: {o.kategori}</p>}
                  </div>
                ))}
                {duzeltmeler.map((d) => (
                  <div key={d.id} className="border-b border-[var(--p-line)] px-4 py-3 last:border-b-0">
                    <p className="text-sm font-bold">Düzeltme: {d.alan}</p>
                    <p className="text-xs text-[var(--p-ink-soft)]">{d.onerilen_metin}</p>
                  </div>
                ))}
              </>
            )}
          </div>
        </section>

        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 style={SERIF} className="text-base font-bold">
              Kullanıcılar ve moderasyon
            </h2>
            <div className="flex items-center gap-2 rounded-xl border border-[var(--p-line)] bg-[var(--p-surface)] px-2.5 py-1.5">
              <Search className="h-3.5 w-3.5 text-[var(--p-ink-soft)]" />
              <select value={banSuresi} onChange={(e) => setBanSuresi(e.target.value)} aria-label="Hesap engel süresi" className="max-w-24 bg-transparent text-2xs focus:outline-none">
                <option value="24h">24 saat</option>
                <option value="168h">7 gün</option>
                <option value="720h">30 gün</option>
                <option value="876000h">Kalıcı</option>
              </select>
              <input
                type="search"
                value={arama}
                onChange={(e) => setArama(e.target.value)}
                placeholder="İsim, e-posta veya sağlayıcı ara..."
                className="w-48 bg-transparent text-xs focus:outline-none"
              />
              {arama && (
                <button type="button" onClick={() => setArama('')} aria-label="Aramayı temizle">
                  <X className="h-3.5 w-3.5 text-[var(--p-ink-soft)]" />
                </button>
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[var(--p-line)]">
            {liste.length === 0 ? (
              <p className="bg-[var(--p-surface)] px-4 py-6 text-center text-xs text-[var(--p-ink-soft)]">
                Eşleşen profil yok.
              </p>
            ) : (
              liste.map((p) => (
                <div key={p.id} className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--p-line)] bg-[var(--p-surface)] px-4 py-3 last:border-b-0">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold">{p.ad_soyad || 'İsimsiz'}</span>
                      {p.onayli && <BadgeCheck className="h-3.5 w-3.5 text-sky-500" />}
                      {p.rol === 'admin' && <span className="rounded bg-amber-400/15 px-1.5 py-0.5 text-2xs font-bold text-amber-600"><ShieldCheck className="inline h-3 w-3" /> Yönetici</span>}
                      {p.banli && <span className="rounded bg-rose-500/10 px-1.5 py-0.5 text-2xs font-bold text-rose-600">Engelli</span>}
                      {p.yorum_engelli && <span className="rounded bg-orange-500/10 px-1.5 py-0.5 text-2xs font-bold text-orange-600">Yorum kısıtlı</span>}
                      {p.profil_eksik && <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-2xs font-bold text-amber-600">Profil eksik</span>}
                      {!p.onayli && p.meslek === 'Akademisyen' && <span className="rounded bg-amber-400/15 px-1.5 py-0.5 text-2xs font-bold text-amber-600">Onay bekliyor</span>}
                    </div>
                    <p className="mt-0.5 break-all text-2xs text-[var(--p-ink-soft)]">{p.email || 'E-posta yok'} · {p.provider || 'Sağlayıcı bilinmiyor'} · {tarihYaz(p.created_at)}</p>
                    <p className="mt-0.5 text-2xs text-[var(--p-ink-soft)]">{[p.unvan, p.kurum, p.meslek].filter(Boolean).join(' • ') || 'Profil bilgisi yok'}</p>
                    {p.ban_sebebi && <p className="mt-1 text-2xs text-rose-500">Gerekçe: {p.ban_sebebi}</p>}
                  </div>
                  <div className="flex max-w-full flex-wrap items-center gap-1.5">
                    {p.onayli ? (
                      <button type="button" onClick={() => profilGuncelle(p, 'onayli', false)} disabled={islemdeId === p.id} className="rounded-lg border border-[var(--p-line)] px-2.5 py-1.5 text-2xs font-bold transition hover:bg-rose-500/10 hover:text-rose-500 disabled:opacity-50">Onayı Kaldır</button>
                    ) : p.meslek === 'Akademisyen' ? (
                      <button type="button" onClick={() => profilGuncelle(p, 'onayli', true)} disabled={islemdeId === p.id} className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1.5 text-2xs font-bold text-white transition hover:bg-sky-500 disabled:opacity-50"><Check className="h-3 w-3" /> Onayla</button>
                    ) : <span className="px-1 text-2xs text-[var(--p-ink-soft)]">Akademik kimlik yok</span>}
                    {p.rol === 'admin' ? (
                      <button type="button" onClick={() => profilGuncelle(p, 'rol', 'uzman')} disabled={islemdeId === p.id} className="rounded-lg border border-[var(--p-line)] px-2.5 py-1.5 text-2xs font-bold transition hover:bg-slate-500/10 disabled:opacity-50">Yetkiyi Al</button>
                    ) : (
                      <button type="button" onClick={() => profilGuncelle(p, 'rol', 'admin')} disabled={islemdeId === p.id} className="inline-flex items-center gap-1 rounded-lg border border-[var(--p-line)] px-2.5 py-1.5 text-2xs font-bold transition hover:bg-slate-500/10 disabled:opacity-50"><UserCog className="h-3 w-3" /> Yönetici Yap</button>
                    )}
                    {p.rol !== 'admin' && p.id !== veri?.currentUserId && (
                      <>
                        <button type="button" onClick={() => moderasyonIslemi(p, 'yorum_engeli')} disabled={islemdeId === p.id} className="inline-flex items-center gap-1 rounded-lg border border-[var(--p-line)] px-2 py-1.5 text-2xs font-bold hover:bg-orange-500/10 disabled:opacity-50"><MessageSquare className="h-3 w-3" /> {p.yorum_engelli ? 'Yorum iznini aç' : 'Yorumu engelle'}</button>
                        {p.banli ? (
                          <button type="button" onClick={() => moderasyonIslemi(p, 'unban')} disabled={islemdeId === p.id} className="rounded-lg border border-emerald-500/30 px-2 py-1.5 text-2xs font-bold text-emerald-600 disabled:opacity-50">Engeli kaldır</button>
                        ) : (
                          <button type="button" onClick={() => moderasyonIslemi(p, 'ban')} disabled={islemdeId === p.id} className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2 py-1.5 text-2xs font-bold text-rose-600 disabled:opacity-50"><Ban className="h-3 w-3" /> Hesabı engelle</button>
                        )}
                        <button type="button" onClick={() => kullaniciSil(p)} disabled={islemdeId === p.id} className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2 py-1.5 text-2xs font-bold text-rose-600 disabled:opacity-50"><Trash2 className="h-3 w-3" /> Sil</button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    );
  })();

  return (
    <div className="min-h-screen bg-[var(--p-bg)] text-[var(--p-ink)] antialiased">
      <header className="sticky top-0 z-30 border-b border-[var(--p-line)] bg-[var(--p-header)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-amber-500" />
            <span style={SERIF} className="text-base font-bold tracking-tight">
              PERSPEKTİF365 Yönetim
            </span>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--p-line)] px-3 py-1.5 text-xs font-bold transition hover:bg-slate-500/10"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Bültene Dön
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-4 px-4 py-6">
        {bilgi && (
          <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-semibold text-white shadow-2xl">
            <Check className="h-3.5 w-3.5 text-emerald-400" /> {bilgi}
          </div>
        )}
        {hata && durum === 'hazir' && (
          <div className="rounded-xl border border-rose-300 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-600">
            {hata}
          </div>
        )}

        <div className="rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface-2)] px-4 py-3 text-xs leading-relaxed text-[var(--p-ink-soft)]">
          Onaylı uzmanlar haberlerde uzman şerhi yayınlayabilir ve isimlerinin yanında mavi tik
          görünür. Onay vermek için kişinin akademik kimliğini kontrol edin.
        </div>

        {icerik}
      </main>
    </div>
  );
}
