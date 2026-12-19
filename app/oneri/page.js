'use client';

import { useState } from 'react';
import CustomSelect from '../../components/ui/CustomSelect';
import AutoGrowTextarea from '../../components/ui/AutoGrowTextarea';
import AltSayfaKabugu from '../../components/AltSayfaKabugu';
import { supabase } from '../../lib/supabase';

export default function OneriSayfasi() {
  const [kaynakUrl, setKaynakUrl] = useState('');
  const [kaynakAd, setKaynakAd] = useState('');
  const [kaynakKategori, setKaynakKategori] = useState('');
  const [kaynakMesaj, setKaynakMesaj] = useState('');

  const [haberId, setHaberId] = useState('');
  const [alan, setAlan] = useState('baslik');
  const [onerilenMetin, setOnerilenMetin] = useState('');
  const [duzeltmeMesaj, setDuzeltmeMesaj] = useState('');

  async function kaynakOner(e) {
    e.preventDefault();
    setKaynakMesaj('');
    const { error } = await supabase.from('kaynak_onerileri').insert({
      url: kaynakUrl.trim(),
      ad: kaynakAd.trim() || null,
      kategori: kaynakKategori.trim() || null,
      aciklama: null,
    });
    if (error) {
      setKaynakMesaj('Gönderilemedi: ' + error.message);
      return;
    }
    setKaynakUrl('');
    setKaynakAd('');
    setKaynakKategori('');
    setKaynakMesaj('Kaynak öneriniz alındı. Teşekkürler.');
  }

  async function duzeltmeOner(e) {
    e.preventDefault();
    setDuzeltmeMesaj('');
    const { error } = await supabase.from('haber_duzeltme_onerileri').insert({
      haber_id: haberId.trim() || null,
      alan,
      onerilen_metin: onerilenMetin.trim(),
      aciklama: null,
    });
    if (error) {
      setDuzeltmeMesaj('Gönderilemedi: ' + error.message);
      return;
    }
    setHaberId('');
    setOnerilenMetin('');
    setDuzeltmeMesaj('Düzeltme öneriniz alındı. Teşekkürler.');
  }

  return (
    <AltSayfaKabugu baslik="Katkı ve Düzeltme Önerileri" aciklama="Perspektif365’in doğruluğunu ve kaynak çeşitliliğini birlikte geliştirelim.">
      <div className="grid gap-4 sm:gap-5">

      <section className="rounded-[22px] border border-[var(--p-line)] bg-[var(--p-surface)] p-4 shadow-sm sm:p-5">
        <h2 className="text-lg font-semibold mb-3">Kaynak önerisi</h2>
        <form onSubmit={kaynakOner} className="space-y-3">
          <input
            value={kaynakUrl}
            onChange={(e) => setKaynakUrl(e.target.value)}
            placeholder="Kaynak URL"
            required
            className="w-full"
          />
          <input
            value={kaynakAd}
            onChange={(e) => setKaynakAd(e.target.value)}
            placeholder="Kaynak adı (isteğe bağlı)"
            className="w-full border rounded px-3 py-2"
          />
          <input
            value={kaynakKategori}
            onChange={(e) => setKaynakKategori(e.target.value)}
            placeholder="Kategori (isteğe bağlı)"
            className="w-full border rounded px-3 py-2"
          />
          <button type="submit" className="inline-flex min-h-10 items-center justify-center rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300">Öneriyi gönder</button>
          {kaynakMesaj && <p className="text-sm text-[var(--p-ink-soft)]">{kaynakMesaj}</p>}
        </form>
      </section>

      <section className="rounded-[22px] border border-[var(--p-line)] bg-[var(--p-surface)] p-4 shadow-sm sm:p-5">
        <h2 className="text-lg font-semibold mb-3">Haber düzeltme önerisi</h2>
        <form onSubmit={duzeltmeOner} className="space-y-3">
          <input
            value={haberId}
            onChange={(e) => setHaberId(e.target.value)}
            placeholder="Haber kimliği (isteğe bağlı)"
            className="w-full border rounded px-3 py-2"
          />
          <CustomSelect value={alan} onChange={(e) => setAlan(e.target.value)} className="w-full border rounded px-3 py-2">
            <option value="baslik">Başlık</option>
            <option value="net_bilgi">Özet</option>
            <option value="icerik">İçerik</option>
          </CustomSelect>
          <AutoGrowTextarea
            value={onerilenMetin}
            onChange={(e) => setOnerilenMetin(e.target.value)}
            placeholder="Önerilen metin"
            required
            minRows={1}
            className="w-full border rounded px-3 py-2"
          />
          <button type="submit" className="inline-flex min-h-10 items-center justify-center rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300">Öneriyi gönder</button>
          {duzeltmeMesaj && <p className="text-sm text-[var(--p-ink-soft)]">{duzeltmeMesaj}</p>}
        </form>
      </section>
      </div>
    </AltSayfaKabugu>
  );
}