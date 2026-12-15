import { WA_NUMBER } from '@/lib/config/site';

const TABS = [['/', 'Honey'], ['/gulkand', 'Gulkand'], ['/eggs', 'Eggs'], ['/products', 'All products']];

// Shared top bar for the Gulkand, Eggs and All products pages: logo, the four page tabs, WhatsApp.
export default function Header({ active }) {
  return (
    <header className="gk-bar">
      <div className="gk-bar__row">
        <a className="gk-brand" href="/"><img src="/images/farm-logo.webp" alt="" width="40" height="40" /><span>Ahluwalia Farm</span></a>
        <a className="gk-pill" href={'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent('Hello Ahluwalia Farm, I would like to place an order.')} target="_blank" rel="noopener">WhatsApp</a>
      </div>
      <nav className="gk-tabs" aria-label="Pages">
        {TABS.map(([href, label]) => <a key={href} href={href} className={active === href ? 'is-on' : ''} aria-current={active === href ? 'page' : undefined}>{label}</a>)}
      </nav>
    </header>
  );
}
