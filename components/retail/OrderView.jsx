'use client';
import PayBox from './PayBox';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { SELL_DISCOUNT, PACKS, findRetail } from '@/lib/data/retail';
import { useRetail, post } from './RetailProvider';
import BulkMeter from './BulkMeter';

const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const label = (g) => (g === 1000 ? '1 kg' : g + ' g');

export default function OrderView() {
  const { user, lines, priced, setQty, clear, router } = useRetail();
  const [notes, setNotes] = useState(''); const [pay, setPay] = useState('upi');
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [done, setDone] = useState(null);
  const reqId = useRef(null);
  const jars = lines.reduce((t, l) => t + l.qty, 0);
  const sellTotal = priced ? priced.mrpTotal - SELL_DISCOUNT * jars : 0;

  async function place() {
    setErr('');
    if (!lines.length) return setErr('Add at least one jar to your order.');
    setBusy(true);
    reqId.current ||= (crypto.randomUUID?.() || String(Date.now()) + Math.random().toString(36).slice(2));
    const r = await post('/api/retail/order', { reqId: reqId.current, items: lines, notes, payment: pay });
    setBusy(false);
    if (r.status === 401) { router.refresh(); return; }
    if (!r.ok) return setErr(r.data.error || 'Something went wrong. Please try again.');
    reqId.current = null; setDone(r.data); clear();
    const w = window.open(r.data.whatsapp.url, '_blank'); if (!w) location.href = r.data.whatsapp.url;
  }

  if (done) return (
    <section className="rt-card rt-done">
      <h1>Order sent</h1>
      <p className="rt-lead">Your order number is <b>{done.id}</b>. WhatsApp should have opened with your order ready to send. Press send there so we get it.</p>
      {done.payMethod === 'cod' ? <p className="rt-lead">You chose <b>cash on delivery</b>. Pay when the order reaches you.</p> : <PayBox amount={done.total} note={done.id} />}
      <pre>{done.whatsapp.text}</pre>
      <div className="rt-cta"><a className="rt-btn" href={done.whatsapp.url} target="_blank" rel="noopener">Open WhatsApp again</a><Link className="rt-btn rt-btn--ghost" href="/retail/orders">See past orders</Link><Link className="rt-btn rt-btn--ghost" href="/retail/pay">Payment page</Link></div>
    </section>
  );

  if (!lines.length) return (
    <section className="rt-card rt-empty">
      <h1>Your order is empty</h1>
      <p className="rt-lead">Pick some jars from the price list to get started.</p>
      <Link className="rt-btn" href="/retail/products">Open the price list</Link>
    </section>
  );

  return (
    <div className="rt-order">
      <div className="rt-order__main">
        <div className="rt-pagehead"><h1>My order</h1></div>
        <ul className="rt-lines">
          {priced.rows.map((r) => {
            const p = findRetail(r.id), k = r.id + ':' + r.grams;
            return (
              <li key={k} className="rt-card rt-line">
                <img src={p.image} alt="" width="84" height="84" loading="lazy" />
                <div className="rt-line__info"><b>{r.name}</b><small>{label(r.grams)} jar · {inr(r.each)} each <s>{inr(r.mrp)}</s></small></div>
                <div className="rt-step"><button type="button" aria-label="One fewer" onClick={() => setQty(k, r.qty - 1)}>−</button><output>{r.qty}</output><button type="button" aria-label="One more" onClick={() => setQty(k, r.qty + 1)}>+</button></div>
                <div className="rt-line__sum">{inr(r.total)}</div>
                <button type="button" className="rt-rm" onClick={() => setQty(k, 0)}>Remove</button>
              </li>
            );
          })}
        </ul>
        <Link className="rt-more" href="/retail/products">+ Add more jars</Link>
      </div>
      <aside className="rt-card rt-sum">
        <h2>Order summary</h2>
        <BulkMeter />
        <dl>
          <div><dt>Total weight</dt><dd>{Math.round(priced.kg * 100) / 100} kg</dd></div>
          <div><dt>Rate</dt><dd>{priced.bulk ? '20 kg rate' : 'Below 20 kg'}</dd></div>
          <div><dt>Sell at</dt><dd><s>{inr(priced.mrpTotal)}</s> <strong>{inr(sellTotal)}</strong> <em>{(priced.mrpTotal ? ((SELL_DISCOUNT * jars) / priced.mrpTotal) * 100 : 0).toFixed(0)}% off</em></dd></div>
          <div><dt>You pay</dt><dd>{inr(priced.subtotal)}</dd></div>
          <div className="rt-pf"><dt>Your profit</dt><dd>{inr(sellTotal - priced.subtotal)} <em>{(priced.subtotal ? ((sellTotal - priced.subtotal) / priced.subtotal) * 100 : 0).toFixed(1)}% profit</em></dd></div>
          <div className="rt-grand"><dt>Your total</dt><dd>{inr(priced.subtotal)}</dd></div>
        </dl>
        <p className="rt-fine">Delivery is arranged with you on WhatsApp. {priced.bulk ? 'Delivery by us.' : 'Orders below 20 kg: delivery is arranged separately.'}</p>
        <div className="rt-who"><small>Delivering to</small><b>{user.name}</b>{user.address && <span>{user.address}</span>}</div>
        <fieldset className="rt-payopt"><legend>How will you pay?</legend>
          <label className={pay === 'upi' ? 'is-on' : ''}><input type="radio" name="pay" checked={pay === 'upi'} onChange={() => setPay('upi')} /> Pay online (UPI)</label>
          <label className={pay === 'cod' ? 'is-on' : ''}><input type="radio" name="pay" checked={pay === 'cod'} onChange={() => setPay('cod')} /> Cash on delivery</label>
        </fieldset>
        <label>Note for us (optional)<textarea rows="2" maxLength="200" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Delivery day, packing, anything else" /></label>
        <p className="rt-err" role="alert">{err}</p>
        <button className="rt-btn rt-btn--wa" type="button" onClick={place} disabled={busy}>{busy ? 'Please wait…' : 'Send order on WhatsApp'}</button>
      </aside>
    </div>
  );
}
