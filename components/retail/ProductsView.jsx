'use client';
import Link from 'next/link';
import { RETAIL_PRODUCTS, orderable } from '@/lib/data/retail';
import { useRetail } from './RetailProvider';
import ProductCard from './ProductCard';
import BulkMeter from './BulkMeter';

const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

export default function ProductsView() {
  const { priced, count } = useRetail();
  const inStock = RETAIL_PRODUCTS.filter(orderable), out = RETAIL_PRODUCTS.filter((p) => !orderable(p));
  return (
    <>
      <div className="rt-pagehead"><h1>Price list</h1><p className="rt-lead">Pick a pack size, then use + to add jars. Prices change to the {20} kg rate by themselves.</p></div>
      <section className="rt-grid" aria-label="In stock">{inStock.map((p) => <ProductCard key={p.id} p={p} />)}</section>
      <div className="rt-pagehead rt-pagehead--sub"><h2>Out of stock for now</h2></div>
      <section className="rt-grid rt-grid--out" aria-label="Out of stock">{out.map((p) => <ProductCard key={p.id} p={p} />)}</section>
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
