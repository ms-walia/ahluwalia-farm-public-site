'use client';
import Link from 'next/link';
import { useState } from 'react';
import { WA_NUMBER } from '@/lib/config/site';
import { RETAIL_PRODUCTS, orderable } from '@/lib/data/retail';
import { useRetail } from './RetailProvider';
import ProductCard from './ProductCard';
import BulkMeter from './BulkMeter';

const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

const TABS = [['honey', 'Honey'], ['gulkand', 'Gulkand'], ['eggs', 'Eggs'], ['all', 'All products']];
const cat = (p) => (p.id === 'gulkand' ? 'gulkand' : /honey/i.test(p.name) ? 'honey' : 'more');

export default function ProductsView() {
  const { priced, count } = useRetail();
  const [tab, setTab] = useState('honey');
  const list = RETAIL_PRODUCTS.filter((p) => tab === 'all' || cat(p) === tab);
  const inStock = list.filter(orderable), out = list.filter((p) => !orderable(p));
  return (
    <>
      <div className="rt-pagehead"><h1>Price list</h1><p className="rt-lead">Pick a pack size, then use + to add jars. Prices change to the {20} kg rate by themselves.</p></div>
      <div className="rt-tabs" role="tablist" aria-label="Product type">
        {TABS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'is-on' : ''} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      {tab === 'eggs' && (
        <div className="rt-card rt-empty"><h2>Farm eggs</h2><p className="rt-lead">Egg rates for retailers are shared on WhatsApp. Message us and we will send today's rate.</p>
          <a className="rt-btn rt-btn--wa" href={'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent('Hello, I am a retailer. Please share the egg rate.')} target="_blank" rel="noopener">Ask egg rate on WhatsApp</a></div>
      )}
      {inStock.length > 0 && <section className="rt-grid" aria-label="In stock">{inStock.map((p) => <ProductCard key={p.id} p={p} />)}</section>}
      {out.length > 0 && <><div className="rt-pagehead rt-pagehead--sub"><h2>{inStock.length ? 'Out of stock for now' : 'Not available for now'}</h2></div>
      <section className="rt-grid rt-grid--out" aria-label="Out of stock">{out.map((p) => <ProductCard key={p.id} p={p} />)}</section></>}
      <div className={'rt-bar' + (count ? ' is-show' : '')} aria-hidden={!count}>
        <div className="rt-bar__in">
          <div className="rt-bar__meter"><BulkMeter compact /></div>
          <div className="rt-bar__sum"><b>{priced ? inr(priced.subtotal) : '₹0'}</b><small>{count} {count === 1 ? 'jar' : 'jars'}</small></div>
          <Link className="rt-btn" href="/retail/order" tabIndex={count ? 0 : -1}>Review order</Link>
        </div>
      </div>
    </>
  );
}
