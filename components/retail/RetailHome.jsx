'use client';
import Link from 'next/link';
import { RETAIL_PRODUCTS, BULK_KG, orderable } from '@/lib/data/retail';
import { PHONE_DISPLAY, WA_NUMBER } from '@/lib/config/site';
import { useRetail } from './RetailProvider';
import BulkMeter from './BulkMeter';

const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const STEPS = [
  ['Pick your jars', 'Choose a flavour and pack size. Any mix counts.'],
  ['Check your rate', 'Reach ' + BULK_KG + ' kg in total for our lower rate.'],
  ['Send on WhatsApp', 'Your order opens in WhatsApp with your name and address filled in.'],
  ['We arrange delivery', 'We confirm the order and plan delivery with you.'],
];

export default function RetailHome() {
  const { user, count, priced, out } = useRetail();
  const honeys = RETAIL_PRODUCTS.filter((p) => !p.cat && orderable(p) && !out.includes(p.id));
  return (
    <>
      <section className="rt-hero">
        <div className="rt-hero__txt">
          <p className="rt-kicker">Welcome back</p>
          <h1>{user.name}</h1>
          {user.address && <p className="rt-addr"><svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>{user.address}</p>}
          <p className="rt-lead">Wholesale honey at retailer rates. Order {BULK_KG} kg or more, in any mix of flavours, for our best price.</p>
          <div className="rt-cta">
            <Link className="rt-btn" href="/retail/products">Shop the price list</Link>
            {count > 0 && <Link className="rt-btn rt-btn--ghost" href="/retail/order">View my order ({count})</Link>}
          </div>
        </div>
        <div className="rt-hero__img"><img src="/images/m-trio.webp" alt="Ahluwalia Farm honey jars in a wildflower meadow" width="900" height="700" fetchpriority="high" /></div>
      </section>

      <section className="rt-sec">
        <div className="rt-sec__head"><h2>Your rate at a glance</h2><p>The price per kg drops once your order reaches {BULK_KG} kg in total.</p></div>
        <div className="rt-card rt-glance"><BulkMeter /><p className="rt-fine">{priced ? 'Current order: ' + inr(priced.subtotal) : 'Nothing in your order yet.'}</p></div>
      </section>

      <section className="rt-sec">
        <div className="rt-sec__head"><h2>Our honeys</h2><Link href="/retail/products" className="rt-more">See all prices</Link></div>
        <div className="rt-tiles">
          {honeys.map((p) => (
            <Link key={p.id} href="/retail/products" className="rt-tile">
              <img src={p.image} alt={p.alt} width="400" height="400" loading="lazy" />
              <b>{p.name}</b>
              <span>from {inr(p.rate.bulk)}/kg</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="rt-sec">
        <div className="rt-sec__head"><h2>How ordering works</h2></div>
        <ol className="rt-steps">{STEPS.map(([t, d], i) => <li key={t} className="rt-card"><span>{i + 1}</span><b>{t}</b><p>{d}</p></li>)}</ol>
      </section>

      <section className="rt-sec rt-help">
        <div className="rt-card"><h2>Need something else?</h2><p>Mustard oil, gulkand and turmeric are out of stock for now. Ask us and we will tell you when they are back.</p><a className="rt-btn rt-btn--ghost" href={'https://wa.me/' + WA_NUMBER} target="_blank" rel="noopener">WhatsApp {PHONE_DISPLAY}</a></div>
      </section>
    </>
  );
}
