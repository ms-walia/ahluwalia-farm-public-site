'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRetail } from './RetailProvider';

const LINKS = [['/retail', 'Home'], ['/retail/products', 'Products'], ['/retail/order', 'My order'], ['/retail/orders', 'Past orders'], ['/retail/pay', 'Pay']];

export default function RetailHeader() {
  const { user, count, logout } = useRetail();
  const path = usePathname();
  return (
    <header className="rt-head">
      <div className="rt-head__in">
        <Link className="rt-brand" href="/retail" aria-label="Ahluwalia Farm retailer store">
          <img src="/images/farm-logo.webp" alt="" width="44" height="44" />
          <span><b>Ahluwalia Farm</b><small>Retailer store</small></span>
        </Link>
        {user && (
          <nav className="rt-nav" aria-label="Retailer pages">
            {LINKS.map(([href, label]) => (
              <Link key={href} href={href} className={path === href ? 'is-on' : ''} aria-current={path === href ? 'page' : undefined}>
                {label}{href === '/retail/order' && count > 0 && <em className="rt-count">{count}</em>}
              </Link>
            ))}
            <button type="button" className="rt-out" onClick={logout}>Log out</button>
          </nav>
        )}
      </div>
    </header>
  );
}
