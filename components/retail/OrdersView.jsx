'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';

const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const STATUS = { placed: 'Sent to us', packed: 'Packed', delivered: 'Delivered', cancelled: 'Cancelled' };

export default function OrdersView() {
  const [orders, setOrders] = useState(null); const [err, setErr] = useState('');
  useEffect(() => {
    fetch('/api/retail/orders').then(async (r) => { const d = await r.json().catch(() => ({})); if (r.ok) setOrders(d.orders || []); else setErr(d.error || 'Could not load your orders.'); }).catch(() => setErr('Could not load your orders.'));
  }, []);
  return (
    <>
      <div className="rt-pagehead"><h1>Past orders</h1><p className="rt-lead">Orders you have sent us from this page.</p></div>
      {err && <p className="rt-err">{err}</p>}
      {!orders && !err && <p className="rt-fine">Loading…</p>}
      {orders && !orders.length && <div className="rt-card rt-empty"><p className="rt-lead">No orders yet.</p><Link className="rt-btn" href="/retail/products">Open the price list</Link></div>}
      <ul className="rt-hist">
        {(orders || []).map((o) => (
          <li key={o.id} className="rt-card">
            <div className="rt-hist__top"><b>{o.id}</b><span className="rt-tag rt-tag--in">{STATUS[o.status] || 'Sent to us'}</span></div>
            <small>{new Date(o.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })} · {Math.round((o.weightKg || 0) * 100) / 100} kg{o.bulk ? ' · 20 kg rate' : ''}</small>
            <ul>{o.items.map((i, n) => <li key={n}>{i.qty} × {i.name}, {i.size}</li>)}</ul>
            <div className="rt-hist__tot">{inr(o.total)}</div>
          </li>
        ))}
      </ul>
    </>
  );
}
