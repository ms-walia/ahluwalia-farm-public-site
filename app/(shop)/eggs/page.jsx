import { outIds } from '@/lib/server/stock';
import Header from '../Header';
import { SITE_URL, WA_NUMBER, PHONE_DISPLAY, FSSAI, INSTAGRAM } from '@/lib/config/site';
import { EGGS } from '@/lib/data/eggs';

const TITLE = 'Cage-free Eggs, Amritsar | Ahluwalia Farm';
const DESC = 'Fresh light brown cage-free eggs from BV 380 hens on farms around Amritsar. Cartons of 12, 25 and 30, delivered in Amritsar. Order on WhatsApp.';
export const metadata = { title: TITLE, description: DESC, alternates: { canonical: SITE_URL + '/eggs' }, openGraph: { title: TITLE, description: DESC, url: SITE_URL + '/eggs', type: 'website', images: [{ url: SITE_URL + '/images/eggs.webp' }] } };

const wa = (m) => 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(m);
const WHY = [
  ['Cage-free hens', 'BV 380 hens raised cage-free on eight farms around Amritsar.'],
  ['Light brown eggs', 'Clean, sturdy shells, packed in clear cartons so you can see every egg.'],
  ['KVK-trained farmers', 'Our farmers are trained through Krishi Vigyan Kendra.'],
  ['Honest label', 'Every carton is sealed with the Ahluwalia Farm label. FSSAI ' + FSSAI + '.'],
];
const FAQ = [
  ['Where do you deliver eggs?', 'Eggs are delivered in Amritsar only, because they are fresh and fragile.'],
  ['How do I order?', 'Message us on WhatsApp with the carton size you want and your area. We confirm the same day.'],
  ['Which cartons do you have?', '12 eggs for ₹239, 25 eggs for ₹449 and 30 eggs for ₹499.'],
  ['Do you sell honey too?', 'Yes. Open the Honey tab at the top. Honey is delivered across India.'],
];

export const dynamic = 'force-dynamic';

export default async function Page() {
  const out = await outIds();
  return (
    <>
      <Header active="/eggs" />
      <main>
        <section className="gk-hero">
          <img className="gk-hero__bg" src="/images/eggs.webp" alt="Clear cartons of light brown Ahluwalia Farm eggs on a sunny kitchen counter" width="1400" height="764" fetchPriority="high" />
          <div className="gk-hero__shade" />
          <div className="gk-hero__txt">
            <p className="gk-kicker">Delivered in Amritsar</p>
            <h1>Fresh cage-free eggs</h1>
            <p className="gk-lead">Light brown eggs from BV 380 hens, packed in clear cartons.</p>
            <div className="gk-cta">
              <a className="gk-btn" href={wa('Hello Ahluwalia Farm, I would like to order eggs in Amritsar.')} target="_blank" rel="noopener">Order on WhatsApp</a>
              <a className="gk-btn gk-btn--ghost" href="#cartons">See the cartons</a>
            </div>
          </div>
        </section>

        <section className="gk-sec" id="cartons">
          <div className="gk-head"><p className="gk-kicker">Three cartons</p><h2>Pick your carton</h2></div>
          <div className="gk-sizes gk-sizes--3">
            {EGGS.map((e) => (
              <article key={e.n} className="gk-card">
                <img src={e.img} alt={e.alt} width="1200" height="655" loading="lazy" />
                <div className="gk-card__b">
                  <span className="gk-price">₹{e.price}</span>
                  <h3>{e.n} eggs</h3>
                  <p>{e.line}</p>
                  <ul className="gk-tick">{e.points.map((p) => <li key={p}>{p}</li>)}</ul>
                  {out.includes('eggs-' + e.n) ? <span className="gk-btn gk-btn--off" aria-disabled="true">Out of stock</span> : <a className="gk-btn" href={wa('Hello Ahluwalia Farm, I would like a carton of ' + e.n + ' eggs in Amritsar.')} target="_blank" rel="noopener">Order in Amritsar · ₹{e.price}</a>}
                </div>
              </article>
            ))}
          </div>
          <p className="gk-note">Eggs are delivered in Amritsar only. Order on WhatsApp and we confirm the same day.</p>
        </section>

        <section className="gk-sec gk-band">
          <div className="gk-head"><p className="gk-kicker">Why our eggs</p><h2>Honest, fresh and local</h2></div>
          <ul className="gk-why">{WHY.map(([t, d]) => <li key={t}><b>{t}</b><p>{d}</p></li>)}</ul>
        </section>

        <section className="gk-sec" id="faq">
          <div className="gk-head"><h2>Questions</h2></div>
          <div className="gk-faq">{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
        </section>

        <section className="gk-sec gk-final">
          <h2>Fresh to your door.</h2>
          <p>Message us your carton size and area in Amritsar.</p>
          <a className="gk-btn" href={wa('Hello Ahluwalia Farm, I would like to order eggs in Amritsar.')} target="_blank" rel="noopener">Order on WhatsApp</a>
          <p className="gk-fine">{PHONE_DISPLAY}</p>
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
