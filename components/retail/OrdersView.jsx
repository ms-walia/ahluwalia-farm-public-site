'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import ItemsEditor from '@/components/ItemsEditor';
import PayBox from './PayBox';
import { post } from './RetailProvider';

const inr = (n) => '₹' + Math.round(n || 0).toLocaleString('en-IN');
const when = (iso) => new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
const openWa = (w) => { if (!w) return; const x = window.open(w.url, '_blank'); if (!x) location.href = w.url; };

function OrderCard({ o, reload }) {
  const [edit, setEdit] = useState(null); const [notes, setNotes] = useState(''); const [msg, setMsg] = useState('');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [open, setOpen] = useState(!!o.review);

  async function run(body) {
    setErr(''); setBusy(true);
    const r = await post('/api/retail/orders/' + o.id, body);
    setBusy(false);
    if (!r.ok) { setErr(r.data.error || 'That did not work.'); return false; }
    openWa(r.data.whatsapp); await reload(); return true;
  }
  const startEdit = () => { setEdit(o.items.map((i) => ({ id: i.id, grams: i.grams, qty: i.qty }))); setNotes(o.notes || ''); setOpen(true); };
  async function save() { if (await run({ action: 'edit', items: edit, notes })) setEdit(null); }

  return (
    <li className={'rt-card rt-ord' + (o.live ? ' is-live' : '')}>
      <div className="rt-hist__top"><b>{o.id}</b><span className={'rt-tag rt-tag--' + (o.live ? 'in' : 'plain')}>{o.statusLabel}</span></div>
      <small>{when(o.createdAt)} · {Math.round((o.weightKg || 0) * 100) / 100} kg{o.bulk ? ' · 20 kg rate' : ''}</small>
      {o.steps.length > 0 && <ol className="rt-steps" aria-label="Order progress">{o.steps.map((t) => <li key={t.key} className={t.done ? 'done' : ''}><i />{t.label}</li>)}</ol>}
      <ul className="rt-ord__items">{o.items.map((i) => <li key={i.id + i.grams}>{i.qty} × {i.name}, {i.size}</li>)}</ul>
      <div className="rt-hist__tot">{inr(o.total)} <small className={o.paid ? 'is-paid' : ''}>{o.paid ? 'Payment confirmed' : o.payMethod === 'cod' ? 'Cash on delivery' : 'Payment not confirmed yet'}</small></div>

      {o.status !== 'cancelled' && o.payMethod !== 'cod' && !o.paid && !o.review && <details className="rt-paydet"><summary>Pay by UPI and send the screenshot</summary><PayBox amount={o.total} note={o.id} orderId={o.id} /></details>}

      {o.review && (
        <div className="rt-review" role="alert">
          <b>We changed this order</b>
          <p>The new total is {inr(o.total)}. It was {inr(o.review.prevTotal)}. Please accept or reject our change.</p>
          <div className="rt-cta"><button className="rt-btn" disabled={busy} onClick={() => run({ action: 'accept' })}>Accept</button><button className="rt-btn rt-btn--ghost" disabled={busy} onClick={() => run({ action: 'reject' })}>Reject</button></div>
        </div>
      )}

      {edit && (
        <div className="rt-editbox">
          <b>Change your order</b>
          <ItemsEditor value={edit} onChange={setEdit} />
          <label>Note for us (optional)<textarea rows="2" maxLength="200" value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
          <div className="rt-cta"><button className="rt-btn rt-btn--wa" disabled={busy || !edit.length} onClick={save}>{busy ? 'Please wait…' : 'Save and send change on WhatsApp'}</button><button className="rt-btn rt-btn--ghost" onClick={() => setEdit(null)}>Cancel</button></div>
        </div>
      )}

      {o.live && !edit && !o.review && <button type="button" className="rt-btn rt-btn--ghost rt-btn--sm" onClick={startEdit}>Change this order</button>}
      {!o.live && <p className="rt-fine">This order can no longer be changed. Message us on WhatsApp if you need something.</p>}
      {err && <p className="rt-err" role="alert">{err}</p>}

      <button type="button" className="rt-link" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Hide messages' : 'Messages (' + o.thread.length + ')'}</button>
      {open && (
        <div className="rt-thread">
          <ol>{o.thread.map((t, n) => <li key={n} className={'by-' + t.by}><small>{t.by === 'admin' ? 'Ahluwalia Farm' : 'You'} · {when(t.at)}</small><p>{t.text}</p></li>)}</ol>
          <form className="rt-reply" onSubmit={async (e) => { e.preventDefault(); if (msg.trim() && await run({ action: 'reply', text: msg })) setMsg(''); }}>
            <input value={msg} onChange={(e) => setMsg(e.target.value)} maxLength="300" placeholder="Write a message to us" aria-label="Message to Ahluwalia Farm" />
            <button className="rt-btn rt-btn--sm" type="submit" disabled={busy || !msg.trim()}>Send</button>
          </form>
        </div>
      )}
    </li>
  );
}

export default function OrdersView() {
  const [orders, setOrders] = useState(null); const [err, setErr] = useState('');
  const load = useCallback(async () => {
    const r = await fetch('/api/retail/orders').catch(() => null);
    if (!r) return setErr('Could not load your orders.');
    const d = await r.json().catch(() => ({})); if (r.ok) setOrders(d.orders || []); else setErr(d.error || 'Could not load your orders.');
  }, []);
  useEffect(() => { load(); }, [load]);
  return (
    <>
      <div className="rt-pagehead"><h1>Past orders</h1><p className="rt-lead">Your orders stay live until we pack them. While an order is live, you can change it here.</p></div>
      {err && <p className="rt-err">{err}</p>}
      {!orders && !err && <p className="rt-fine">Loading…</p>}
      {orders && !orders.length && <div className="rt-card rt-empty"><p className="rt-lead">No orders yet.</p><Link className="rt-btn" href="/retail/products">Open the price list</Link></div>}
      <ul className="rt-hist">{(orders || []).map((o) => <OrderCard key={o.id + o.thread.length + o.total} o={o} reload={load} />)}</ul>
    </>
  );
}
