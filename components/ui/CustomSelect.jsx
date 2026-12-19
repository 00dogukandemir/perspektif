'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';

function readOptions(children) {
  return React.Children.toArray(children).flatMap((child) => {
    if (!React.isValidElement(child)) return [];
    if (child.type === 'optgroup') {
      return [{ label: child.props.label, options: readOptions(child.props.children) }];
    }
    if (child.type === 'option') {
      return [{ value: String(child.props.value ?? child.props.children ?? ''), label: child.props.children, disabled: !!child.props.disabled }];
    }
    return [];
  });
}

export default function CustomSelect({ value, onChange, children, className = '', 'aria-label': ariaLabel, disabled = false, placeholder = 'Seçim yapın', searchable }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [alignRight, setAlignRight] = useState(false);
  const rootRef = useRef(null);
  const options = useMemo(() => readOptions(children), [children]);
  const flat = useMemo(() => options.flatMap((item) => item.options || [item]), [options]);
  const selected = flat.find((item) => item.value === String(value ?? ''));
  const showSearch = searchable ?? flat.length > 8;
  const filtered = useMemo(() => {
    if (!query.trim()) return options;
    const q = query.toLocaleLowerCase('tr');
    return options.map((group) => group.options
      ? { ...group, options: group.options.filter((item) => String(item.label).toLocaleLowerCase('tr').includes(q)) }
      : group).filter((item) => item.options ? item.options.length : String(item.label).toLocaleLowerCase('tr').includes(q));
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const close = (event) => { if (!rootRef.current?.contains(event.target)) setOpen(false); };
    const key = (event) => { if (event.key === 'Escape') { setOpen(false); setQuery(''); } };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', key); };
  }, [open]);

  const choose = (item) => {
    if (item.disabled) return;
    onChange?.({ target: { value: item.value } });
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={rootRef} className="p-custom-select relative min-w-0">
      <button type="button" disabled={disabled} aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={open}
        onClick={(event) => { const rect = event.currentTarget.getBoundingClientRect(); setAlignRight(rect.left + Math.min(320, window.innerWidth - 28) > window.innerWidth - 12); setOpen((v) => !v); }}
        className={`p-custom-select-trigger group flex min-h-9 w-full items-center justify-between gap-2 rounded-full px-3 py-1.5 text-left text-xs font-semibold transition ${className}`}>
        <span className={selected ? 'truncate' : 'truncate opacity-65'}>{selected?.label ?? placeholder}</span>
        <svg className={`h-4 w-4 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </button>
      {open && (
        <div className={`p-custom-select-menu absolute top-[calc(100%+7px)] z-[100] overflow-hidden rounded-2xl border shadow-xl ${alignRight ? 'right-0' : 'left-0'}`} role="presentation">
          {showSearch && <div className="border-b p-2"><input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Seçeneklerde ara…" className="p-custom-select-search w-full rounded-lg px-2.5 py-2 text-xs outline-none" /></div>}
          <div className="max-h-64 overflow-y-auto p-1.5" role="listbox" aria-label={ariaLabel}>
            {filtered.map((item, index) => item.options ? (
              <div key={item.label || index}>
                <div className="px-2.5 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider opacity-55">{item.label}</div>
                {item.options.map((option) => <Option key={option.value} item={option} selected={String(value ?? '') === option.value} choose={choose}/>)}
              </div>
            ) : <Option key={item.value} item={item} selected={String(value ?? '') === item.value} choose={choose}/>)}
            {!filtered.length && <div className="px-3 py-5 text-center text-xs opacity-55">Sonuç bulunamadı.</div>}
          </div>
        </div>
      )}
    </div>
  );
}

function Option({ item, selected, choose }) {
  return <button type="button" role="option" aria-selected={selected} disabled={item.disabled} onClick={() => choose(item)}
    className={`p-custom-select-option flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs transition ${selected ? 'is-selected' : ''}`}>
    <span className="min-w-0 truncate">{item.label}</span>{selected && <span aria-hidden="true">✓</span>}
  </button>;
}
