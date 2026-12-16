import NavScript from './NavScript';

// The top bar is the same on every page: this is the Honey page's bar, with the same links, cart and menu.
export default function Header({ active }) {
  const cur = (h) => (active === h ? { 'aria-current': 'page' } : {});
  return (
    <header id="navigation">
      <a className="nav__logo" href="/" aria-label="Ahluwalia Farm, home"><img src="/images/farm-logo.webp" alt="" width="360" height="364" /><span className="nav__name"><span>Ahluwalia</span><span>Farm</span></span></a>
      <nav aria-label="Main">
        <ul className="nav__links">
          <li><a className="m-link" href="/" {...cur('/')}>Honey</a></li>
          <li><a className="m-link" href="/gulkand" {...cur('/gulkand')}>Gulkand</a></li>
          <li><a className="m-link" href="/eggs" {...cur('/eggs')}>Eggs</a></li>
          <li><a className="m-link" href="/products" {...cur('/products')}>All products</a></li>
          <li><a className="m-link" href="/#partners">Retail</a></li>
          <li><a className="m-link" href="/#faq">FAQ</a></li>
        </ul>
      </nav>
      <div className="nav__actions">
        <a className="nav__cart" href="/cart" aria-label="Cart"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6L5 8zM9 8V6a3 3 0 016 0v2" /></svg><span className="nav__count" id="cartcount" hidden>0</span></a>
        <a className="m-btn nav__cta" href="/#tickets"><span className="m-btn__label">Order</span></a>
        <button className="m-iconbtn nav__menu" type="button" aria-expanded="false" aria-controls="menu" aria-label="Open menu"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 8h16M4 16h16" /></svg></button>
      </div>
      <div className="menu" id="menu" inert aria-label="Menu">
        <button className="m-iconbtn menu__close" type="button" aria-label="Close menu"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
        <ul>
          <li><a href="/">Honey</a></li>
          <li><a href="/#tickets">Order honey</a></li>
          <li><a href="/gulkand">Gulkand</a></li>
          <li><a href="/eggs">Eggs</a></li>
          <li><a href="/products">All products</a></li>
          <li><a href="/#zones">Origins</a></li>
          <li><a href="/#food">Rate list</a></li>
          <li><a href="/#partners">Retail</a></li>
          <li><a href="/#faq">FAQ</a></li>
          <li><a href="/#contact">Contact</a></li>
          <li><a href="/retail">Retailer login</a></li>
        </ul>
        <p className="menu__meta m-text-4">Raw honey · Cage-free eggs · Amritsar, Punjab</p>
      </div>
      <div className="menu__scrim" aria-hidden="true" />
      <nav className="nav__sub" aria-label="Pages">
        {[['/', 'Honey'], ['/gulkand', 'Gulkand'], ['/eggs', 'Eggs'], ['/products', 'All products']].map(([h, t]) => <a key={h} href={h} {...cur(h)}>{t}</a>)}
      </nav>
      <NavScript />
    </header>
  );
}
