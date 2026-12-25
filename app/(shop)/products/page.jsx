import { outIds } from '@/lib/server/stock';
import Header from '../Header';
import { SITE_URL, WA_NUMBER, FSSAI, INSTAGRAM } from '@/lib/config/site';
import { HONEY, discounted } from '@/lib/data/catalog';
import { EGGS } from '@/lib/data/eggs';
import HoneyAdd from './HoneyAdd';

const TITLE = 'Raw Honey Price List and Sizes | All products | Ahluwalia Farm';
const DESC = 'Prices and sizes for six raw honeys, Honey Rose Gulkand and cage-free eggs from Ahluwalia Farm. Honey and gulkand delivered across India.';
export const metadata = { title: TITLE, description: DESC, alternates: { canonical: SITE_URL + '/products' } };

const inr = (n) => '₹' + n.toLocaleString('en-IN');
const IMG = { multiflora: '/images/m-multi.webp', mustard: '/images/m-mustard.webp', jamun: '/images/m-jamun.webp', ajwain: '/images/m-ajwain.webp', kashmiri: '/images/m-kashmiri.webp', blackforest: '/images/m-blackforest-500.webp' };
const SIZE = { 250: '250 g', 500: '500 g', 1000: '1 kg' };
const wa = (m) => 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(m);

const honey = Object.entries(HONEY).map(([id, h]) => ({
  id, name: h.name + ' Honey', img: IMG[id], href: '/#tickets', cta: 'Order honey',
  rows: Object.entries(h.mrp).map(([g, mrp]) => [SIZE[g], mrp, discounted(mrp)]),
  pk: Object.entries(h.mrp).map(([g, mrp]) => [+g, SIZE[g], mrp, discounted(mrp)]),
}));

export const dynamic = 'force-dynamic';

export default async function Page() {
  const out = await outIds();
  return (
    <>
      <Header active="/products" />
      <main>
        <section className="gk-sec gk-phead">
          <p className="gk-kicker">The full list</p>
          <h1>All products</h1>
          <p className="gk-lead2">Honey is 10% off and delivered across India. Eggs are delivered in Amritsar only.</p>
        </section>

        <section className="gk-sec gk-plist" aria-label="Honey">
          <div className="gk-head"><h2>Honey</h2><a className="gk-more" href="/#tickets">Order honey</a></div>
          <div className="gk-pgrid">
            {honey.map((p) => (
              <article key={p.id} className="gk-pcard">
                <a href={p.href}><img src={p.img} alt={p.name + ' jar'} width="900" height="983" loading="lazy" /></a>
                <div className="gk-pcard__b">
                  <h3>{p.name}</h3>
                  <ul className="gk-prices">{p.rows.map(([s, mrp, now]) => <li key={s}><span>{s}</span><span><s>{inr(mrp)}</s> <b>{inr(now)}</b></span></li>)}</ul>
                  {out.includes(p.id) ? <span className="gk-btn gk-btn--sm gk-btn--off" aria-disabled="true">Out of stock</span> : <HoneyAdd id={p.id} name={p.name.replace(' Honey', '')} rows={p.pk} />}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="gk-sec gk-plist" aria-label="Gulkand">
          <div className="gk-head"><h2>Gulkand</h2><a className="gk-more" href="/gulkand">See the page</a></div>
          <div className="gk-pgrid">
            <article className="gk-pcard">
              <a href="/gulkand"><img src="/images/gulkand-250.webp" alt="Honey Rose Gulkand 250 g jar" width="800" height="800" loading="lazy" /></a>
              <div className="gk-pcard__b">
                <h3>Honey Rose Gulkand</h3>
                <ul className="gk-prices"><li><span>250 g</span><span>Ask on WhatsApp</span></li><li><span>400 g</span><span>Ask on WhatsApp</span></li></ul>
                {out.includes('gulkand-250') && out.includes('gulkand-400') ? <span className="gk-btn gk-btn--sm gk-btn--off" aria-disabled="true">Out of stock</span> : <a className="gk-btn gk-btn--sm" href="/gulkand">See gulkand</a>}
              </div>
            </article>
          </div>
        </section>

        <section className="gk-sec gk-plist" aria-label="Eggs">
          <div className="gk-head"><h2>Eggs</h2><a className="gk-more" href="/eggs">See the page</a></div>
          <div className="gk-pgrid">
            {EGGS.map((e) => (
              <article key={e.n} className="gk-pcard">
                <a href="/eggs"><img src={e.img} alt={e.alt} width="1200" height="655" loading="lazy" /></a>
                <div className="gk-pcard__b">
                  <h3>{e.n} eggs</h3>
                  <ul className="gk-prices"><li><span>Carton</span><b>{inr(e.price)}</b></li><li><span>Delivery</span><span>Amritsar only</span></li></ul>
                  {out.includes('eggs-' + e.n) ? <span className="gk-btn gk-btn--sm gk-btn--off" aria-disabled="true">Out of stock</span> : <a className="gk-btn gk-btn--sm" href={wa('Hello Ahluwalia Farm, I would like a carton of ' + e.n + ' eggs in Amritsar.')} target="_blank" rel="noopener">Order on WhatsApp</a>}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="gk-sec gk-final">
          <h2>Shop or café?</h2>
          <p>We supply retail partners at wholesale rates.</p>
          <a className="gk-btn" href="/retail">Retailer login</a>
        </section>
      </main>
      <footer className="gk-foot">
        <div><b>Ahluwalia Farm</b><p>Raw honey, cage-free eggs and gulkand. Amritsar, Punjab.</p></div>
        <div><a href="/">Home</a> · <a href={INSTAGRAM} target="_blank" rel="noopener">Instagram</a> · <a href="/policy/privacy">Privacy</a></div>
        <p className="gk-fine">FSSAI {FSSAI}</p>
      </footer>
    </>
  );
}
