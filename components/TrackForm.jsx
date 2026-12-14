'use client';
import { useState } from 'react';
const LABEL = { awaiting_payment: 'Waiting for payment', placed: 'Order placed', paid: 'Payment confirmed', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' };
export default function TrackForm() {
  const [id, setId] = useState(''); const [phone, setPhone] = useState(''); const [err, setErr] = useState(''); const [res, setRes] = useState(null); const [busy, setBusy] = useState(false);
  async function go(e) {
    e.preventDefault(); setErr(''); setRes(null); setBusy(true);
    try { const r = await fetch('/api/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, phone }) }); const j = await r.json(); if (!r.ok) setErr(j.error || 'Something went wrong.'); else setRes(j); }
    catch { setErr('No connection. Please try again.'); }
    setBusy(false);
  }
  return (
    <div className="card" style={{ maxWidth: 520 }}>
      <form onSubmit={go} noValidate>
        <label>Order number<input value={id} onChange={(e) => setId(e.target.value)} placeholder="AF-XXXXXXXX" autoCapitalize="characters" /></label>
        <label>Phone number<input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="numeric" maxLength={10} placeholder="98765 43210" /></label>
        <p className="err" role="alert">{err}</p>
        <button className="send" type="submit" disabled={busy}>{busy ? 'Checking…' : 'Check status'}</button>
      </form>
      {res && (
        <div style={{ display: 'grid', gap: 8 }}>
          <h2>{LABEL[res.status] || res.status}</h2>
          <p className="note">Order {res.id} · ₹{Math.round(res.total).toLocaleString('en-IN')} · payment {res.payment === 'paid' ? 'received' : 'pending'}</p>
          {res.shipment?.awb && <p className="note">Courier {res.shipment.courier || ''} · tracking number {res.shipment.awb}{res.shipment.trackUrl && <> · <a href={res.shipment.trackUrl} target="_blank" rel="noopener">Track parcel</a></>}</p>}
        </div>
      )}
    </div>
  );
}
