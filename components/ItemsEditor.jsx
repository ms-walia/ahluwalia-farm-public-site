'use client';
import { useState } from 'react';
import { RETAIL_PRODUCTS, orderable, packsFor, findRetail } from '@/lib/data/retail';

const label = (g) => (g === 1000 ? '1 kg' : g + ' g');
const products = RETAIL_PRODUCTS.filter(orderable);

// Edit the jars of a retailer order: change quantities, remove a line, add another jar. Used by the retailer and the admin.
// value: [{ id, grams, qty }]
export default function ItemsEditor({ value, onChange }) {
  const [pid, setPid] = useState(products[0].id);
  const [grams, setGrams] = useState(packsFor(products[0]).at(-1).grams);
  const packs = packsFor(findRetail(pid));
  const set = (i, qty) => onChange(value.map((l, n) => (n === i ? { ...l, qty: Math.max(0, Math.min(500, qty)) } : l)).filter((l) => l.qty > 0));
  function add() {
    const i = value.findIndex((l) => l.id === pid && l.grams === grams);
    onChange(i >= 0 ? value.map((l, n) => (n === i ? { ...l, qty: Math.min(500, l.qty + 1) } : l)) : [...value, { id: pid, grams, qty: 1 }]);
  }
  return (
    <div className="ed">
      <ul className="ed-lines">
        {value.map((l, i) => (
          <li key={l.id + l.grams}>
            <span className="ed-name">{findRetail(l.id)?.name || l.id}<small> · {label(l.grams)}</small></span>
            <span className="ed-step"><button type="button" onClick={() => set(i, l.qty - 1)} aria-label="One fewer">−</button><output>{l.qty}</output><button type="button" onClick={() => set(i, l.qty + 1)} aria-label="One more">+</button></span>
            <button type="button" className="ed-rm" onClick={() => set(i, 0)}>Remove</button>
          </li>
        ))}
        {!value.length && <li className="ed-empty">No jars left. Add one below.</li>}
      </ul>
      <div className="ed-add">
        <select aria-label="Product" value={pid} onChange={(e) => { setPid(e.target.value); setGrams(packsFor(findRetail(e.target.value)).at(-1).grams); }}>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <select aria-label="Pack size" value={grams} onChange={(e) => setGrams(Number(e.target.value))}>{packs.map((k) => <option key={k.grams} value={k.grams}>{k.label}</option>)}</select>
        <button type="button" onClick={add}>Add jar</button>
      </div>
    </div>
  );
}
