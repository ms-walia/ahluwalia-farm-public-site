'use client';
import { useState } from 'react';
import { PACKS, BULK_KG, orderable, packPrice } from '@/lib/data/retail';
import { useRetail } from './RetailProvider';

const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

export default function ProductCard({ p }) {
  const { cart, setQty, priced } = useRetail();
  const [grams, setGrams] = useState(1000);
  const can = orderable(p);
  const bulk = !!priced?.bulk;
  const key = p.id + ':' + grams, q = cart[key] || 0;
  const inBasket = PACKS.reduce((t, k) => t + (cart[p.id + ':' + k.grams] || 0), 0);
  return (
    <article className={'rt-prod' + (can ? '' : ' is-out')}>
      <div className="rt-prod__img">
        {p.image ? <img src={p.image} alt={p.alt} width="600" height="600" loading="lazy" /> : <div className="rt-prod__ph" aria-hidden="true"><span>{p.name}</span></div>}
        {!can && <span className="rt-tag rt-tag--out">Out of stock{p.note ? ' · ' + p.note : ''}</span>}
        {can && inBasket > 0 && <span className="rt-tag rt-tag--in">{inBasket} in order</span>}
      </div>
      <div className="rt-prod__body">
        <h3>{p.name}</h3>
        <p className="rt-prod__blurb">{p.blurb}</p>
        {can ? (
          <>
            <div className="rt-packs" role="radiogroup" aria-label={'Pack size for ' + p.name}>
              {PACKS.map((k) => (
                <button key={k.grams} type="button" role="radio" aria-checked={grams === k.grams} className={grams === k.grams ? 'is-on' : ''} onClick={() => setGrams(k.grams)}>{k.label}</button>
              ))}
            </div>
            <div className="rt-prod__price">
              <b>{inr(packPrice(p, grams, bulk))}</b><span> per jar</span>
              <small>MRP {inr(p.mrp[grams])}</small>
            </div>
            <p className="rt-prod__rate">{inr(p.rate.small)}/kg · {inr(p.rate.bulk)}/kg at {BULK_KG} kg or more</p>
            <div className="rt-step" aria-label={'Quantity of ' + p.name + ' ' + (grams === 1000 ? '1 kg' : grams + ' g')}>
              <button type="button" onClick={() => setQty(key, q - 1)} disabled={!q} aria-label="One fewer">−</button>
              <output>{q}</output>
              <button type="button" onClick={() => setQty(key, q + 1)} aria-label="One more">+</button>
            </div>
          </>
        ) : <p className="rt-prod__out">We will let you know when this is back.</p>}
      </div>
    </article>
  );
}
