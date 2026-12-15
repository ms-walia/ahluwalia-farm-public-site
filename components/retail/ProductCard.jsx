'use client';
import { useState } from 'react';
import { SELL_DISCOUNT, packsFor, BULK_KG, orderable, packPrice } from '@/lib/data/retail';
import { useRetail } from './RetailProvider';

const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

export default function ProductCard({ p }) {
  const { cart, setQty, priced } = useRetail();
  const [grams, setGrams] = useState(packsFor(p).at(-1).grams);
  const can = orderable(p);
  const bulk = !!priced?.bulk;
  const key = p.id + ':' + grams, q = cart[key] || 0;
  const inBasket = packsFor(p).reduce((t, k) => t + (cart[p.id + ':' + k.grams] || 0), 0);
  return (
    <article className={'rt-prod' + (can ? '' : ' is-out')}>
      <div className="rt-prod__img">
        {p.images ? <div className="rt-prod__duo" role="img" aria-label={p.alt}>{p.images.map((m) => <figure key={m.src}><img src={m.src} alt="" width="400" height="400" loading="lazy" /><figcaption>{m.label}</figcaption></figure>)}</div> : p.image ? <img src={p.image} alt={p.alt} width="600" height="600" loading="lazy" /> : <div className="rt-prod__ph" aria-hidden="true"><span>{p.name}</span></div>}
        {!can && <span className="rt-tag rt-tag--out">Out of stock{p.note ? ' · ' + p.note : ''}</span>}
        {can && inBasket > 0 && <span className="rt-tag rt-tag--in">{inBasket} in order</span>}
      </div>
      <div className="rt-prod__body">
        <h3>{p.name}</h3>
        <p className="rt-prod__blurb">{p.blurb}</p>
        {can ? (
          <>
            <div className="rt-packs" style={{ gridTemplateColumns: `repeat(${packsFor(p).length}, 1fr)` }} role="radiogroup" aria-label={'Pack size for ' + p.name}>
              {packsFor(p).map((k) => (
                <button key={k.grams} type="button" role="radio" aria-checked={grams === k.grams} className={grams === k.grams ? 'is-on' : ''} onClick={() => setGrams(k.grams)}>{k.label}</button>
              ))}
            </div>
            {(() => { const price = packPrice(p, grams, bulk), mrp = p.mrp[grams], profit = mrp - price, off = mrp ? (profit / mrp) * 100 : 0, gain = price ? (profit / price) * 100 : 0, sell = mrp - SELL_DISCOUNT, sellProfit = sell - price, sellGain = price ? (sellProfit / price) * 100 : 0; return (
              <dl className="rt-math" aria-label={'Prices for ' + p.name + ' ' + (grams === 1000 ? '1 kg' : grams + ' g')}>
                <div><dt>MRP</dt><dd><s>{inr(mrp)}</s> <em>{off.toFixed(1)}% off</em></dd></div>
                <div className="rt-math__you"><dt>You pay</dt><dd>{inr(price)} <em>{gain.toFixed(1)}% profit</em></dd></div>
                <div><dt>Profit at MRP</dt><dd>{inr(profit)} per jar</dd></div>
                <div className="rt-math__sell"><dt>Sell at</dt><dd>{inr(sell)} <em>{inr(SELL_DISCOUNT)} off MRP</em></dd></div>
                <div className="rt-math__sellp"><dt>Profit when sold</dt><dd>{inr(sellProfit)} <em>{sellGain.toFixed(1)}% profit</em></dd></div>
              </dl>); })()}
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
