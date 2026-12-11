'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../../lib/supabase';

function indirJson(dosyaAdi, veri) {
  const blob = new Blob([JSON.stringify(veri, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = dosyaAdi;
  a.click();
  URL.revokeObjectURL(url);
}

function oku(anahtar) {
  try {
    return JSON.parse(localStorage.getItem(anahtar) || '[]');
  } catch {
    return [];
  }
}

export default function BenimGundemimSayfasi() {
  const [haberler, setHaberler] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [disaAktariliyor, setDisaAktariliyor] = useState(false);

  const konular = oku('perspektif_onboarding_konular');
  const aktorler = oku('perspektif_takip_aktorler');
  const okunanlar = new Set(oku('perspektif_okunanlar').map(String));

  useEffect(() => {
    let aktif = true;
    async function yukle() {
      setYukleniyor(true);
      const { data } = await supabase
        .from('haberler')
        .select('id, kategori, konu_ekseni, baslik, net_bilgi, kilit_aktorler, onem_puani, created_at')
        .order('created_at', { ascending: false })
        .limit(300);

      if (!aktif) return;
      setHaberler(data || []);
      setYukleniyor(false);
    }
    yukle();
    return () => {
      aktif = false;
    };
  }, []);

  const ilgiVar = konular.length > 0 || aktorler.length > 0;

  const kisisel = haberler.filter((h) => {
    const konuEslesme = konular.includes(h.konu_ekseni) || konular.includes(h.kategori);
    const aktorEslesme = aktorler.some((a) =>
      (h.kilit_aktorler || []).some((k) => String(k).toLowerCase().includes(String(a).toLowerCase()))
    );
    return konuEslesme || aktorEslesme;
  });

  const genel = haberler
    .filter((h) => !kisisel.some((k) => String(k.id) === String(h.id)))
    .sort((a, b) => (b.onem_puani || 0) - (a.onem_puani || 0))
    .slice(0, 12);

  async function notlariDisaAktar() {
    setDisaAktariliyor(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      const userId = session?.user?.id;
      if (!token || !userId) {
        alert('Dışa aktarmak için giriş yapın.');
        return;
      }
      const { data, error } = await supabase
        .from('kullanici_kayitlari')
        .select('haber_id, kisisel_not, alinti_metni, klasor, herkese_acik, updated_at')
        .eq('user_id', userId);
      if (error) throw error;
      indirJson('perspektif-notlar.json', data || []);
    } catch (err) {
      alert('Dışa aktarma başarısız: ' + (err?.message || err));
    } finally {
      setDisaAktariliyor(false);
    }
  }

  return (
    <main className="min-h-screen p-6 md:p-10 max-w-4xl mx-auto">
      <Link href="/" className="text-sm text-blue-600 underline">← Ana sayfa</Link>
      <h1 className="text-2xl font-bold mt-4 mb-2">Benim Gündemim</h1>
      <p className="text-sm text-slate-500 mb-6">
        Takip ettiğiniz konulara ve aktörlere göre kişiselleştirilmiş gelişmeler.
      </p>

      <div className="mb-6">
        <button
          type="button"
          onClick={notlariDisaAktar}
          disabled={disaAktariliyor}
          className="px-4 py-2 rounded bg-slate-900 text-white text-sm disabled:opacity-50"
        >
          {disaAktariliyor ? 'Dışa aktarılıyor...' : 'Kişisel notları dışa aktar (JSON)'}
        </button>
      </div>

      {yukleniyor && <p>Yükleniyor...</p>}

      {!yukleniyor && !ilgiVar && (
        <p>Henüz ilgi alanı seçmediniz. Ana sayfadaki onboarding veya profil ekranından konu ve aktör seçin.</p>
      )}

      {!yukleniyor && ilgiVar && (
        <>
          <section className="mb-8">
            <h2 className="text-lg font-semibold mb-3">İlgi alanlarıma göre</h2>
            {kisisel.length === 0 && <p>Bu ilgi alanlarına uygun yeni gelişme bulunamadı.</p>}
            <ul className="space-y-3">
              {kisisel.slice(0, 20).map((h) => (
                <li key={h.id} className="border-b border-slate-200 pb-3">
                  <div className="text-xs text-slate-400 mb-1">
                    {h.kategori}
                    {okunanlar.has(String(h.id)) ? ' · okundu' : ''}
                  </div>
                  <div className="font-semibold">{h.baslik}</div>
                  {h.net_bilgi && <p className="text-sm text-slate-600 mt-1">{h.net_bilgi}</p>}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-3">Genel gündemde kaçırmamam gerekenler</h2>
            <ul className="space-y-3">
              {genel.map((h) => (
                <li key={h.id} className="border-b border-slate-200 pb-3">
                  <div className="text-xs text-slate-400 mb-1">{h.kategori}</div>
                  <div className="font-semibold">{h.baslik}</div>
                  {h.net_bilgi && <p className="text-sm text-slate-600 mt-1">{h.net_bilgi}</p>}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </main>
  );
}