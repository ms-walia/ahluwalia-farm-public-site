'use client';
import { useEffect, useRef, useState } from 'react';

// A drop-down that always opens straight down under its box, with its own scrolling list (not the browser's pop-up that covers the box).
// free = the customer may also type something that is not in the list (used for the city). Otherwise it is a plain choose-one list (the state).
export default function Combo({ id, title, value, onChange, options, free = false, placeholder = '', autoComplete }) {
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1);
  const root = useRef(null), list = useRef(null);
  const typed = free && open && value.trim() ? options.filter((o) => o.toLowerCase().includes(value.trim().toLowerCase())) : options;
  const shown = typed.length ? typed : options;

  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (root.current && !root.current.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);
  useEffect(() => { // show the chosen item inside the list when it opens
    if (!open || !list.current) return;
    const at = shown.indexOf(value), el = list.current.children[at >= 0 ? at : 0];
    if (el) list.current.scrollTop = Math.max(0, el.offsetTop - 6);
    setHi(at);
    list.current.scrollIntoView({ block: 'nearest' }); // if the list is below the visible part of the page, bring it into view
  }, [open]); // eslint-disable-line
  const pick = (o) => { onChange(o); setOpen(false); };
  const key = (e) => {
    if (e.key === 'Escape') { setOpen(false); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!open) { setOpen(true); return; }
      const n = Math.max(0, Math.min(shown.length - 1, hi + (e.key === 'ArrowDown' ? 1 : -1))); setHi(n);
      const el = list.current && list.current.children[n]; if (el) el.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && open && hi >= 0 && shown[hi]) { e.preventDefault(); pick(shown[hi]); }
  };

  return (
    <div className="lbl">
      <span id={id + '-t'}>{title}</span>
      <div className={'combo' + (open ? ' is-open' : '')} ref={root}>
        {free
          ? <input id={id} value={value} onChange={(e) => { onChange(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={key} placeholder={placeholder} autoComplete={autoComplete} role="combobox" aria-expanded={open} aria-controls={id + '-l'} aria-labelledby={id + '-t'} />
          : <button id={id} type="button" className="combo__btn" onClick={() => setOpen(!open)} onKeyDown={key} aria-haspopup="listbox" aria-expanded={open} aria-labelledby={id + '-t ' + id}>{value || placeholder}</button>}
        <button type="button" className="combo__arrow" tabIndex={-1} aria-label={'Show ' + title.toLowerCase() + ' list'} onClick={() => setOpen(!open)}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        {open && (
          <ul className="combo__list" id={id + '-l'} role="listbox" ref={list} aria-labelledby={id + '-t'}>
            {shown.map((o, i) => (
              <li key={o} role="option" aria-selected={o === value} className={(o === value ? 'is-sel ' : '') + (i === hi ? 'is-hi' : '')} onPointerDown={(e) => e.preventDefault()} onClick={() => pick(o)}>{o}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
