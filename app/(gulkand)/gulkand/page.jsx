import { SITE_URL, WA_NUMBER, PHONE_DISPLAY, FSSAI, INSTAGRAM } from '@/lib/config/site';

const TITLE = 'Honey Rose Gulkand | Ahluwalia Farm';
const DESC = 'Honey Rose Gulkand from Ahluwalia Farm, Amritsar. Rose petals and raw honey in a jar, in 250 g and 400 g. Ask for price and availability on WhatsApp.';
export const metadata = {
  title: TITLE, description: DESC,
  alternates: { canonical: SITE_URL + '/gulkand' },
  openGraph: { title: TITLE, description: DESC, url: SITE_URL + '/gulkand', type: 'website', images: [{ url: SITE_URL + '/images/gulkand-400-wide.webp', width: 1376, height: 768 }] },
};

const wa = (msg) => 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(msg);
const SIZES = [
  { g: '250 g', img: '/images/gulkand-250-wide.webp', line: 'A jar for trying it, or for the kitchen shelf.', msg: 'Hello Ahluwalia Farm, I would like to know the price and availability of Honey Rose Gulkand 250 g.' },
  { g: '400 g', img: '/images/gulkand-400-wide.webp', line: 'The bigger jar, for families and for gifting.', msg: 'Hello Ahluwalia Farm, I would like to know the price and availability of Honey Rose Gulkand 400 g.' },
];
const USES = [
  ['A spoonful, as it is', 'Take a small spoonful after a meal, the way gulkand has been enjoyed for generations.'],
  ['In cold milk', 'Stir a spoon into a glass of cold milk, or into lassi, for a rose drink.'],
  ['On the table', 'Spread it on bread or parathas, or spoon it over ice cream, kulfi and falooda.'],
  ['In sweets and drinks', 'Add it to thandai, phirni, cakes and sherbet for a soft rose flavour.'],
];
const WHY = [
  ['Our own raw honey', 'Made with honey from our hives. Raw and unprocessed, never heated hard.'],
  ['Real rose petals', 'You can see the petals in the jar. Nothing is blended away.'],
  ['Small batches', 'Made on the farm in Punjab and packed in glass.'],
  ['Honest label', 'Net weight and details are printed on every jar. FSSAI licence ' + FSSAI + '.'],
];
const FAQ = [
  ['Is it ready to eat?', 'Yes. Open the jar and use a clean, dry spoon.'],
  ['How do I keep it?', 'Close the lid tightly after every use, keep it in a cool, dry place and always use a dry spoon.'],
  ['Which sizes do you have?', '250 g and 400 g glass jars.'],
  ['How do I order?', 'Message us on WhatsApp. We will tell you the price, whether it is in stock, and how we can send it to you.'],
  ['Are you a shop or café wanting it in bulk?', 'Yes, we supply retail partners. Ask us on WhatsApp for the retailer login.'],
];

export default function Page() {
  const ld = { '@context': 'https://schema.org', '@type': 'Product', name: 'Honey Rose Gulkand', brand: { '@type': 'Brand', name: 'Ahluwalia Farm' }, description: DESC, image: [SITE_URL + '/images/gulkand-400-wide.webp', SITE_URL + '/images/gulkand-250-wide.webp'], url: SITE_URL + '/gulkand' };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      <header className="gk-bar">
        <a className="gk-brand" href="/"><img src="/images/farm-logo.webp" alt="" width="44" height="44" /><span>Ahluwalia Farm</span></a>
        <nav aria-label="Page"><a href="#sizes">Sizes</a><a href="#use">Ways to enjoy</a><a href="#faq">Questions</a><a className="gk-pill" href={wa('Hello Ahluwalia Farm, I would like to order Honey Rose Gulkand.')} target="_blank" rel="noopener">WhatsApp</a></nav>
      </header>

      <main>
        <section className="gk-hero">
          <img className="gk-hero__bg" src="/images/gulkand-400-wide.webp" alt="A jar of Ahluwalia Farm Honey Rose Gulkand with dried rose petals on a wooden table" width="1376" height="768" fetchPriority="high" />
          <div className="gk-hero__shade" />
          <div className="gk-hero__txt">
            <p className="gk-kicker">New from the farm</p>
            <h1>Honey Rose Gulkand</h1>
            <p className="gk-lead">Rose petals and raw honey, together in a jar. Sweet, soft and full of rose.</p>
            <div className="gk-cta">
              <a className="gk-btn" href={wa('Hello Ahluwalia Farm, I would like to order Honey Rose Gulkand.')} target="_blank" rel="noopener">Ask on WhatsApp</a>
              <a className="gk-btn gk-btn--ghost" href="#sizes">See the sizes</a>
            </div>
          </div>
        </section>

        <section className="gk-sec gk-intro">
          <h2>What is gulkand?</h2>
          <p>Gulkand is a traditional Indian rose preserve. Rose petals are mixed with sweetener and left to turn soft and jammy. Ours is made with our own raw honey, so the taste is rose first, honey second, and nothing artificial.</p>
        </section>

        <section className="gk-sec" id="sizes">
          <div className="gk-head"><p className="gk-kicker">Two jars</p><h2>Pick your size</h2></div>
          <div className="gk-sizes">
            {SIZES.map((s) => (
              <article key={s.g} className="gk-card">
                <img src={s.img} alt={"Honey Rose Gulkand " + s.g + " jar"} width="1376" height="768" loading="lazy" />
                <div className="gk-card__b">
                  <h3>{s.g}</h3>
                  <p>{s.line}</p>
                  <a className="gk-btn" href={wa(s.msg)} target="_blank" rel="noopener">Ask price for {s.g}</a>
                </div>
              </article>
            ))}
          </div>
          <p className="gk-note">Price and stock change, so we confirm them with you on WhatsApp.</p>
        </section>

        <section className="gk-sec gk-band">
          <div className="gk-head"><p className="gk-kicker">Why Ahluwalia Farm</p><h2>Made the way we make our honey</h2></div>
          <ul className="gk-why">{WHY.map(([t, d]) => <li key={t}><b>{t}</b><p>{d}</p></li>)}</ul>
        </section>

        <section className="gk-sec" id="use">
          <div className="gk-head"><p className="gk-kicker">In the kitchen</p><h2>Ways to enjoy it</h2></div>
          <ol className="gk-uses">{USES.map(([t, d], i) => <li key={t}><span>{i + 1}</span><div><b>{t}</b><p>{d}</p></div></li>)}</ol>
        </section>

        <section className="gk-sec gk-split">
          <img src="/images/gulkand-250-wide.webp" alt="Honey Rose Gulkand 250 g jar with rose petals" width="1376" height="768" loading="lazy" />
          <div>
            <p className="gk-kicker">Shops and cafés</p>
            <h2>Want it in your store?</h2>
            <p>We supply retail partners with honey and, soon, gulkand. Message us and we will set up your retailer login.</p>
            <a className="gk-btn gk-btn--ghost" href="/retail">Retailer login</a>
          </div>
        </section>

        <section className="gk-sec" id="faq">
          <div className="gk-head"><h2>Questions</h2></div>
          <div className="gk-faq">{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
        </section>

        <section className="gk-sec gk-final">
          <h2>Taste the rose.</h2>
          <p>Message us for price, stock and delivery.</p>
          <a className="gk-btn" href={wa('Hello Ahluwalia Farm, I would like to order Honey Rose Gulkand.')} target="_blank" rel="noopener">Order on WhatsApp</a>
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
