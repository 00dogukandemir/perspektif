'use client';

import React, { useState, useEffect } from 'react';

export const MESLEK_SECENEKLERI = [
  'Akademisyen',
  'Öğrenci',
  'Kamu / Bürokrat',
  'Gazeteci / Analist',
  'Diplomat / Uluslararası Kuruluş',
  'Özel Sektör',
  'Diğer',
];

export const UNVAN_SECENEKLERI = [
  'Prof. Dr.',
  'Doç. Dr.',
  'Dr. Öğr. Üyesi',
  'Öğr. Gör.',
  'Arş. Gör.',
  'Doktora Öğrencisi',
  'Yüksek Lisans Öğrencisi',
  'Lisans Öğrencisi',
  'Uzman / Araştırmacı',
  'Belirtmek İstemiyorum',
];

export const UZMANLIK_ALANLARI = [
  'Türk Dış Politikası',
  'Ortadoğu',
  'Rusya & Avrasya',
  'Avrupa Birliği',
  'Balkanlar',
  'Asya-Pasifik',
  'ABD & Transatlantik',
  'Küresel Ekonomi',
  'Enerji Güvenliği',
  'Güvenlik & Savunma',
  'Uluslararası Hukuk',
];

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
  const uzmanlikDegistir = (alan) => {
    if (uzmanliklar.includes(alan)) {
      setUzmanliklar(uzmanliklar.filter((x) => x !== alan));
    } else if (uzmanliklar.length < 5) {
      setUzmanliklar([...uzmanliklar, alan]);
    }
  };

  const inputSinifi = koyuTema
    ? 'w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-amber-500'
    : 'w-full bg-white border border-stone-300 rounded-lg px-3 py-2 text-sm text-stone-900 focus:outline-none focus:border-amber-600';

  return (
    <div className="space-y-3 pt-2 border-t border-zinc-800/60">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium opacity-75 mb-1">Meslek</label>
          <select value={meslek} onChange={(e) => setMeslek(e.target.value)} className={inputSinifi}>
            <option value="">Seçiniz...</option>
            {MESLEK_SECENEKLERI.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium opacity-75 mb-1">Unvan</label>
          <select value={unvan} onChange={(e) => setUnvan(e.target.value)} className={inputSinifi}>
            <option value="">Seçiniz...</option>
            {UNVAN_SECENEKLERI.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium opacity-75 mb-1">Kurum / Üniversite (İsteğe bağlı)</label>
        <input
          type="text"
          value={kurum}
          onChange={(e) => setKurum(e.target.value)}
          placeholder="Örn: Kırklareli Üniversitesi, ODTÜ, Dışişleri..."
          className={inputSinifi}
        />
      </div>

      <div>
        <label className="block text-xs font-medium opacity-75 mb-1.5">
          Uzmanlık / Çalışma Alanları (En fazla 5 alan seçin)
        </label>
        <div className="flex flex-wrap gap-1.5">
          {UZMANLIK_ALANLARI.map((alan) => {
            const secili = uzmanliklar.includes(alan);
            return (
              <button
                key={alan}
                type="button"
                onClick={() => uzmanlikDegistir(alan)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition ${
                  secili
                    ? 'bg-amber-600 text-white shadow-sm'
                    : koyuTema
                    ? 'bg-zinc-800/90 text-zinc-300 hover:bg-zinc-700'
                    : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                }`}
              >
                {secili ? '✓ ' : '+ '}
                {alan}
              </button>
            );
          })}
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
  kayitlar,
  setKayitlar,
  haberler,
  haberiAc,
  dosyaSentezCalistir,
  sentezYukleniyor,
  sentezSonucu,
  koyuTema = true,
}) {
  const [aktifSekme, setAktifSekme] = useState('serhler'); // 'serhler' | 'dosyam' | 'kimlik'
  const [seciliKlasor, setSeciliKlasor] = useState('Tümü');
  const [takipEdilenler, setTakipEdilenler] = useState([]);
  const [takipciSayisi, setTakipciSayisi] = useState(0);
  const [uzmanListesi, setUzmanListesi] = useState([]);

  // Kimlik düzenleme state'leri
  const [meslek, setMeslek] = useState(profil?.meslek || '');
  const [unvan, setUnvan] = useState(profil?.unvan || '');
  const [kurum, setKurum] = useState(profil?.kurum || '');
  const [uzmanliklar, setUzmanliklar] = useState(profil?.uzmanlik_alanlari || []);
  const [biyografi, setBiyografi] = useState(profil?.biyografi || '');
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [mesaj, setMesaj] = useState('');

  useEffect(() => {
    if (profil) {
      setMeslek(profil.meslek || '');
      setUnvan(profil.unvan || '');
      setKurum(profil.kurum || '');
      setUzmanliklar(profil.uzmanlik_alanlari || []);
      setBiyografi(profil.biyografi || '');
    }
  }, [profil]);

  useEffect(() => {
    if (!acik || !kullanici || !supabase) return;

    async function agVerileriniCek() {
      const [{ data: takipData }, { count: takipciCount }, { data: tumUzmanlar }] = await Promise.all([
        supabase.from('takip_iliskileri').select('takip_edilen_id').eq('takip_eden_id', kullanici.id),
        supabase.from('takip_iliskileri').select('*', { count: 'exact', head: true }).eq('takip_edilen_id', kullanici.id),
        supabase
          .from('profiller')
          .select('id, ad_soyad, meslek, unvan, kurum, uzmanlik_alanlari')
          .neq('id', kullanici.id)
          .limit(30),
      ]);

      setTakipEdilenler((takipData || []).map((t) => t.takip_edilen_id));
      setTakipciSayisi(takipciCount || 0);
      setUzmanListesi(tumUzmanlar || []);
    }

    agVerileriniCek();
  }, [acik, kullanici, supabase]);

  if (!acik || !kullanici) return null;

  const herkeseAcikSerhler = (kayitlar || []).filter((k) => k.herkese_acik);
  const klasorler = ['Tümü', ...new Set((kayitlar || []).map((k) => k.klasor_adi || 'Genel'))];
  const filtrelenmisDosyam = (kayitlar || []).filter(
    (k) => seciliKlasor === 'Tümü' || (k.klasor_adi || 'Genel') === seciliKlasor
  );

  const kimlikKaydet = async (e) => {
    e.preventDefault();
    setKaydediliyor(true);
    setMesaj('');

    const guncelVeri = {
      meslek,
      unvan,
      kurum,
      uzmanlik_alanlari: uzmanliklar,
      biyografi,
    };

    const { error } = await supabase.from('profiller').update(guncelVeri).eq('id', kullanici.id);

    if (!error) {
      setProfil((prev) => ({ ...prev, ...guncelVeri }));
      setMesaj('Akademik ve mesleki kimlik bilgileriniz güncellendi.');
    } else {
      setMesaj('Güncelleme sırasında bir hata oluştu.');
    }
    setKaydediliyor(false);
  };

  const takipDegistir = async (hedefId) => {
    const takipEdiyorMu = takipEdilenler.includes(hedefId);
    if (takipEdiyorMu) {
      await supabase
        .from('takip_iliskileri')
        .delete()
        .eq('takip_eden_id', kullanici.id)
        .eq('takip_edilen_id', hedefId);
      setTakipEdilenler((prev) => prev.filter((id) => id !== hedefId));
    } else {
      await supabase
        .from('takip_iliskileri')
        .insert({ takip_eden_id: kullanici.id, takip_edilen_id: hedefId });
      setTakipEdilenler((prev) => [...prev, hedefId]);
    }
  };

  const gorunurlukDegistir = async (kayit) => {
    const yeniDurum = !kayit.herkese_acik;
    const { error } = await supabase
      .from('kullanici_kayitlari')
      .update({
        herkese_acik: yeniDurum,
        yazar_adi: profil?.ad_soyad || kullanici.email?.split('@')[0],
        yazar_unvan: profil?.unvan || profil?.meslek || '',
        yazar_uzmanlik: profil?.uzmanlik_alanlari || [],
      })
      .eq('id', kayit.id);

    if (!error) {
      setKayitlar((prev) =>
        prev.map((item) => (item.id === kayit.id ? { ...item, herkese_acik: yeniDurum } : item))
      );
    }
  };

  const kartArkaPlan = koyuTema
    ? 'bg-zinc-950 border-zinc-800 text-zinc-100'
    : 'bg-stone-50 border-stone-300 text-stone-900';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto">
      <div className={`w-full max-w-4xl rounded-2xl border shadow-2xl overflow-hidden my-auto ${kartArkaPlan}`}>
        {/* Üst Profil Başlık Kartı */}
        <div className="p-5 sm:p-6 border-b border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {profil?.unvan && profil.unvan !== 'Belirtmek İstemiyorum' && (
                <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  {profil.unvan}
                </span>
              )}
              <h2 className="text-xl font-bold tracking-tight">
                {profil?.ad_soyad || kullanici.email}
              </h2>
              {profil?.meslek && (
                <span className="text-xs px-2 py-0.5 rounded bg-zinc-800 text-zinc-300">
                  {profil.meslek}
                </span>
              )}
            </div>

            {profil?.kurum && (
              <p className="text-xs opacity-75 mt-1">🏛️ {profil.kurum}</p>
            )}

            {profil?.uzmanlik_alanlari?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {profil.uzmanlik_alanlari.map((alan) => (
                  <span
                    key={alan}
                    className="text-[11px] px-2 py-0.5 rounded-full bg-amber-600/15 text-amber-400 border border-amber-500/25"
                  >
                    #{alan}
                  </span>
                ))}
              </div>
            )}

            <div className="flex items-center gap-4 mt-3 text-xs opacity-80">
              <span><strong>{herkeseAcikSerhler.length}</strong> Yayınlanan Şerh</span>
              <span><strong>{kayitlar?.length || 0}</strong> Dosya Kaydı</span>
              <span><strong>{takipciSayisi}</strong> Takipçi</span>
              <span><strong>{takipEdilenler.length}</strong> Takip Edilen</span>
            </div>
          </div>

          <button
            onClick={kapat}
            className="self-end sm:self-start px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
          >
            ✕ Kapat
          </button>
        </div>

        {/* Sekme Çubuğu */}
        <div className="flex border-b border-zinc-800/80 px-4 sm:px-6 gap-2 overflow-x-auto">
          {[
            { id: 'serhler', etiket: `🎓 Uzman Şerhlerim (${herkeseAcikSerhler.length})` },
            { id: 'dosyam', etiket: `📁 Dosyam & AI Sentez (${kayitlar?.length || 0})` },
            { id: 'kimlik', etiket: '⚙️ Akademik Kimlik & Ağım' },
          ].map((sekme) => (
            <button
              key={sekme.id}
              onClick={() => setAktifSekme(sekme.id)}
              className={`py-3 px-3 text-xs sm:text-sm font-semibold border-b-2 whitespace-nowrap transition ${
                aktifSekme === sekme.id
                  ? 'border-amber-500 text-amber-400'
                  : 'border-transparent opacity-65 hover:opacity-100'
              }`}
            >
              {sekme.etiket}
            </button>
          ))}
        </div>

        {/* Sekme İçerikleri */}
        <div className="p-5 sm:p-6 max-h-[68vh] overflow-y-auto space-y-4">
          {/* 1. SEKME: UZMAN ŞERHLERİM */}
          {aktifSekme === 'serhler' && (
            <div className="space-y-4">
              <p className="text-xs opacity-75">
                Burada yayınladığınız alıntı ve analiz notları, sizi takip eden öğrenciler ve okuyucular tarafından ilgili haberlerin altında görünür.
              </p>

              {herkeseAcikSerhler.length === 0 ? (
                <div className="p-8 text-center rounded-xl border border-dashed border-zinc-700/70 text-sm opacity-70">
                  Henüz herkese açık bir uzman şerhi yayınlamadınız. Herhangi bir haberi açıp <strong>"Uzman Şerhi / Alıntı Ekle"</strong> seçeneğiyle notunuzu paylaşabilirsiniz.
                </div>
              ) : (
                herkeseAcikSerhler.map((serh) => {
                  const ilgiliHaber = (haberler || []).find((h) => h.id === serh.haber_id);
                  return (
                    <div key={serh.id} className="p-4 rounded-xl border border-zinc-800 bg-zinc-900/50 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[11px] uppercase tracking-wider text-amber-400 font-semibold">
                          {serh.klasor_adi || 'Akademik Şerh'}
                        </span>
                        <button
                          onClick={() => gorunurlukDegistir(serh)}
                          className="text-[11px] px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
                        >
                          Gizliye Al
                        </button>
                      </div>

                      {ilgiliHaber && (
                        <button
                          onClick={() => {
                            kapat();
                            haberiAc(ilgiliHaber);
                          }}
                          className="text-left font-bold text-sm hover:text-amber-400 transition block"
                        >
                          📰 {ilgiliHaber.baslik}
                        </button>
                      )}

                      {serh.alinti_metni && (
                        <blockquote className="border-l-2 border-amber-500 pl-3 py-1 text-xs italic opacity-85 bg-amber-500/5 rounded-r">
                          "{serh.alinti_metni}"
                        </blockquote>
                      )}

                      {serh.kisisel_not && (
                        <p className="text-sm leading-relaxed">{serh.kisisel_not}</p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* 2. SEKME: DOSYAM (PROFİLİN İÇİNDE AYRI BÖLÜM) */}
          {aktifSekme === 'dosyam' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {klasorler.map((k) => (
                    <button
                      key={k}
                      onClick={() => setSeciliKlasor(k)}
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        seciliKlasor === k
                          ? 'bg-amber-600 text-white'
                          : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                      }`}
                    >
                      {k}
                    </button>
                  ))}
                </div>

                {dosyaSentezCalistir && filtrelenmisDosyam.length >= 2 && (
                  <button
                    onClick={() => dosyaSentezCalistir(seciliKlasor)}
                    disabled={sentezYukleniyor}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white disabled:opacity-50"
                  >
                    {sentezYukleniyor ? 'Sentezleniyor...' : '✨ Dosyayı AI ile Sentezle'}
                  </button>
                )}
              </div>

              {sentezSonucu && (
                <div className="p-4 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs sm:text-sm whitespace-pre-line leading-relaxed">
                  {sentezSonucu}
                </div>
              )}

              {filtrelenmisDosyam.length === 0 ? (
                <div className="p-8 text-center rounded-xl border border-dashed border-zinc-700/70 text-sm opacity-70">
                  Bu klasörde henüz kayıtlı haber veya not bulunmuyor.
                </div>
              ) : (
                filtrelenmisDosyam.map((kayit) => {
                  const ilgiliHaber = (haberler || []).find((h) => h.id === kayit.haber_id);
                  return (
                    <div key={kayit.id} className="p-4 rounded-xl border border-zinc-800 bg-zinc-900/40 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-amber-400">
                          📁 {kayit.klasor_adi || 'Genel'}
                        </span>
                        <button
                          onClick={() => gorunurlukDegistir(kayit)}
                          className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium ${
                            kayit.herkese_acik
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                          }`}
                        >
                          {kayit.herkese_acik ? '🌐 Öğrencilere Açık' : '🔒 Sadece Bana Özel (Yayınla)'}
                        </button>
                      </div>

                      {ilgiliHaber && (
                        <button
                          onClick={() => {
                            kapat();
                            haberiAc(ilgiliHaber);
                          }}
                          className="text-left font-semibold text-sm hover:text-amber-400 block"
                        >
                          {ilgiliHaber.baslik}
                        </button>
                      )}

                      {kayit.alinti_metni && (
                        <blockquote className="border-l-2 border-zinc-600 pl-2.5 text-xs italic opacity-80">
                          "{kayit.alinti_metni}"
                        </blockquote>
                      )}

                      {kayit.kisisel_not && (
                        <p className="text-xs sm:text-sm opacity-90">{kayit.kisisel_not}</p>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* 3. SEKME: AKADEMİK KİMLİK & TAKİP AĞI */}
          {aktifSekme === 'kimlik' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form onSubmit={kimlikKaydet} className="space-y-3">
                <h3 className="text-sm font-bold">Akademik & Mesleki Kimliğim</h3>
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

                <div>
                  <label className="block text-xs font-medium opacity-75 mb-1">Kısa Akademik Özgeçmiş / Not</label>
                  <textarea
                    rows={2}
                    value={biyografi}
                    onChange={(e) => setBiyografi(e.target.value)}
                    placeholder="Çalışma alanlarınız ve ilgi duyduğunuz konular..."
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-100"
                  />
                </div>

                {mesaj && <p className="text-xs text-emerald-400">{mesaj}</p>}

                <button
                  type="submit"
                  disabled={kaydediliyor}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-amber-600 hover:bg-amber-500 text-white"
                >
                  {kaydediliyor ? 'Kaydediliyor...' : 'Kimlik Bilgilerini Kaydet'}
                </button>
              </form>

              <div className="space-y-3">
                <h3 className="text-sm font-bold">Akademisyen & Uzman Rehberi</h3>
                <p className="text-xs opacity-75">
                  Alanındaki uzmanları takip ederek düştükleri notları ve alıntıları akışınızda öncelikli görebilirsiniz.
                </p>

                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {uzmanListesi.length === 0 ? (
                    <p className="text-xs opacity-60">Henüz başka kayıtlı uzman bulunmuyor.</p>
                  ) : (
                    uzmanListesi.map((uzman) => {
                      const takipEdiyor = takipEdilenler.includes(uzman.id);
                      return (
                        <div
                          key={uzman.id}
                          className="p-3 rounded-xl border border-zinc-800 bg-zinc-900/50 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="text-xs font-bold">
                              {uzman.unvan && uzman.unvan !== 'Belirtmek İstemiyorum' ? `${uzman.unvan} ` : ''}
                              {uzman.ad_soyad || 'Kullanıcı'}
                            </div>
                            <div className="text-[11px] opacity-70">
                              {[uzman.meslek, uzman.kurum].filter(Boolean).join(' • ')}
                            </div>
                            {uzman.uzmanlik_alanlari?.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {uzman.uzmanlik_alanlari.slice(0, 3).map((u) => (
                                  <span key={u} className="text-[10px] px-1.5 py-0.2 rounded bg-zinc-800 text-amber-400">
                                    {u}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => takipDegistir(uzman.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 ${
                              takipEdiyor
                                ? 'bg-zinc-800 text-zinc-300 hover:bg-red-900/40 hover:text-red-300'
                                : 'bg-amber-600 text-white hover:bg-amber-500'
                            }`}
                          >
                            {takipEdiyor ? 'Takip Ediliyor' : '+ Takip Et'}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
