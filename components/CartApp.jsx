'use client';
import { useEffect, useRef, useState, useCallback } from 'react';
import Script from 'next/script';
import { FSSAI } from '@/lib/config/site';
import CartLines from './cart/CartLines';
import AddressPanel from './cart/AddressPanel';
import PlaceOrder from './cart/PlaceOrder';
import OrderSent from './cart/OrderSent';
import { submitOrder } from './cart/submitOrder';

// The cart page: loads the shared login/cart script, then composes the cart, address, payment and "order sent" pieces.
export default function CartApp() {
  const [AF, setAF] = useState(null);
  const [, tick] = useState(0);
  const [sel, setSel] = useState(null);
  const [notes, setNotes] = useState('');
  const [method, setMethod] = useState('whatsapp');
  const [online, setOnline] = useState(false);
  const [quote, setQuote] = useState(null);
  const [quoteErr, setQuoteErr] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const askedLogin = useRef(false);
  const reqId = useRef(null); // one id per checkout attempt, so a double tap cannot make two orders

  const ready = useCallback(() => {
    if (!window.AF) return;
    setAF(window.AF);
    window.AF.onChange(() => tick((t) => t + 1));
  }, []);
  useEffect(() => { if (window.AF) ready(); }, [ready]);
  useEffect(() => { fetch('/api/config').then((r) => r.json()).then((c) => { setOnline(!!c.onlinePayment); if (c.onlinePayment) setMethod('online'); }).catch(() => {}); }, []);

  const items = AF ? AF.cart.items() : [];
  const user = AF ? AF.auth.user() : null;
  const addrs = AF && user ? AF.auth.addresses() : [];
  const addr = addrs.find((a) => a.id === sel) || null;
  const has = items.length > 0;
  const sub = items.reduce((t, i) => t + i.price * i.qty, 0);

  useEffect(() => { if (AF && !user && !askedLogin.current) { askedLogin.current = true; AF.openLogin(null, 'Log in to choose a delivery address and place your order.'); } }, [AF, user]);
  useEffect(() => { if (!addrs.find((a) => a.id === sel)) setSel(addrs[0] ? addrs[0].id : null); }, [addrs.length]); // eslint-disable-line

  // Server works out totals and the delivery charge; the browser only shows them.
  const itemsKey = JSON.stringify(items.map((i) => [i.id, i.qty]));
  useEffect(() => {
    setQuote(null); setQuoteErr('');
    if (!has || !addr) return;
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch('/api/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl.signal, body: JSON.stringify({ pin: addr.pin, items: items.map((i) => ({ id: i.id, qty: i.qty })) }) });
        const j = await r.json();
        if (!r.ok) setQuoteErr(j.error || 'Could not work out delivery.'); else setQuote(j);
      } catch (e) { if (e.name !== 'AbortError') setQuoteErr('Could not reach the server. Please try again.'); }
    }, 250);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [itemsKey, addr?.pin]); // eslint-disable-line

  async function place(e) {
    e.preventDefault();
    if (!has) return setErr('Your cart is empty.');
    if (!addr) return setErr('Please add or choose a delivery address.');
    if (!addr.state) return setErr('This saved address has no state. Please delete it and add it again.');
    setErr(''); setBusy(true);
    reqId.current ||= (crypto.randomUUID?.() || String(Date.now()) + Math.random().toString(36).slice(2));
    const r = await submitOrder(AF, { items, addr, notes, method, reqId: reqId.current, user });
    setBusy(false);
    if (r.login) { AF.auth.logout(); AF.openLogin(null, 'Your login has expired. Please log in again.'); return; }
    if (r.error) return setErr(r.error);
    if (r.done) {
      reqId.current = null;
      setDone(r.done);
      const w = window.open(r.done.url, '_blank'); if (!w) location.href = r.done.url;
    }
  }

  const d = quote?.delivery;
  return (
    <>
      <Script src="/js/af.js" strategy="afterInteractive" onReady={ready} />
      <main>
        <div className="pagehead">
          <h1>Your order</h1>
          <p className="lead">Check your jars, choose a delivery address and place your order. {online ? 'Pay online or send it to us on WhatsApp.' : 'Send it to us on WhatsApp and we confirm it there and arrange the courier.'}</p>
          {user && <p className="s" style={{ marginTop: 8 }}>{user.name} · +91 {user.phone}</p>}
        </div>
        <div className="layout">
          <CartLines AF={AF} items={items} addr={addr} quote={quote} quoteErr={quoteErr} done={done} />
          <section className="panel" aria-labelledby="dh">
            {!done && <h2 id="dh">Delivery address</h2>}
            {AF && !user && !done && (
              <div className="gate"><p>Log in with your mobile number to choose a delivery address.</p><button className="send" type="button" onClick={() => AF.openLogin(null, 'Log in to choose a delivery address.')}>Log in or sign up</button></div>
            )}
            {user && !done && (
              <div>
                <AddressPanel AF={AF} user={user} addrs={addrs} sel={sel} setSel={setSel} />
                <PlaceOrder online={online} method={method} setMethod={setMethod} notes={notes} setNotes={setNotes} err={err} busy={busy}
                  disabled={!has || (d && !d.serviceable)} amount={sub + (d ? d.pay : 0)} onSubmit={place} />
              </div>
            )}
            {done && <OrderSent done={done} />}
          </section>
        </div>
      </main>
      <div className="fssai"><img src="/images/fssai-logo.webp" alt="FSSAI" width="325" height="175" /><span>FSSAI Lic. No. <b>{FSSAI}</b></span></div>
    </>
  );
}
