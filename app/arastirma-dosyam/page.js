'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import CustomSelect from '../../components/ui/CustomSelect';
import AutoGrowTextarea from '../../components/ui/AutoGrowTextarea';
import { useRouter } from 'next/navigation';
import { supabase } from '../../lib/supabase';
import {
  ArrowLeft, BookOpen, Bookmark, ChevronDown, ExternalLink, FileText,
  Folder, FolderPlus, LayoutGrid, List, Loader2, MoreHorizontal,
  Pencil, Quote, Search, SlidersHorizontal, Trash2, X, Plus
} from 'lucide-react';

const panel = 'rounded-2xl border border-[var(--p-line)] bg-[var(--p-surface)]';
const input = 'w-full rounded-xl border border-[var(--p-line)] bg-[var(--p-surface-2)] px-3 py-2.5 text-sm text-[var(--p-ink)] outline-none transition focus:border-amber-400';

export default function ArastirmaDosyamPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [records, setRecords] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [folders, setFolders] = useState([]);
  const [folder, setFolder] = useState('Tümü');
  const [kind, setKind] = useState('hepsi');
  const [query, setQuery] = useState('');
  const [view, setView] = useState('list');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newFolder, setNewFolder] = useState('');
  const [creating, setCreating] = useState(false);
  const [editingNote, setEditingNote] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const { data: auth } = await supabase.auth.getSession();
      const session = auth?.session;
      if (!session?.user) { router.replace('/'); return; }
      setUser(session.user);
      const [response, folderResult] = await Promise.all([
        fetch('/api/kayitlarim', { headers: { Authorization: `Bearer ${session.access_token}` }, cache: 'no-store' }),
        supabase.from('haber_klasorleri').select('id, ad').eq('user_id', session.user.id).order('ad')
      ]);
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Dosyalar yüklenemedi.');
      setRecords((payload.kayitlar || []).filter((x) => x.kayitli));
      setQuotes(payload.alintilar || []);
      setFolders(folderResult.data || []);
    } catch (e) { setError(e.message || 'Bir hata oluştu.'); }
    finally { setLoading(false); }
  }, [router]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { const initialFolder = new URLSearchParams(window.location.search).get('klasor'); if (initialFolder) setFolder(initialFolder); }, []);

  const filteredRecords = useMemo(() => records.filter((r) => {
    const h = r.haberler || {};
    const text = `${h.baslik || ''} ${h.net_bilgi || ''} ${r.kisisel_not || ''}`.toLocaleLowerCase('tr-TR');
    return (folder === 'Tümü' || (r.klasor || 'Genel') === folder)
      && (kind !== 'notlu' || Boolean(r.kisisel_not?.trim()))
      && (!query.trim() || text.includes(query.toLocaleLowerCase('tr-TR')));
  }), [records, folder, kind, query]);

  const filteredQuotes = useMemo(() => quotes.filter((q) =>
    (folder === 'Tümü' || (q.klasor || 'Genel') === folder)
    && (!query.trim() || `${q.alinti_metni} ${q.haber_basligi}`.toLocaleLowerCase('tr-TR').includes(query.toLocaleLowerCase('tr-TR')))
  ), [quotes, folder, query]);

  async function createFolder(e) {
    e.preventDefault();
    const name = newFolder.trim();
    if (!name || !user || creating) return;
    setCreating(true); setError('');
    const { data, error: dbError } = await supabase.from('haber_klasorleri')
      .insert({ user_id: user.id, ad: name }).select('id, ad').single();
    setCreating(false);
    if (dbError) { setError(dbError.code === '23505' ? 'Bu klasör zaten var.' : dbError.message); return; }
    setFolders((old) => [...old, data].sort((a,b) => a.ad.localeCompare(b.ad, 'tr')));
    setFolder(data.ad); setNewFolder('');
  }

  async function updateRecord(id, updates) {
    setBusyId(id);
    try {
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      const res = await fetch('/api/kayitlarim', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action: 'update', haberId: id, updates })
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(result.error || 'Kayıt güncellenemedi.');
      setRecords((old) => old.map((r) => r.haber_id === id ? { ...r, ...updates } : r));
    } catch (e) { setError(e.message); }
    finally { setBusyId(null); }
  }

  async function deleteQuote(q) {
    if (!window.confirm('Bu alıntıyı kalıcı olarak silmek istiyor musun?')) return;
    setBusyId(q.id);
    try {
      const { data } = await supabase.auth.getSession();
      const res = await fetch('/api/kayitlarim', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data?.session?.access_token}` },
        body: JSON.stringify({ action: 'delete_quote', quoteId: q.id })
      });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(result.error || 'Alıntı silinemedi.');
      setQuotes((old) => old.filter((x) => x.id !== q.id));
    } catch (e) { setError(e.message); }
    finally { setBusyId(null); }
  }

  const total = records.length + quotes.length;
  const folderNames = ['Tümü', 'Genel', ...new Set([...folders.map((f) => f.ad), ...quotes.map((q) => q.klasor).filter((x) => x && x !== 'Genel')]).values()];

  return (
    <main className="min-h-screen bg-[var(--p-bg)] text-[var(--p-ink)]">
      <div className="mx-auto max-w-[1440px] px-4 pb-16 pt-5 sm:px-7 lg:px-10">
        <div className="mb-8 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--p-ink-soft)] transition hover:text-[var(--p-ink)]"><ArrowLeft size={16}/> Perspektif365’e dön</Link>
          <span className="text-[11px] font-bold tracking-[.2em] text-amber-500">PERSPEKTİF365</span>
        </div>

        <header className={`${panel} mb-8 w-full px-5 py-6 sm:px-7 sm:py-8 lg:px-9`}>
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-amber-500"><BookOpen size={14}/> Kişisel araştırma alanı</div>
              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Araştırma Dosyam</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--p-ink-soft)]">Kaydettiğin haberleri, kişisel notlarını ve bağımsız alıntılarını tek bir arşivde düzenle.</p>
            </div>
            <div className="flex gap-2">
              <div className={`${panel} min-w-24 px-4 py-3`}><div className="text-2xl font-semibold tabular-nums">{total}</div><div className="text-[11px] text-[var(--p-ink-soft)]">Toplam öğe</div></div>
              <div className={`${panel} min-w-24 px-4 py-3`}><div className="text-2xl font-semibold tabular-nums">{folders.length}</div><div className="text-[11px] text-[var(--p-ink-soft)]">Klasör</div></div>
            </div>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[230px_minmax(0,1fr)]">
          <aside className="space-y-4">
            <section className={`${panel} p-3`}>
              <div className="mb-2 px-2 text-[10px] font-bold uppercase tracking-[.16em] text-[var(--p-ink-soft)]">Arşiv</div>
              {[
                { id: 'hepsi', label: 'Tüm içerikler', icon: LayoutGrid, count: total },
                { id: 'haberler', label: 'Kaydedilen haberler', icon: Bookmark, count: records.length },
                { id: 'alintilar', label: 'Alıntılarım', icon: Quote, count: quotes.length }
              ].map((item) => {
                const Icon = item.icon;
                return <button key={item.id} onClick={() => setKind(item.id)} className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${kind === item.id ? 'bg-amber-400/15 font-semibold text-amber-500' : 'text-[var(--p-ink-soft)] hover:bg-[var(--p-surface-2)]'}`}><Icon size={16}/><span className="flex-1">{item.label}</span><span className="text-xs tabular-nums opacity-70">{item.count}</span></button>;
              })}
              <button onClick={() => setKind('notlu')} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${kind === 'notlu' ? 'bg-amber-400/15 font-semibold text-amber-500' : 'text-[var(--p-ink-soft)] hover:bg-[var(--p-surface-2)]'}`}><FileText size={16}/> Not eklediklerim</button>
            </section>
            <section className={`${panel} p-4`}>
              <div className="mb-3 flex items-center justify-between"><h2 className="text-xs font-bold">Klasörler</h2><Folder size={15} className="text-amber-500"/></div>
              <div className="space-y-1">
                {folderNames.map((name) => <button key={name} onClick={() => setFolder(name)} className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition ${folder === name ? 'bg-[var(--p-surface-2)] font-semibold text-[var(--p-ink)]' : 'text-[var(--p-ink-soft)] hover:bg-[var(--p-surface-2)]'}`}><span className="flex items-center gap-2"><Folder size={13} className={folder === name ? 'text-amber-500' : 'opacity-60'}/>{name}</span>{folder === name && <span className="h-1.5 w-1.5 rounded-full bg-amber-400"/>}</button>)}
              </div>
              <form onSubmit={createFolder} className="mt-4 border-t border-[var(--p-line)] pt-3">
                <label className="mb-2 block text-[10px] font-bold uppercase tracking-wider text-[var(--p-ink-soft)]">Yeni klasör</label>
                <div className="flex items-center gap-2">
                  <input value={newFolder} onChange={(e) => setNewFolder(e.target.value)} maxLength={40} placeholder="Klasör adı" className={input}/>
                  <button type="submit" disabled={!newFolder.trim() || creating} aria-label="Klasör oluştur" title={creating ? 'Oluşturuluyor…' : 'Klasör oluştur'} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-400 text-slate-950 transition hover:bg-amber-300 disabled:opacity-50">{creating ? <Loader2 size={15} className="animate-spin"/> : <Plus size={17}/>}</button>
                </div>
              </form>
            </section>
          </aside>

          <section className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <div className="relative min-w-[220px] flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--p-ink-soft)]"/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Başlık, not veya alıntıda ara…" className={`${input} pl-9`}/></div>
              <div className="flex rounded-xl border border-[var(--p-line)] p-1"><button onClick={() => setView('list')} aria-label="Liste görünümü" className={`rounded-lg p-2 ${view === 'list' ? 'bg-[var(--p-surface-2)] text-amber-500' : 'text-[var(--p-ink-soft)]'}`}><List size={16}/></button><button onClick={() => setView('grid')} aria-label="Kart görünümü" className={`rounded-lg p-2 ${view === 'grid' ? 'bg-[var(--p-surface-2)] text-amber-500' : 'text-[var(--p-ink-soft)]'}`}><LayoutGrid size={16}/></button></div>
            </div>

            {error && <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-400">{error}</div>}
            {loading ? <div className={`${panel} flex min-h-64 items-center justify-center gap-3 text-sm text-[var(--p-ink-soft)]`}><Loader2 className="animate-spin" size={18}/> Arşivin hazırlanıyor…</div> : (
              <div className={view === 'grid' ? 'grid gap-3 xl:grid-cols-2' : 'space-y-3'}>
                {(kind === 'hepsi' || kind === 'haberler' || kind === 'notlu') && filteredRecords.map((record) => {
                  const h = record.haberler || {};
                  if (!h.id) return null;
                  return <article key={record.haber_id} className={`${panel} p-4 sm:p-5`}>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-[var(--p-ink-soft)]"><Bookmark size={13} className="text-amber-500"/>{h.kategori || 'Haber'}<span>·</span>{new Date(record.updated_at || h.created_at).toLocaleDateString('tr-TR')}</div><div className="flex items-center gap-2"><CustomSelect aria-label="Klasör değiştir" value={record.klasor || 'Genel'} onChange={(e) => updateRecord(record.haber_id, { klasor: e.target.value })} className="max-w-36 rounded-lg border border-[var(--p-line)] bg-[var(--p-surface-2)] px-2 py-1.5 text-xs">{['Genel', ...folders.map((f) => f.ad).filter((x) => x !== 'Genel')].map((n) => <option key={n}>{n}</option>)}</CustomSelect><button onClick={() => updateRecord(record.haber_id, { kayitli: false })} disabled={busyId === record.haber_id} title="Arşivden kaldır" className="rounded-lg p-2 text-[var(--p-ink-soft)] hover:bg-rose-500/10 hover:text-rose-400"><Trash2 size={15}/></button></div></div>
                    <Link href={`/haber/${h.id}`} className="group block"><h3 className="text-base font-semibold leading-snug tracking-tight transition group-hover:text-amber-500">{h.baslik}</h3><p className="mt-2 line-clamp-2 text-sm leading-6 text-[var(--p-ink-soft)]">{h.net_bilgi}</p><span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-amber-500">Haberi aç <ExternalLink size={12}/></span></Link>
                    <div className="mt-4 border-t border-[var(--p-line)] pt-3"><div className="mb-2 flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-wider text-[var(--p-ink-soft)]">Kişisel not</span><button onClick={() => { setEditingNote(record.haber_id); setNoteDraft(record.kisisel_not || ''); }} className="inline-flex items-center gap-1 text-xs font-semibold text-amber-500"><Pencil size={12}/> {record.kisisel_not ? 'Düzenle' : 'Not ekle'}</button></div>{editingNote === record.haber_id ? <div className="space-y-2"><div className="p-chat-composer p-chat-composer-note"><AutoGrowTextarea value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} minRows={1} maxHeight={220} className="p-chat-composer-input" placeholder="Bu haberle ilgili kendi notun…"/><button type="button" onClick={async () => { await updateRecord(record.haber_id, { kisisel_not: noteDraft }); setEditingNote(null); }} className="p-chat-send" aria-label="Araştırma notunu kaydet" title="Kaydet">✓</button></div><div className="flex justify-end gap-2"><button onClick={() => setEditingNote(null)} className="rounded-lg px-3 py-2 text-xs text-[var(--p-ink-soft)]">Vazgeç</button></div></div> : <p className="whitespace-pre-wrap text-sm leading-6 text-[var(--p-ink-soft)]">{record.kisisel_not || 'Henüz kişisel not eklenmemiş.'}</p>}</div>
                  </article>;
                })}
                {(kind === 'hepsi' || kind === 'alintilar') && filteredQuotes.map((q) => <article key={q.id} className={`${panel} p-4 sm:p-5`}>
                  <div className="mb-3 flex items-center justify-between gap-3"><span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-amber-500"><Quote size={13}/> Bağımsız araştırma alıntısı</span><div className="flex items-center gap-2"><span className="text-xs text-[var(--p-ink-soft)]">{q.klasor || 'Genel'}</span><button onClick={() => deleteQuote(q)} disabled={busyId === q.id} aria-label="Alıntıyı sil" className="rounded-lg p-2 text-[var(--p-ink-soft)] hover:bg-rose-500/10 hover:text-rose-400"><Trash2 size={15}/></button></div></div>
                  {q.haber_id ? <Link href={`/haber/${q.haber_id}`} className="group block"><blockquote className="border-l-2 border-amber-400 pl-4 text-sm leading-7 text-[var(--p-ink)] transition group-hover:text-amber-500">{q.alinti_metni}</blockquote><span className="mt-2 inline-flex items-center gap-1 pl-4 text-[11px] font-semibold text-amber-500">İlgili haberi aç <ExternalLink size={11}/></span></Link> : <a href={q.kaynak_url || "#"} target="_blank" rel="noreferrer" className="group block"><blockquote className="border-l-2 border-amber-400 pl-4 text-sm leading-7 text-[var(--p-ink)] transition group-hover:text-amber-500">{q.alinti_metni}</blockquote></a>}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--p-line)] pt-3"><span className="text-xs text-[var(--p-ink-soft)]">Kaynak: {q.haber_basligi}</span><a href={q.kaynak_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-amber-500 hover:underline">Kaynağı aç <ExternalLink size={12}/></a></div>
                </article>)}
                {!((kind === 'hepsi' || kind === 'haberler' || kind === 'notlu') && filteredRecords.length) && !((kind === 'hepsi' || kind === 'alintilar') && filteredQuotes.length) && <div className={`${panel} flex min-h-64 flex-col items-center justify-center px-6 text-center`}><Folder size={28} className="mb-3 text-[var(--p-ink-soft)] opacity-50"/><h3 className="font-semibold">Bu görünümde henüz içerik yok</h3><p className="mt-1 max-w-sm text-sm leading-6 text-[var(--p-ink-soft)]">Haberleri kaydederek veya haber metinlerinden alıntı seçerek kişisel araştırma arşivini oluşturabilirsin.</p><Link href="/" className="mt-4 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950">Gündeme dön</Link></div>}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
