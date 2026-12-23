'use client';
import { useState } from 'react';
import Script from 'next/script';

// Pick a size and add to the cart right on the All products page. Uses the same cart and login as the Honey page.
export default function HoneyAdd({ id, name, rows }) {
  const [sel, setSel] = useState(rows.length > 1 ? rows[1][0] : rows[0][0]);
  const [done, setDone] = useState(false);
  const row = rows.find((r) => r[0] === sel) || rows[0];
  const add = () => {
    const AF = window.AF; if (!AF) return;
    const [grams, label, mrp, now] = row;
    AF.requireLogin(() => {
      AF.cart.add({ id: 'honey-' + id + '-' + grams, name: name + ' honey', size: label, grams, mrp, price: now });
      setDone(true); setTimeout(() => setDone(false), 3000);
      try { const n = AF.cart.count(); const c = document.getElementById('cartcount'); if (c) { c.textContent = n; c.hidden = false; } } catch {}
    }, 'Log in to add this to your cart.');
  };
  return (
    <div className="gk-add">
      <Script id="af-js" src="/js/af.js" strategy="afterInteractive" />
      <div className="gk-chips" role="radiogroup" aria-label={name + ' size'}>
        {rows.map((r) => <button key={r[0]} type="button" role="radio" aria-checked={r[0] === sel} className={'gk-chip' + (r[0] === sel ? ' is-on' : '')} onClick={() => setSel(r[0])}>{r[1]}</button>)}
      </div>
      <button type="button" className="gk-btn gk-btn--sm" onClick={add}>Add to cart · ₹{row[3].toLocaleString('en-IN')}</button>
      {done && <p className="gk-added" role="status">Added. <a href="/cart">View cart</a></p>}
    </div>
  );
}
