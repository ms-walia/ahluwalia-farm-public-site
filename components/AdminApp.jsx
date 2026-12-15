'use client';
import { useEffect, useState, useCallback } from 'react';
import PasswordInput from '@/components/PasswordInput';
const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const STATUSES = ['placed', 'paid', 'packed', 'shipped', 'delivered', 'cancelled'];

export default function AdminApp({ loggedIn }) {
  const [authed, setAuthed] = useState(loggedIn); const [pw, setPw] = useState(''); const [err, setErr] = useState('');
  const [data, setData] = useState(null); const [msg, setMsg] = useState('');
  const load = useCallback(async () => { const r = await fetch('/api/admin/orders'); if (r.status === 401) { setAuthed(false); return; } setData(await r.json()); }, []);
  useEffect(() => { if (authed) load(); }, [authed, load]);

  async function login(e) {
    e.preventDefault(); setErr('');
    const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) });
    const j = await r.json(); if (!r.ok) return setErr(j.error); setPw(''); setAuthed(true);
  }
  async function act(id, action, value, extra = {}) {
    setMsg('');
    const r = await fetch('/api/admin/order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, action, value, ...extra }) });
    const j = await r.json(); if (!r.ok) setMsg(j.error || 'Failed'); else load();
  }
  async function logout() { await fetch('/api/admin/logout', { method: 'POST' }); setAuthed(false); setData(null); }

  if (!authed) return (
    <div className="card" style={{ maxWidth: 420 }}>
      <h2>Admin sign-in</h2>
      <form onSubmit={login} noValidate><label>Password<PasswordInput value={pw} onChange={(e) => setPw(e.target.value)} /></label><p className="err" role="alert">{err}</p><button className="send" type="submit">Sign in</button></form>
    </div>
  );
  const s = data?.status;
  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}><h1 style={{ fontSize: 40 }}>Orders</h1><button className="ghost" onClick={logout}>Sign out</button></div>
      {s && (
        <div className="card">
          <h2>Connections</h2>
          <div className="row">
            <span className={'badge ' + (s.razorpay ? 'ok' : '')}>Razorpay: {s.razorpay ? 'on' : 'off (no keys)'}</span>
            <span className={'badge ' + (s.shiprocket ? 'ok' : '')}>Shiprocket: {s.shiprocket ? 'on' : 'off (no keys)'}</span>
            <span className={'badge ' + (s.store === 'upstash' ? 'ok' : '')}>Orders saved in: {s.store === 'upstash' ? 'database' : 'memory only (lost on restart)'}</span>
            <span className={'badge ' + (!s.demoLogin ? 'ok' : '')}>Login: {s.demoLogin ? 'demo code 123456' : 'real SMS'}</span>
          </div>
        </div>
      )}
      {msg && <p className="err" role="alert">{msg}</p>}
      {data && !data.orders.length && <div className="card"><p className="note">No orders yet.</p></div>}
      {data?.orders.map((o) => (
        <div className="card" key={o.id}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h2>{o.id} · {inr(o.totals.total)}</h2>
            <span className="row"><span className={'badge ' + (o.payment.status === 'paid' ? 'ok' : '')}>{o.payment.method} · {o.payment.status}</span><span className="badge">{o.status}</span></span>
          </div>
          <p className="note">{new Date(o.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} · {o.retailer ? 'RETAILER: ' + o.retailer.name + (o.retailer.address ? ', ' + o.retailer.address : '') : o.customer.name + ' · +91 ' + o.customer.phone}</p>
          <p className="note">{o.items.map((i) => i.name + ' ' + i.size + ' × ' + i.qty).join(', ')}</p>
          <p className="note">{o.retailer ? o.address.line : o.address.name + ', ' + o.address.line + ', ' + o.address.city + ', ' + o.address.state + ' ' + o.address.pin} · {o.totals.weightKg.toFixed(1)} kg</p>
          {o.notes && <p className="note">Notes: {o.notes}</p>}
          <div className="row">
            <select style={{ width: 'auto' }} value={o.status} onChange={(e) => act(o.id, 'status', e.target.value)}>{[...new Set([o.status, ...STATUSES])].map((x) => <option key={x}>{x}</option>)}</select>
            {o.payment.status !== 'paid' && <button className="ghost" onClick={() => act(o.id, 'mark-paid')}>Mark as paid</button>}
            <button className="ghost" onClick={() => act(o.id, 'ship')} disabled={!s?.shiprocket || !!o.shipment?.shiprocketOrderId} title={s?.shiprocket ? '' : 'Connect Shiprocket first'}>{o.shipment?.shiprocketOrderId ? 'Sent to Shiprocket' : 'Create Shiprocket shipment'}</button>
            <button className="ghost" onClick={() => { const awb = prompt('AWB / tracking number'); if (awb) act(o.id, 'set-awb', awb); }}>Set tracking number</button>
            <a className="ghost" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }} href={'/order/' + o.id} target="_blank" rel="noopener">Open page</a>
          </div>
          {o.shipment?.awb && <p className="note">AWB {o.shipment.awb}</p>}
        </div>
      ))}
    </div>
  );
}
