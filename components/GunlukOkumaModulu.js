'use client';

import React, { useEffect, useMemo, useState } from 'react';
import CustomSelect from './ui/CustomSelect';
import { X, BookOpen, ExternalLink, Loader2, Save, FileText, ChevronDown, Bookmark, Quote } from 'lucide-react';

import { KONULAR } from '../lib/konular';
import { supabase } from '../lib/supabase';

// Birleşik ad yok: her konu tek başına listelenir.
const KATEGORILER = KONULAR.map((k) => k.ad);

const SERIF = { fontFamily: 'Georgia, "Times New Roman", Times, serif' };

function tarihYaz(deger) {
  if (!deger) return '';
  const d = new Date(deger);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function GunlukOkumaModulu({
  acik,
  kapat,
  koyuTema = true,
  kullanici,
  supabase,
}) {
  const [kategori, setKategori] = useState('Diplomasi');
  const [acikOkumaKategori, setAcikOkumaKategori] = useState('Diplomasi');
  const [yukleniyor, setYukleniyor] = useState(false);
  const [sonuc, setSonuc] = useState(null);
  const [hata, setHata] = useState('');
  const [notMetni, setNotMetni] = useState('');
  const [notAcik, setNotAcik] = useState(false);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [durum, setDurum] = useState('');
  const [gorulen, setGorulen] = useState([]);
  // Profile eklerken kategori ve klasör seçilebilir.
  const [kayitKategori, setKayitKategori] = useState('');
  const [klasorler, setKlasorler] = useState([]);
  const [seciliKlasor, setSeciliKlasor] = useState('');
  const [yeniKlasor, setYeniKlasor] = useState('');

  useEffect(() => {
    if (!acik || !kullanici) return;
    let iptal = false;
    (async () => {
      try {
        const { data } = await supabase.from('makale_klasorleri').select('id, ad').order('ad');
        if (!iptal) setKlasorler(data || []);
      } catch {
        // Klasörler okunamazsa yalnızca "Klasörsüz" seçeneği görünür.
      }
    })();
    return () => {
      iptal = true;
    };
  }, [acik, kullanici, supabase]);

  useEffect(() => {
    if (!acik) {
      setSonuc(null);
      setHata('');
      setNotMetni('');
      setNotAcik(false);
      setDurum('');
      setGorulen([]);
      setSeciliKlasor('');
      setYeniKlasor('');
    }
  }, [acik]);

  const paragraflar = useMemo(() => {
    const metin = String(sonuc?.analiz || '').trim();
    if (!metin) return [];
    return metin
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);
  }, [sonuc]);

  if (!acik) return null;

  const zemin = koyuTema ? 'bg-[#0B0E14] text-slate-100' : 'bg-[#F6F6F4] text-slate-900';
  const kart = koyuTema ? 'bg-[#12151C] border-slate-800' : 'bg-white border-slate-200';
  const ikincil = koyuTema ? 'text-slate-400' : 'text-slate-500';
  const seciliStil = koyuTema
    ? 'bg-amber-400 text-slate-950 border-amber-400'
    : 'bg-slate-900 text-white border-slate-900';

  async function olustur() {
    setYukleniyor(true);
    setHata('');
    setSonuc(null);
    setDurum('');
    setNotAcik(false);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const yetki = session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {};
      const res = await fetch('/api/gunluk-okuma', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...yetki },
        body: JSON.stringify({ kategori, haric: gorulen }),
      });
      const data = await res.json();
      if (!res.ok) {
        setHata(data.error || 'Makale alınamadı.');
      } else if (!data.makale) {
        setHata(data.analiz || data.error || 'Uygun makale bulunamadı.');
      } else {
        setSonuc(data);
        setKayitKategori(kategori);
        setSeciliKlasor('');
        setYeniKlasor('');
        if (data.makale?.paperId) {
          setGorulen((o) => [...o, data.makale.paperId].slice(-30));
        }
      }
    } catch {
      setHata('Servise bağlanılamadı.');
    }
    setYukleniyor(false);
  }

  async function profileEkle() {
    if (!kullanici) {
      setDurum('Kaydetmek için giriş yapın.');
      return;
    }
    if (!sonuc?.makale) return;
    setKaydediliyor(true);
    setDurum('');
    try {
      const m = sonuc.makale;

      // Yeni klasör adı yazıldıysa önce klasörü oluştur.
      let klasorId = seciliKlasor ? Number(seciliKlasor) : null;
      const ad = yeniKlasor.trim();
      if (ad) {
        const { data, error } = await supabase
          .from('makale_klasorleri')
          .insert({ user_id: kullanici.id, ad })
          .select('id')
          .single();
        if (error) {
          if (error.code === '23505') {
            const { data: mevcut } = await supabase
              .from('makale_klasorleri')
              .select('id')
              .eq('user_id', kullanici.id)
              .eq('ad', ad)
              .maybeSingle();
            klasorId = mevcut?.id || null;
          } else {
            setDurum('Klasör oluşturulamadı: ' + error.message);
            setKaydediliyor(false);
            return;
          }
        } else {
          klasorId = data?.id || null;
          setKlasorler((o) => [...o, { id: klasorId, ad }]);
        }
      }

      // Not yoksa bile analiz metni profile taşınır.
      const notIcerik = [notMetni.trim(), String(sonuc?.analiz || '').trim()]
        .filter(Boolean)
        .join('\n\n');

      const { error } = await supabase.from('makale_kayitlari').insert({
        user_id: kullanici.id,
        paper_id: m.paperId,
        title: m.title,
        url: m.url,
        pdf_url: m.pdfUrl,
        authors: m.authors,
        year: m.year ? Number(m.year) : null,
        citation_count: m.citationCount || 0,
        journal: m.journal,
        kategori: kayitKategori || kategori,
        klasor_id: klasorId,
        not_metni: notIcerik || null,
      });
      if (error) {
        setDurum('Kaydedilemedi: ' + error.message);
      } else {
        setDurum('Makale profile kaydedildi.');
        setYeniKlasor('');
      }
    } catch (e) {
      setDurum('Kaydedilemedi: ' + (e.message || 'bilinmeyen hata'));
    }
    setKaydediliyor(false);
  }

  const m = sonuc?.makale;
  const baslik = m?.baslikTr || m?.title || '';

  return (
    <div className={`fixed inset-0 z-[70] flex justify-center ${zemin}`}>
      <div className={`w-full max-w-3xl h-full flex flex-col border-x ${koyuTema ? 'border-slate-800' : 'border-slate-200'}`}>
        <div className={`h-12 shrink-0 flex items-center gap-3 px-4 border-b ${koyuTema ? 'border-slate-800' : 'border-slate-200'}`}>
          <button type="button" onClick={kapat} className={`p-2 rounded-full ${koyuTema ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}>
            <X className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <p style={SERIF} className="text-sm font-black leading-tight">Okuma Zamanı</p>
            <p className={`text-2xs ${ikincil}`}>Son 30 gün · hakem onaylı dergi makalesi</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          <div className={`rounded-2xl border p-3 space-y-2 ${kart}`}>
            <span className={`block text-2xs font-bold uppercase tracking-widest ${ikincil}`}>
              Kategori seç
            </span>
            <div className="flex flex-wrap gap-1.5">
              {KATEGORILER.map((k) => {
                const aktif = kategori === k || (KONULAR.find((x) => x.ad === k)?.altKonular || []).some((a) => a.ad === kategori);
                const acik = acikOkumaKategori === k;
                return (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={aktif}
                    onClick={() => {
                      setAcikOkumaKategori(k);
                      if (! (KONULAR.find((x) => x.ad === k)?.altKonular || []).some((a) => a.ad === kategori)) {
                        setKategori(k);
                      }
                    }}
                    className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold border transition ${
                      aktif
                        ? seciliStil
                        : koyuTema
                        ? 'bg-[#0B0E14] text-slate-300 border-slate-700 hover:border-slate-500'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {k}
                  </button>
                );
              })}
            </div>
            {acikOkumaKategori && (KONULAR.find((x) => x.ad === acikOkumaKategori)?.altKonular || []).length > 0 && (
              <div className="flex flex-wrap gap-1.5 pl-2 pt-1">
                {(KONULAR.find((x) => x.ad === acikOkumaKategori)?.altKonular || []).map((alt) => {
                  const aktif = kategori === alt.ad;
                  return (
                    <button
                      key={alt.id}
                      type="button"
                      aria-pressed={aktif}
                      onClick={() => setKategori(alt.ad)}
                      className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold border transition ${
                        aktif
                          ? seciliStil
                          : koyuTema
                          ? 'bg-[#0B0E14] text-slate-300 border-slate-700 hover:border-slate-500'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {alt.ad}
                    </button>
                  );
                })}
              </div>
            )}
            <button
              type="button"
              onClick={olustur}
              disabled={yukleniyor}
              className="mt-1 inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-50"
            >
              {yukleniyor ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BookOpen className="w-3.5 h-3.5" />}
              {yukleniyor ? 'Makale aranıyor...' : `${kategori} için oluştur`}
            </button>
          </div>

          {hata && (
            <div className={`p-3 rounded-xl text-xs ${koyuTema ? 'bg-rose-500/10 text-rose-300' : 'bg-rose-50 text-rose-700'}`}>
              {hata}
            </div>
          )}

          {yukleniyor && !m && (
            <div className={`rounded-2xl border p-5 space-y-3 animate-pulse ${kart}`}>
              <div className={`h-3 w-24 rounded ${koyuTema ? 'bg-slate-700' : 'bg-slate-200'}`} />
              <div className={`h-5 w-4/5 rounded ${koyuTema ? 'bg-slate-700' : 'bg-slate-200'}`} />
              <div className={`h-3 w-2/3 rounded ${koyuTema ? 'bg-slate-800' : 'bg-slate-100'}`} />
              <div className={`h-3 w-full rounded ${koyuTema ? 'bg-slate-800' : 'bg-slate-100'}`} />
            </div>
          )}

          {m && (
            <article className={`rounded-2xl border p-4 sm:p-6 space-y-3 ${kart}`}>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`text-2xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                    koyuTema ? 'bg-slate-800/90 text-slate-200 border-slate-700' : 'bg-slate-100 text-slate-800 border-slate-200'
                  }`}
                >
                  {kategori}
                </span>
                <span
                  className={`text-2xs font-bold px-2 py-0.5 rounded-md border ${
                    koyuTema ? 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30' : 'text-emerald-800 bg-emerald-50 border-emerald-200'
                  }`}
                >
                  Hakemli dergi
                </span>
                {sonuc?.pencere && (
                  <span className={`text-2xs font-semibold px-2 py-0.5 rounded-md ${koyuTema ? 'text-slate-300 bg-slate-800' : 'text-slate-600 bg-slate-100'}`}>
                    {sonuc.pencere}
                  </span>
                )}
                <span className={`ml-auto text-2xs ${ikincil}`}>{tarihYaz(m.publicationDate)}</span>
              </div>

              <h2
                style={SERIF}
                className={`text-lg sm:text-2xl font-bold leading-snug tracking-tight ${koyuTema ? 'text-white' : 'text-slate-950'}`}
              >
                <a href={m.url} target="_blank" rel="noopener noreferrer" className="hover:underline underline-offset-4">
                  {baslik}
                </a>
              </h2>

              {m.baslikTr && m.title && m.baslikTr !== m.title && (
                <p className={`text-xs leading-snug ${ikincil}`}>
                  Özgün başlık: {m.title}
                </p>
              )}

              <p className={`text-2xs ${ikincil}`}>
                {(m.authors || []).join(', ') || 'Yazar bilgisi yok'}
                {m.journal ? ` · ${m.journal}` : ''}
                {m.year ? ` · ${m.year}` : ''}
                {m.citationCount ? ` · ${m.citationCount} atıf` : ''}
              </p>

              {sonuc?.kesif && (
                <p
                  style={SERIF}
                  className={`border-l-2 pl-3 text-sm italic leading-relaxed ${koyuTema ? 'border-amber-400/70 text-slate-200' : 'border-amber-600 text-slate-800'}`}
                >
                  {sonuc.kesif}
                </p>
              )}

              <div className={`h-px ${koyuTema ? 'bg-slate-800' : 'bg-slate-200'}`} />

              <div className="space-y-3">
                <div className="flex items-center gap-1.5">
                  <Quote className={`w-3.5 h-3.5 ${koyuTema ? 'text-amber-400' : 'text-amber-600'}`} />
                  <span className={`text-2xs font-bold uppercase tracking-widest ${ikincil}`}>
                    Analiz
                  </span>
                </div>
                {paragraflar.length > 0 ? (
                  paragraflar.map((p, i) => (
                    <p
                      key={i}
                      className={`text-sm leading-[1.8] ${koyuTema ? 'text-slate-200' : 'text-slate-800'}`}
                    >
                      {p}
                    </p>
                  ))
                ) : (
                  <p className={`text-sm ${ikincil}`}>Analiz metni üretilemedi.</p>
                )}
              </div>

              <div className={`flex flex-wrap items-center gap-2 pt-3 border-t ${koyuTema ? 'border-slate-800' : 'border-slate-200'}`}>
                <button
                  type="button"
                  onClick={() => olustur()}
                  disabled={yukleniyor}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition bg-amber-400 text-slate-950 border-amber-400 hover:bg-amber-300 disabled:opacity-50"
                >
                  {yukleniyor ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BookOpen className="w-3.5 h-3.5" />}
                  Başka makale
                </button>
                <a
                  href={m.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                    koyuTema
                      ? 'bg-slate-800 text-slate-100 border-slate-700 hover:bg-slate-700'
                      : 'bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200'
                  }`}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Makaleyi aç
                </a>
                {m.pdfUrl && (
                  <a
                    href={m.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/10"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    PDF
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setNotAcik((o) => !o)}
                  aria-expanded={notAcik}
                  className={`ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                    koyuTema
                      ? 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  Profile ekle
                  <ChevronDown className={`w-3 h-3 transition-transform ${notAcik ? 'rotate-180' : ''}`} />
                </button>
              </div>

              {notAcik && (
                <div className="space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className={`block text-2xs font-semibold mb-1 ${ikincil}`}>Kategori</label>
                      <CustomSelect
                        value={kayitKategori}
                        onChange={(e) => setKayitKategori(e.target.value)}
                        className={`w-full text-xs p-2.5 rounded-xl border ${
                          koyuTema ? 'bg-[#0B0E14] border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                        }`}
                      >
                        <option value="">Kategori seçme</option>
                        {KATEGORILER.map((k) => (
                          <option key={k} value={k}>
                            {k}
                          </option>
                        ))}
                      </CustomSelect>
                    </div>
                    <div>
                      <label className={`block text-2xs font-semibold mb-1 ${ikincil}`}>Klasör</label>
                      <CustomSelect
                        value={seciliKlasor}
                        onChange={(e) => setSeciliKlasor(e.target.value)}
                        className={`w-full text-xs p-2.5 rounded-xl border ${
                          koyuTema ? 'bg-[#0B0E14] border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                        }`}
                      >
                        <option value="">Klasörsüz</option>
                        {klasorler.map((k) => (
                          <option key={k.id} value={k.id}>
                            {k.ad}
                          </option>
                        ))}
                      </CustomSelect>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={yeniKlasor}
                    onChange={(e) => setYeniKlasor(e.target.value)}
                    placeholder="Yeni klasör adı (isteğe bağlı)"
                    className={`w-full text-xs p-3 rounded-xl border ${
                      koyuTema ? 'bg-[#0B0E14] border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                    }`}
                  />
                  <label className={`block text-2xs font-semibold ${ikincil}`}>Not (isteğe bağlı)</label>
                  <textarea
                    value={notMetni}
                    onChange={(e) => setNotMetni(e.target.value)}
                    rows={3}
                    placeholder="Bu makale hakkında notunuz..."
                    className={`w-full text-xs p-3 rounded-xl border resize-none ${
                      koyuTema ? 'bg-[#0B0E14] border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                    }`}
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={profileEkle}
                      disabled={kaydediliyor}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-50"
                    >
                      {kaydediliyor ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      Profile kaydet
                    </button>
                    {durum && <span className={`text-xs ${ikincil}`}>{durum}</span>}
                  </div>
                </div>
              )}
            </article>
          )}

          {!m && !hata && !yukleniyor && (
            <div className={`py-12 text-center text-xs ${ikincil}`}>
              <FileText className="w-8 h-8 mx-auto mb-2 opacity-40" />
              Kategori seçip “Oluştur” düğmesine basın. Son 30 günün en çok atıf alan
              hakemli makalesi analiz edilir.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
