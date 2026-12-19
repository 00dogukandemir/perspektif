'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import CustomSelect from '../../components/ui/CustomSelect';
import { supabase } from '../../lib/supabase';
import AltSayfaKabugu from '../../components/AltSayfaKabugu';
import { KATEGORILER } from '../../lib/konular';

const GIRDI = 'rounded-xl border border-[var(--p-line)] bg-[var(--p-surface)] px-3 py-2 text-sm outline-none placeholder:text-[var(--p-ink-soft)]';

export default function AramaSayfasi() {
  const [q, setQ] = useState('');
  const [kategori, setKategori] = useState('');
  const [tarihBas, setTarihBas] = useState('');
  const [tarihBit, setTarihBit] = useState('');
  const [siralama, setSiralama] = useState('yeni');
  const [sonuclar, setSonuclar] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(false);

  async function ara(e) {
    if (e) e.preventDefault();
    setYukleniyor(true);
    let sorgu = supabase
      .from('haberler')
      .select('id, kategori, baslik, net_bilgi, created_at, onem_puani')
      .gte('onem_puani', 7)
      .order('created_at', { ascending: siralama === 'eski' })
      .limit(60);

    if (kategori) sorgu = sorgu.eq('kategori', kategori);
    if (tarihBas) sorgu = sorgu.gte('created_at', `${tarihBas}T00:00:00`);
    if (tarihBit) sorgu = sorgu.lte('created_at', `${tarihBit}T23:59:59`);
    if (q.trim()) {
      const temiz = q.trim().replace(/[%_]/g, '');
      sorgu = sorgu.or(`baslik.ilike.%${temiz}%,net_bilgi.ilike.%${temiz}%`);
    }

    const { data } = await sorgu;
    setSonuclar(data || []);
    setYukleniyor(false);
  }

  useEffect(() => {
    ara();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AltSayfaKabugu
      baslik="Haber Arşivi ve Arama"
      aciklama="Başlık, özet, kategori ve tarihe göre arayın. Her sonuç haber sayfasına açılır."
    >
      <form onSubmit={ara} className="mb-5 flex flex-col gap-2 md:flex-row">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Başlık veya özet içinde ara"
          className={`flex-1 ${GIRDI}`}
        />
        <CustomSelect value={kategori} onChange={(e) => setKategori(e.target.value)} className={GIRDI}>
          <option value="">Tüm kategoriler</option>
          {KATEGORILER.map((k) => (
            <option key={k.id} value={k.ad}>{k.ad}</option>
          ))}
        </CustomSelect>
        <input type="date" value={tarihBas} onChange={(e) => setTarihBas(e.target.value)} className={GIRDI} />
        <input type="date" value={tarihBit} onChange={(e) => setTarihBit(e.target.value)} className={GIRDI} />
        <CustomSelect value={siralama} onChange={(e) => setSiralama(e.target.value)} className={GIRDI}>
          <option value="yeni">En yeni</option>
          <option value="eski">En eski</option>
        </CustomSelect>
        <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-700">
          Ara
        </button>
      </form>

      {yukleniyor && <p className="text-sm text-[var(--p-ink-soft)]">Yükleniyor…</p>}
      {!yukleniyor && sonuclar.length === 0 && (
        <p className="text-sm text-[var(--p-ink-soft)]">Sonuç bulunamadı.</p>
      )}

      {!yukleniyor && sonuclar.length > 0 && (
        <ul className="rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)]">
          {sonuclar.map((h) => (
            <li key={h.id} className="border-b border-[var(--p-line)] last:border-b-0">
              <Link href={`/haber/${h.id}`} className="block px-3.5 py-2.5 transition hover:bg-slate-500/10">
                <span className="block text-2xs text-[var(--p-ink-soft)]">
                  {h.kategori}
                  {h.created_at ? ` · ${new Date(h.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}
                </span>
                <span className="mt-0.5 block text-sm font-semibold leading-snug">{h.baslik}</span>
                {h.net_bilgi && (
                  <span className="mt-1 block text-sm leading-relaxed text-[var(--p-ink-soft)]">{h.net_bilgi}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AltSayfaKabugu>
  );
}
