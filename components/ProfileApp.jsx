'use client';
import { useCallback, useEffect, useState } from 'react';
import Script from 'next/script';
import AddressPanel from './cart/AddressPanel';

const LABEL = { awaiting_payment: 'Waiting for payment', placed: 'Order placed', paid: 'Payment confirmed', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' };
const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const day = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

// Profile page: your details, saved addresses (kept on your account) and past orders.
export default function ProfileApp() {
  const [AF, setAF] = useState(null);
  const [, tick] = useState(0);
  const [sel, setSel] = useState(null);
  const [orders, setOrders] = useState(null);
  const [err, setErr] = useState('');
  const ready = useCallback(() => { if (!window.AF) return; setAF(window.AF); window.AF.onChange(() => tick((t) => t + 1)); }, []);
  useEffect(() => { if (window.AF) ready(); }, [ready]);
  const user = AF ? AF.auth.user() : null;
  const addrs = AF && user ? AF.auth.addresses() : [];

  useEffect(() => { if (AF && !user) AF.openLogin(null, 'Log in to see your profile and orders.'); }, [AF, user]);
  useEffect(() => {
    if (!AF || !user) return;
    setErr('');
    fetch('/api/profile').then(async (r) => {
      const j = await r.json().catch(() => ({}));
      if (r.status === 401) { AF.auth.logout(); AF.openLogin(null, 'Your login has expired. Please log in again.'); return; }
      if (!r.ok) { setErr(j.error || 'We could not load your orders.'); return; }
      setOrders(j.orders || []);
      AF.auth.mergeAddresses(j.addresses || []);
    }).catch(() => setErr('No connection. Please try again.'));
  }, [AF, user && user.phone]); // eslint-disable-line

  return (
    <>
      <Script src="/js/af.js" strategy="afterInteractive" onReady={ready} />
      <main>
        <div className="pagehead"><h1>My profile</h1><p className="lead">Your details, saved addresses and past orders.</p></div>
        {AF && !user && <div className="card gate" style={{ maxWidth: 520 }}><p>Log in to see your profile.</p><button className="send" type="button" onClick={() => AF.openLogin(null, 'Log in to see your profile and orders.')}>Log in</button></div>}
        {user && (
          <div style={{ display: 'grid', gap: 18, maxWidth: 720 }}>
            <section className="card" aria-labelledby="pd">
              <h2 id="pd">Your details</h2>
              <p><b>{user.name}</b></p>
              <p className="note">Mobile +91 {user.phone}</p>
              {user.email && <p className="note">Email {user.email}</p>}
              <div><button className="ghost" type="button" onClick={() => AF.auth.logout()}>Log out</button></div>
            </section>
            <section className="card" aria-labelledby="pa">
              <h2 id="pa">Saved addresses</h2>
              <AddressPanel AF={AF} user={user} addrs={addrs} sel={sel} setSel={setSel} />
            </section>
            <section className="card" aria-labelledby="po">
              <h2 id="po">Past orders</h2>
              {err && <p className="err" role="alert">{err}</p>}
              {!err && orders === null && <p className="note">Loading your orders…</p>}
              {orders && orders.length === 0 && <p className="note">No orders yet. <a href="/#tickets">Start shopping</a></p>}
              {orders && orders.map((o) => (
                <article key={o.id} style={{ borderTop: '1px solid var(--line)', paddingTop: 12, display: 'grid', gap: 4 }}>
                  <p><b>{o.id}</b> · {day(o.createdAt)}</p>
                  <p>{LABEL[o.status] || o.status} · {inr(o.total)} · payment {o.payment === 'paid' ? 'received' : 'pending'}</p>
                  <p className="note">{o.items.map((i) => i.name + ' ' + i.size + ' × ' + i.qty).join(', ')}</p>
                  {o.address && <p className="note">Delivering to {o.address}</p>}
                  {o.shipment && o.shipment.awb && <p className="note">Courier {o.shipment.courier} · tracking number {o.shipment.awb}{o.shipment.trackUrl && <> · <a href={o.shipment.trackUrl} target="_blank" rel="noopener">Track parcel</a></>}</p>}
                </article>
              ))}
            </section>
          </div>
        )}
      </main>
    </>
  );
}
