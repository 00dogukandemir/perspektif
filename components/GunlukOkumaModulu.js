'use client';

import React, { useEffect, useState } from 'react';
import { X, BookOpen, ExternalLink, Loader2, Save, FileText } from 'lucide-react';

const KATEGORILER = [
  'Dış Politika',
  'Güvenlik & Savunma',
  'Ekonomi & Finans',
  'Enerji & Koridorlar',
  'Avrupa Birliği',
  'Ortadoğu & Avrasya',
  'Uluslararası Hukuk',
  'Teknoloji & Yapay Zeka',
  'Çevre & İklim',
  'Sağlık & Pandemi',
];

export default function GunlukOkumaModulu({
  acik,
  kapat,
  koyuTema = true,
  kullanici,
  supabase,
}) {
  const [kategori, setKategori] = useState('Dış Politika');
  const [yukleniyor, setYukleniyor] = useState(false);
  const [sonuc, setSonuc] = useState(null);
  const [hata, setHata] = useState('');
  const [notMetni, setNotMetni] = useState('');
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [durum, setDurum] = useState('');

  useEffect(() => {
    if (!acik) {
      setSonuc(null);
      setHata('');
      setNotMetni('');
      setDurum('');
    }
  }, [acik]);

  if (!acik) return null;

  const zemin = koyuTema ? 'bg-[#0B0E14] text-slate-100' : 'bg-[#F6F6F4] text-slate-900';
  const kart = koyuTema ? 'bg-[#12151C] border-slate-800' : 'bg-white border-slate-200';
  const ikincil = koyuTema ? 'text-slate-400' : 'text-slate-500';

  async function olustur() {
    setYukleniyor(true);
    setHata('');
    setSonuc(null);
    setDurum('');
    try {
      const res = await fetch('/api/gunluk-okuma', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kategori }),
      });
      const data = await res.json();
      if (!res.ok) {
        setHata(data.error || 'Makale alınamadı.');
      } else if (!data.makale) {
        setHata(data.analiz || data.error || 'Uygun makale bulunamadı.');
      } else {
        setSonuc(data);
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
        kategori,
        not_metni: notMetni.trim() || null,
      });
      if (error) {
        setDurum('Kaydedilemedi: ' + error.message);
      } else {
        setDurum('Makale profile kaydedildi.');
      }
    } catch (e) {
      setDurum('Kaydedilemedi: ' + (e.message || 'bilinmeyen hata'));
    }
    setKaydediliyor(false);
  }

  const m = sonuc?.makale;

  return (
    <div className={`fixed inset-0 z-[70] flex justify-center ${zemin}`}>
      <div className={`w-full max-w-3xl h-full flex flex-col border-x ${koyuTema ? 'border-slate-800' : 'border-slate-200'}`}>
        <div className={`h-12 shrink-0 flex items-center gap-3 px-4 border-b ${koyuTema ? 'border-slate-800' : 'border-slate-200'}`}>
          <button type="button" onClick={kapat} className={`p-2 rounded-full ${koyuTema ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}>
            <X className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <p className="text-sm font-black leading-tight">Okuma Zamanı</p>
            <p className={`text-2xs ${ikincil}`}>Son 30 gün · hakem onaylı dergi makalesi</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={kategori}
              onChange={(e) => setKategori(e.target.value)}
              className={`text-xs px-3 py-2 rounded-xl border ${koyuTema ? 'bg-[#12151C] border-slate-700' : 'bg-white border-slate-200'}`}
            >
              {KATEGORILER.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={olustur}
              disabled={yukleniyor}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-50"
            >
              {yukleniyor ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BookOpen className="w-3.5 h-3.5" />}
              {yukleniyor ? 'Oluşturuluyor...' : 'Oluştur'}
            </button>
          </div>

          {hata && (
            <div className={`p-3 rounded-xl text-xs ${koyuTema ? 'bg-rose-500/10 text-rose-300' : 'bg-rose-50 text-rose-700'}`}>
              {hata}
            </div>
          )}

          {m && (
            <div className={`rounded-2xl border p-4 space-y-3 ${kart}`}>
              <a
                href={m.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`text-sm font-semibold leading-snug hover:underline ${koyuTema ? 'text-slate-100' : 'text-slate-900'}`}
              >
                {m.title}
                <ExternalLink className="inline w-3 h-3 ml-1 opacity-60" />
              </a>
              <div className={`text-2xs ${ikincil}`}>
                {sonuc?.pencere ? `${sonuc.pencere} · ` : ''}
                {(m.authors || []).join(', ')}
                {m.journal ? ` · ${m.journal}` : ''}
                {m.year ? ` · ${m.year}` : ''}
                {m.citationCount ? ` · ${m.citationCount} atıf` : ''}
                {m.pdfUrl ? (
                  <a href={m.pdfUrl} target="_blank" rel="noopener noreferrer" className="ml-2 text-emerald-500 hover:underline">
                    PDF
                  </a>
                ) : null}
              </div>

              {sonuc?.analiz && (
                <div className={`pt-2 border-t text-xs leading-relaxed whitespace-pre-line ${koyuTema ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-800'}`}>
                  {sonuc.analiz}
                </div>
              )}

              <div className="space-y-2 pt-2">
                <label className={`block text-xs2 font-semibold ${ikincil}`}>Not (isteğe bağlı)</label>
                <textarea
                  value={notMetni}
                  onChange={(e) => setNotMetni(e.target.value)}
                  rows={3}
                  placeholder="Bu makale hakkında notunuz..."
                  className={`w-full text-xs p-3 rounded-xl border resize-none ${koyuTema ? 'bg-[#0B0E14] border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-900'}`}
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={profileEkle}
                    disabled={kaydediliyor}
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {kaydediliyor ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    Profile Ekle
                  </button>
                  {durum && <span className={`text-xs ${ikincil}`}>{durum}</span>}
                </div>
              </div>
            </div>
          )}

          {!m && !hata && !yukleniyor && (
            <div className={`py-12 text-center text-xs ${ikincil}`}>
              <FileText className="w-8 h-8 mx-auto mb-2 opacity-40" />
              Kategori seçip “Oluştur” düğmesine basın.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
