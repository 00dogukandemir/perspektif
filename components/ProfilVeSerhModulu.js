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
  Users,
  MessageSquare,
  Award,
  EyeOff,
} from 'lucide-react';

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

  const inputClass = `w-full px-3 py-2 text-xs border rounded-xl focus:outline-none ${
    koyuTema
      ? 'bg-[#12151C] border-slate-700 text-white focus:border-amber-400'
      : 'bg-white border-slate-200 text-slate-900 focus:border-slate-900'
  }`;

  return (
    <div className="space-y-3 pt-1">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block text-[11px] font-semibold text-slate-400 mb-1">Meslek / Rol</label>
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
          <label className="block text-[11px] font-semibold text-slate-400 mb-1">Unvan / Derece</label>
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
        <label className="block text-[11px] font-semibold text-slate-400 mb-1">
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
          <span className="text-[10px] text-slate-500">{uzmanliklar.length}/4</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {UZMANLIK_ETIKETLERI.map((etiket) => {
            const secili = uzmanliklar.includes(etiket);
            return (
              <button
                key={etiket}
                type="button"
                onClick={() => etiketDegistir(etiket)}
                className={`text-[10.5px] px-2.5 py-1 rounded-lg font-semibold border transition ${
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

export function KullaniciProfilModal({
  acik,
  kapat,
  supabase,
  hedefUserId,
  mevcutKullanici,
  takipEdilenIdler = [],
  takipSayilari = {},
  uzmanTakipDegistir,
  haberiAc,
  serhKaldir,
  koyuTema = true,
}) {
  const [profilBilgi, setProfilBilgi] = useState(null);
  const [serhler, setSerhler] = useState([]);
  const [yorumlar, setYorumlar] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(false);

  useEffect(() => {
    if (!acik || !hedefUserId) return;
    let iptal = false;

    async function profilDetayYukle() {
      setYukleniyor(true);
      try {
        const [{ data: pData }, { data: sData }, { data: yData }] =
          await Promise.all([
            supabase.from('profiller').select('*').eq('id', hedefUserId).maybeSingle(),
            supabase
              .from('kullanici_kayitlari')
              .select('id, haber_id, kisisel_not, alinti_metni, yazar_adi, yazar_unvan, updated_at, haberler(id, baslik, kategori, net_bilgi, created_at)')
              .eq('user_id', hedefUserId)
              .eq('herkese_acik', true)
              .order('updated_at', { ascending: false })
              .limit(15),
            supabase
              .from('haber_yorumlari')
              .select('id, haber_id, yorum, yazar_adi, created_at, haberler(id, baslik, kategori, net_bilgi, created_at)')
              .eq('user_id', hedefUserId)
              .order('created_at', { ascending: false })
              .limit(15),
          ]);

        if (iptal) return;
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
      } catch (e) {
        console.error(e);
      }
      if (!iptal) setYukleniyor(false);
    }

    profilDetayYukle();
    return () => {
      iptal = true;
    };
  }, [acik, hedefUserId]);

  if (!acik || !hedefUserId) return null;

  const takipEdiyor = takipEdilenIdler.includes(hedefUserId);
  const takipciSayisi = takipSayilari[hedefUserId] || 0;
  const kendisiMi = mevcutKullanici?.id === hedefUserId;
  const akademisyen = akademisyenMiKontrol(profilBilgi);

  return (
    <div
      onClick={kapat}
      className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl max-h-[88vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${
          koyuTema
            ? 'bg-[#141820] border-slate-800 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div
          className={`px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0 ${
            koyuTema ? 'bg-[#181C25] border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
            {akademisyen ? '🎓 AKADEMİSYEN & UZMAN PROFİLİ' : 'OKUYUCU PROFİLİ'}
          </span>
          <button
            onClick={kapat}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {yukleniyor ? (
            <div className="py-12 text-center text-xs text-slate-400">Profil bilgileri yükleniyor...</div>
          ) : (
            <>
              <div
                className={`p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  koyuTema ? 'bg-[#181C25] border-slate-800' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {profilBilgi?.unvan && (
                      <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-amber-400/20 text-amber-300 border border-amber-400/30">
                        {profilBilgi.unvan}
                      </span>
                    )}
                    <h3
                      style={{ fontFamily: 'Georgia, serif' }}
                      className="text-xl font-bold"
                    >
                      {profilBilgi?.ad_soyad}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    {profilBilgi?.meslek && (
                      <span className="inline-flex items-center gap-1">
                        <GraduationCap className="w-3.5 h-3.5 text-amber-400" />
                        <span>{profilBilgi.meslek}</span>
                      </span>
                    )}
                    {profilBilgi?.kurum && (
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-blue-400" />
                        <span>{profilBilgi.kurum}</span>
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-300">
                      <Users className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{takipciSayisi} Takipçi</span>
                    </span>
                  </div>

                  {Array.isArray(profilBilgi?.uzmanlik_alanlari) &&
                    profilBilgi.uzmanlik_alanlari.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1.5">
                        {profilBilgi.uzmanlik_alanlari.map((u) => (
                          <span
                            key={u}
                            className={`text-[10.5px] font-semibold px-2 py-0.5 rounded-md ${
                              koyuTema
                                ? 'bg-slate-800 text-slate-300'
                                : 'bg-white border border-slate-200 text-slate-700'
                            }`}
                          >
                            #{u}
                          </span>
                        ))}
                      </div>
                    )}
                </div>

                {!kendisiMi && (
                  <button
                    type="button"
                    onClick={() => {
                      uzmanTakipDegistir(hedefUserId);
                    }}
                    className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 transition ${
                      takipEdiyor
                        ? 'bg-slate-800 text-slate-200 border border-slate-700 hover:bg-rose-500/20 hover:text-rose-300'
                        : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                    }`}
                  >
                    {takipEdiyor ? '✓ Takip Ediliyor' : '+ Takip Et'}
                  </button>
                )}
              </div>

              {serhler.length > 0 && (
                <div className="space-y-3">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5" />
                    <span>YAYINLANAN UZMAN ŞERHLERİ ({serhler.length})</span>
                  </span>
                  <div className="space-y-2.5">
                    {serhler.map((s) => (
                      <div
                        key={s.id}
                        onClick={() => {
                          if (s.haberler) {
                            kapat();
                            haberiAc(s.haberler);
                          }
                        }}
                        className={`p-4 rounded-xl border cursor-pointer transition space-y-2 ${
                          koyuTema
                            ? 'bg-[#181C25] border-slate-800 hover:border-amber-400/50'
                            : 'bg-amber-50/40 border-amber-200 hover:border-amber-400'
                        }`}
                      >
                        {s.haberler?.baslik && (
                          <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-blue-400">
                            <span className="truncate">{s.haberler.baslik}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </div>
                        )}
                        {s.alinti_metni && (
                          <blockquote className="border-l-2 border-amber-400 pl-3 text-xs italic opacity-85">
                            "{s.alinti_metni}"
                          </blockquote>
                        )}
                        <p className="text-xs leading-relaxed">                        {s.kisisel_not}
                      </p>
                        {kendisiMi && serhKaldir && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              serhKaldir(s);
                            }}
                            className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-rose-400 hover:text-rose-300"
                          >
                            <EyeOff className="w-3 h-3" />
                            <span>Yayından kaldır</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <span className="text-[11px] font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>SON DEĞERLENDİRMELERİ ({yorumlar.length})</span>
                </span>
                {yorumlar.length === 0 ? (
                  <p className="text-xs text-slate-500">Henüz kamuya açık yorumu bulunmuyor.</p>
                ) : (
                  <div className="space-y-2">
                    {yorumlar.map((y) => (
                      <div
                        key={y.id}
                        onClick={() => {
                          if (y.haberler) {
                            kapat();
                            haberiAc(y.haberler);
                          }
                        }}
                        className={`p-3.5 rounded-xl border cursor-pointer transition space-y-1 ${
                          koyuTema
                            ? 'bg-[#181C25] border-slate-800 hover:border-slate-700'
                            : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {y.haberler?.baslik && (
                          <span className="text-[11px] font-bold text-slate-400 block truncate">
                            Haber: {y.haberler.baslik}
                          </span>
                        )}
                        <p className="text-xs leading-relaxed">{y.yorum}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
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
  setKayitlar,
  haberler = [],
  haberiAc,
  dosyaSentezCalistir,
  sentezYukleniyor,
  sentezSonucu,
  takipEdilenIdler = [],
  takipSayilari = {},
  uzmanTakipDegistir,
  serhYayindanKaldir,
  koyuTema = true,
}) {
  const [sekme, setSekme] = useState('dosyam');
  const [seciliKlasor, setSeciliKlasor] = useState('Tümü');
  const [adSoyad, setAdSoyad] = useState('');
  const [meslek, setMeslek] = useState('');
  const [unvan, setUnvan] = useState('');
  const [kurum, setKurum] = useState('');
  const [uzmanliklar, setUzmanliklar] = useState([]);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [durumMesaj, setDurumMesaj] = useState('');
  const [takipVerisi, setTakipVerisi] = useState(null);
  const [takipYukleniyor, setTakipYukleniyor] = useState(false);
  const [testDurumu, setTestDurumu] = useState('');
  const [testGonderiliyor, setTestGonderiliyor] = useState(false);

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

  async function testBildirimiGonder() {
    setTestGonderiliyor(true);
    setTestDurumu('');
    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      if (!token) {
        setTestDurumu('Oturum bulunamadı; çıkıp yeniden giriş yapın.');
        return;
      }

      const res = await fetch('/api/takip/bildirim/test', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const veri = await res.json().catch(() => ({}));

      if (veri.gonderilen > 0) {
        setTestDurumu(`Test bildirimi ${veri.gonderilen} cihaza gönderildi. Gelmediyse cihazın bildirim iznini kontrol edin.`);
      } else {
        const ilkHata = (veri.hatalar || [])[0];
        setTestDurumu(
          veri.hata ||
            (ilkHata
              ? `Gönderilemedi (HTTP ${ilkHata.kod || '?'}): ${ilkHata.mesaj}`
              : 'Test bildirimi gönderilemedi.')
        );
      }
    } catch (err) {
      setTestDurumu(`Test gönderilemedi: ${err.message}`);
    } finally {
      setTestGonderiliyor(false);
    }
  }

  async function profilKaydet(e) {
    e.preventDefault();
    setKaydediliyor(true);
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
      updated_at: new Date().toISOString(),
    };
    const { error } = await supabase.from('profiller').upsert(guncel);
    setKaydediliyor(false);
    if (!error) {
      setProfil(guncel);
      setDurumMesaj('Akademik kimliğiniz güncellendi.');
      setTimeout(() => setDurumMesaj(''), 3000);
    }
  }

  async function kayitSil(haberId) {
    await supabase
      .from('kullanici_kayitlari')
      .update({ kayitli: false })
      .eq('user_id', kullanici.id)
      .eq('haber_id', haberId);
    setKayitlar((prev) => prev.filter((x) => x.haber_id !== haberId));
  }

  return (
    <div
      onClick={kapat}
      className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-3xl max-h-[90vh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${
          koyuTema
            ? 'bg-[#141820] border-slate-800 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        <div
          className={`px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0 ${
            koyuTema ? 'bg-[#181C25] border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSekme('dosyam')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                sekme === 'dosyam'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Araştırma Dosyam ({kayitlar.length})
            </button>
            <button
              type="button"
              onClick={() => setSekme('kimlik')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                sekme === 'kimlik'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Akademik Kimlik & Uzmanlık
            </button>
            <button
              type="button"
              onClick={() => setSekme('takipler')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                sekme === 'takipler'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Takip Ettiklerim ({takipEdilenIdler.length})
            </button>
          </div>
          <button
            onClick={kapat}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {sekme === 'dosyam' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {klasorler.map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setSeciliKlasor(k)}
                      className={`text-xs px-2.5 py-1 rounded-lg font-semibold transition ${
                        seciliKlasor === k
                          ? 'bg-blue-600 text-white'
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
                        className={`p-4 rounded-xl border flex items-start justify-between gap-3 ${
                          koyuTema
                            ? 'bg-[#181C25] border-slate-800'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div
                          onClick={() => {
                            kapat();
                            haberiAc(h);
                          }}
                          className="cursor-pointer space-y-1 flex-1"
                        >
                          <div className="flex items-center gap-2 text-[10.5px] text-slate-400">
                            <span className="font-bold text-blue-400">{k.klasor || 'Genel'}</span>
                            <span>•</span>
                            <span>{h.kategori}</span>
                            {k.herkese_acik && (
                              <span className="text-amber-400 font-bold">• 🎓 Yayınlanmış Şerh</span>
                            )}
                          </div>
                          <h4 style={{ fontFamily: 'Georgia, serif' }} className="text-sm font-bold">
                            {h.baslik}
                          </h4>
                          {k.kisisel_not && (
                            <p className="text-xs italic text-slate-400 line-clamp-2">
                              Not: {k.kisisel_not}
                            </p>
                          )}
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
          ) : sekme === 'kimlik' ? (
            <form onSubmit={profilKaydet} className="space-y-4">
              {durumMesaj && (
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  <span>{durumMesaj}</span>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">Ad Soyad</label>
                <input
                  type="text"
                  required
                  value={adSoyad}
                  onChange={(e) => setAdSoyad(e.target.value)}
                  className={`w-full px-3 py-2 text-xs border rounded-xl focus:outline-none ${
                    koyuTema
                      ? 'bg-[#12151C] border-slate-700 text-white'
                      : 'bg-white border-slate-200 text-slate-900'
                  }`}
                />
              </div>

              <AkademikKimlikFormu
                meslek={meslek}
                setMeslek={setMeslek}
                unvan={unvan}
                setUnvan={setUnvan}
                kurum={kurum}
                setKurum={setKurum}
                uzmanliklar={uzmanliklar}
                setUzmanliklar={setUzmanliklar}
                koyuTema={koyuTema}
              />

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={kaydediliyor}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-50 transition"
                >
                  {kaydediliyor ? 'Kaydediliyor...' : 'Bilgileri Kaydet'}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-6">
              <div
                className={`rounded-2xl border p-4 space-y-3 ${
                  koyuTema ? 'bg-[#181C25] border-slate-800' : 'bg-amber-50/60 border-amber-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-amber-400" />
                  <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
                    TAKİP ETTİĞİM KİŞİLER ({takipEdilenler.length})
                  </span>
                </div>

                {takipVerisi?.beniTakipEdenler && (
                  <div className="space-y-2">
                    <p className="text-[10.5px] text-slate-400 leading-relaxed">
                      Sizi {takipVerisi.beniTakipEdenler.kisi} kişi takip ediyor ·
                      bildirimi açık cihaz: {takipVerisi.beniTakipEdenler.abonelik}
                      {!
                        takipVerisi.beniTakipEdenler.vapidHazir &&
                        ' · ⚠️ Bildirim altyapısı (VAPID) yapılandırılmamış'
                      }
                    </p>
                    <button
                      type="button"
                      onClick={testBildirimiGonder}
                      disabled={testGonderiliyor}
                      className="text-[10.5px] font-semibold px-2.5 py-1.5 rounded-lg border border-amber-500/40 text-amber-300 hover:bg-amber-500/10 disabled:opacity-50"
                    >
                      {testGonderiliyor ? 'Gönderiliyor...' : 'Bu cihaza test bildirimi gönder'}
                    </button>
                    {testDurumu && (
                      <p className="text-[10.5px] text-slate-300 leading-relaxed">{testDurumu}</p>
                    )}
                  </div>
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
                          <p className="text-[10.5px] text-slate-400 truncate">
                            {[k.unvan, k.kurum].filter(Boolean).join(' • ') || 'Okuyucu'}
                            {' • '}
                            {takipSayilari[k.id] || 0} takipçi
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => uzmanTakipDegistir?.(k.id)}
                          className="shrink-0 px-2 py-1 rounded-lg text-[10.5px] font-bold border border-slate-700 text-slate-300 hover:border-rose-400/60 hover:text-rose-300 transition"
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
                  <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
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
                            kapat();
                            haberiAc(s.haberler);
                          }
                        }}
                        className={`p-3.5 rounded-xl border cursor-pointer transition space-y-1.5 ${
                          koyuTema
                            ? 'bg-[#181C25] border-slate-800 hover:border-slate-700'
                            : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-amber-400 truncate">
                            {s.yazar_adi || 'Uzman'}
                            {s.yazar_unvan ? ` · ${s.yazar_unvan}` : ''}
                          </span>
                          <span className="text-[10px] text-slate-500 shrink-0">
                            {tarihKisa(s.updated_at)}
                          </span>
                        </div>
                        {s.haberler?.baslik && (
                          <p className="text-[11px] font-semibold text-blue-400 truncate">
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
