'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import PasswordInput from '@/components/PasswordInput';
import ItemsEditor from '@/components/ItemsEditor';
import NotifyButton from './NotifyButton';

const inr = (n) => '₹' + Math.round(n || 0).toLocaleString('en-IN');
const FLOW = ['placed', 'paid', 'packed', 'shipped', 'delivered'];
const RFLOW = ['pending', 'confirmed', 'packed', 'shipped', 'delivered']; // retailer orders
const ALL = ['pending', 'confirmed', 'placed', 'paid', 'packed', 'shipped', 'delivered', 'cancelled'];
const RLABEL = { pending: 'Confirmation pending', confirmed: 'Confirmed', packed: 'Packing', shipped: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled' };
const RNEXT = { pending: 'confirmed', placed: 'confirmed', paid: 'confirmed', confirmed: 'packed', packed: 'shipped', shipped: 'delivered' };
const LABEL = { pending: 'Confirmation pending', confirmed: 'Confirmed', placed: 'New', paid: 'Paid', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' };
const NEXT = { placed: 'packed', paid: 'packed', packed: 'shipped', shipped: 'delivered' };
const IST = { timeZone: 'Asia/Kolkata' };
const sameDay = (a, b) => new Date(a).toLocaleDateString('en-IN', IST) === new Date(b).toLocaleDateString('en-IN', IST);
function ago(iso) {
  const m = Math.round((Date.now() - new Date(iso)) / 60000);
  if (m < 1) return 'just now'; if (m < 60) return m + ' min ago'; if (m < 1440) return Math.round(m / 60) + ' h ago';
  return new Date(iso).toLocaleDateString('en-IN', { ...IST, day: 'numeric', month: 'short' });
}
const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }).then(async (r) => ({ ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) }));

function Icon({ d, size = 20 }) { return <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>; }
const I = { refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7', out: 'M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 16l-4-4 4-4M6 12h10', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.3-4.3', wa: 'M4 20l1.4-4.2A8 8 0 1 1 8.3 18.7L4 20z', link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1' };

const openWa = (w) => { if (!w) return; const x = window.open(w.url, '_blank'); if (!x) location.href = w.url; };
const whenAt = (iso) => new Date(iso).toLocaleString('en-IN', { ...IST, dateStyle: 'medium', timeStyle: 'short' });

// Conversation, edit and reply for a retailer order.
function StockPanel({ setToast }) {
  const [items, setItems] = useState(null);
  useEffect(() => { fetch('/api/admin/stock').then((r) => r.json()).then((d) => setItems(d.items || [])).catch(() => setItems([])); }, []);
  async function flip(it) {
    const next = !it.inStock;
    setItems((l) => l.map((x) => (x.id === it.id ? { ...x, inStock: next } : x)));
    const r = await post('/api/admin/stock', { id: it.id, inStock: next }).catch(() => null);
    if (!r || !r.ok) { setItems((l) => l.map((x) => (x.id === it.id ? { ...x, inStock: !next } : x))); setToast('Could not save. Try again.'); return; }
    setToast(it.name + (next ? ' is in stock' : ' is out of stock') + ' on the website and the retailer store.');
  }
  if (!items) return <section className="ad-stock"><p>Loading…</p></section>;
  const groups = [...new Set(items.map((i) => i.group))];
  return (
    <section className="ad-stock" aria-label="Stock">
      <p className="ad-stock__hint">Switch a product off and it shows as Out of stock on the website and in the retailer store, and it cannot be ordered online.</p>
      {groups.map((g) => (
        <div key={g} className="ad-stock__grp"><h3>{g}</h3>
          {items.filter((i) => i.group === g).map((i) => (
            <label key={i.id} className="ad-stock__row"><span>{i.name}</span>
              <span className={'ad-stock__state' + (i.inStock ? ' is-in' : '')}>{i.inStock ? 'In stock' : 'Out of stock'}</span>
              <input type="checkbox" role="switch" checked={i.inStock} onChange={() => flip(i)} aria-label={i.name + ' in stock'} />
            </label>
          ))}
        </div>
      ))}
    </section>
  );
}

function RetailPanel({ o, reload, setToast }) {
  const [edit, setEdit] = useState(null); const [note, setNote] = useState(''); const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false); const [open, setOpen] = useState(false);
  const thread = o.thread || [], last = thread[thread.length - 1];
  const live = ['pending', 'confirmed', 'placed', 'paid'].includes(o.status);
  async function run(body) {
    setBusy(true);
    const r = await post('/api/admin/order', { id: o.id, ...body });
    setBusy(false);
    if (!r.ok) { setToast(r.data.error || 'That did not work.'); return false; }
    setToast('Saved. WhatsApp opens so you can send it.'); openWa(r.data.whatsapp); reload(); return true;
  }
  return (
    <div className="ad-conv">
      {o.review && <p className="ad-flag ad-flag--wait">You changed this order. Waiting for the retailer to accept or reject.</p>}
      {!o.review && last && last.by === 'retailer' && last.type !== 'placed' && <p className="ad-flag">New from the retailer: {last.text}</p>}
      {edit ? (
        <div className="ad-edit">
          <b>Change this order</b>
          <ItemsEditor value={edit} onChange={setEdit} />
          <label>Note to the retailer (optional)<input value={note} maxLength="300" onChange={(e) => setNote(e.target.value)} /></label>
          <div className="ad-actions"><button className="ad-btn ad-btn--sm" disabled={busy || !edit.length} onClick={async () => { if (await run({ action: 'retail-edit', items: edit, note })) { setEdit(null); setNote(''); } }}>Save and send on WhatsApp</button><button className="ad-btn ad-btn--sm ad-btn--ghost" onClick={() => setEdit(null)}>Cancel</button></div>
        </div>
      ) : live && !o.review ? <button type="button" className="ad-btn ad-btn--sm ad-btn--ghost" onClick={() => setEdit(o.items.map((i) => ({ id: i.id, grams: i.grams, qty: i.qty })))}>Edit order</button> : null}
      <button type="button" className="ad-linkbtn" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Hide conversation' : 'Conversation (' + thread.length + ')'}</button>
      {open && (
        <div className="ad-thread">
          <ol>{thread.map((t, n) => <li key={n} className={'by-' + t.by}><small>{t.by === 'admin' ? 'You' : 'Retailer'} · {whenAt(t.at)}</small><p>{t.text}</p></li>)}</ol>
          <form className="ad-reply" onSubmit={async (e) => { e.preventDefault(); if (msg.trim() && await run({ action: 'reply', text: msg })) setMsg(''); }}>
            <input value={msg} maxLength="300" onChange={(e) => setMsg(e.target.value)} placeholder="Reply to the retailer" aria-label="Reply to the retailer" />
            <button className="ad-btn ad-btn--sm" type="submit" disabled={busy || !msg.trim()}>Reply</button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function AdminApp({ loggedIn }) {
  const [authed, setAuthed] = useState(loggedIn);
  const [pw, setPw] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [data, setData] = useState(null); const [toast, setToast] = useState(''); const [loading, setLoading] = useState(false);
  const [who, setWho] = useState('all'); const [st, setSt] = useState('open'); const [q, setQ] = useState('');
  const [showStock, setShowStock] = useState(false);
  const [awb, setAwb] = useState({}); // id -> text while editing

  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetch('/api/admin/orders').catch(() => null);
    setLoading(false);
    if (!r) return; if (r.status === 401) { setAuthed(false); return; }
    setData(await r.json());
  }, []);
  useEffect(() => { if (!authed) return; load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [authed, load]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 3500); return () => clearTimeout(t); }, [toast]);

  async function login(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    const r = await post('/api/admin/login', { password: pw });
    setBusy(false);
    if (!r.ok) return setErr(r.data.error || 'Could not sign in.');
    setPw(''); setAuthed(true);
  }
  async function act(id, action, value, extra = {}) {
    const r = await post('/api/admin/order', { id, action, value, ...extra });
    if (!r.ok) setToast(r.data.error || 'That did not work.'); else { setToast(r.data.whatsapp ? 'Saved. WhatsApp opens so you can tell the retailer.' : 'Saved'); load(); if (r.data.whatsapp) openWa(r.data.whatsapp); }
  }
  async function logout() { await post('/api/admin/logout'); setAuthed(false); setData(null); }

  const orders = data?.orders || [];
  const stats = useMemo(() => {
    const now = new Date().toISOString(), live = orders.filter((o) => o.status !== 'cancelled');
    const today = live.filter((o) => sameDay(o.createdAt, now));
    return {
      todayN: today.length, todayRev: today.reduce((t, o) => t + o.totals.total, 0),
      open: orders.filter((o) => !['delivered', 'cancelled'].includes(o.status)).length,
      retail: live.filter((o) => o.retailer).length,
      rev: live.reduce((t, o) => t + o.totals.total, 0), n: live.length,
    };
  }, [orders]);
  const shown = useMemo(() => {
    const k = q.trim().toLowerCase();
    return orders.filter((o) => {
      if (who === 'retail' && !o.retailer) return false;
      if (who === 'customer' && o.retailer) return false;
      if (st === 'open' && ['delivered', 'cancelled'].includes(o.status)) return false;
      if (st !== 'open' && st !== 'all' && (['placed', 'paid'].includes(o.status) && o.retailer ? 'pending' : o.status) !== st) return false;
      if (!k) return true;
      return [o.id, o.retailer?.name, o.customer?.name, o.customer?.phone, o.address?.city].some((x) => String(x || '').toLowerCase().includes(k));
    });
  }, [orders, who, st, q]);

  if (!authed) return (
    <div className="ad-login">
      <form className="ad-login__card" onSubmit={login} noValidate>
        <img src="/images/farm-logo.webp" alt="" width="72" height="72" />
        <h1>Ahluwalia Farm</h1>
        <p>Admin sign-in</p>
        <label>Password<PasswordInput value={pw} onChange={(e) => setPw(e.target.value)} autoFocus /></label>
        <p className="ad-err" role="alert">{err}</p>
        <button className="ad-btn" type="submit" disabled={busy || !pw}>{busy ? 'Please wait…' : 'Sign in'}</button>
      </form>
    </div>
  );

  const s = data?.status;
  return (
    <div className="ad">
      <header className="ad-head">
        <div className="ad-head__in">
          <div className="ad-brand"><img src="/images/farm-logo.webp" alt="" width="40" height="40" /><div><b>Ahluwalia Farm</b><small>Admin · Orders</small></div></div>
          <div className="ad-head__act">
            <button type="button" className="ad-icon" onClick={load} aria-label="Refresh orders" disabled={loading}><span className={loading ? 'spin' : ''}><Icon d={I.refresh} /></span></button>
            <button type="button" className={'ad-icon ad-stockbtn' + (showStock ? ' is-on' : '')} onClick={() => setShowStock((v) => !v)} aria-label="Stock" aria-pressed={showStock} title="Stock">Stock</button>
            <NotifyButton setToast={setToast} />
            <button type="button" className="ad-icon" onClick={logout} aria-label="Sign out"><Icon d={I.out} /></button>
          </div>
        </div>
      </header>

      <main className="ad-main">
        {showStock && <StockPanel setToast={setToast} />}
        <section className="ad-stats" aria-label="Summary">
          <div className="ad-stat ad-stat--gold"><small>Orders today</small><b>{stats.todayN}</b><span>{inr(stats.todayRev)} today</span></div>
          <div className="ad-stat"><small>To do</small><b>{stats.open}</b><span>not delivered yet</span></div>
          <div className="ad-stat"><small>Retailer orders</small><b>{stats.retail}</b><span>from partners</span></div>
          <div className="ad-stat"><small>All orders</small><b>{inr(stats.rev)}</b><span>{stats.n} orders</span></div>
        </section>

        {s && (
          <section className="ad-conn" aria-label="Connections">
            <span className={'ad-dot ' + (s.store === 'upstash' || s.store === 'mysql' ? 'ok' : 'warn')}>{s.store === 'upstash' || s.store === 'mysql' ? 'Orders saved in database' : 'Orders in memory only: add the database keys'}</span>
            <span className={'ad-dot ' + (s.razorpay ? 'ok' : '')}>Razorpay {s.razorpay ? 'on' : 'off'}</span>
            <span className={'ad-dot ' + (s.shiprocket ? 'ok' : '')}>Shiprocket {s.shiprocket ? 'on' : 'off'}</span>
            <span className={'ad-dot ' + (!s.demoLogin ? 'ok' : 'warn')}>{s.demoLogin ? 'Demo login code on' : 'Real login'}</span>
          </section>
        )}

        <section className="ad-tools">
          <div className="ad-seg" role="tablist" aria-label="Who ordered">
            {[['all', 'Everyone'], ['customer', 'Customers'], ['retail', 'Retailers']].map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={who === k} className={who === k ? 'is-on' : ''} onClick={() => setWho(k)}>{l}</button>)}
          </div>
          <label className="ad-search"><Icon d={I.search} size={18} /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order, name, phone" /></label>
        </section>
        <div className="ad-chips" role="tablist" aria-label="Status">
          {[['open', 'To do'], ['all', 'All'], ...ALL.filter((x) => !['placed', 'paid'].includes(x)).map((x) => [x, LABEL[x]])].map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={st === k} className={st === k ? 'is-on' : ''} onClick={() => setSt(k)}>{l}</button>)}
        </div>

        {!data && <p className="ad-empty">Loading orders…</p>}
        {data && !shown.length && <div className="ad-empty"><b>Nothing here</b><p>{orders.length ? 'No orders match these filters.' : 'No orders yet. They will appear here as they come in.'}</p></div>}

        <ul className="ad-list">
          {shown.map((o) => {
            const ret = !!o.retailer, next = (ret ? RNEXT : NEXT)[o.status], flow = ret ? RFLOW : FLOW, lab = (x) => (ret ? RLABEL[x] : null) || LABEL[x] || x, stage = ret && ['placed', 'paid'].includes(o.status) ? 'pending' : o.status;
            const name = ret ? o.retailer.name : o.customer.name, phone = o.customer.phone;
            const addr = ret ? (o.retailer.address || 'Delivery on WhatsApp') : [o.address.line, o.address.city, o.address.state, o.address.pin].filter(Boolean).join(', ');
            const step = flow.indexOf(stage);
            return (
              <li key={o.id} className={'ad-order st-' + o.status}>
                <div className="ad-order__top">
                  <div className="ad-order__id"><b>{o.id}</b>{ret && <span className="ad-tag ad-tag--ret">Retailer</span>}{ret && o.review && <span className="ad-tag st-tag-shipped">Waiting for retailer</span>}{ret && !o.review && (o.thread || []).at(-1)?.by === 'retailer' && (o.thread || []).at(-1)?.type !== 'placed' && <span className="ad-tag st-tag-paid">Retailer message</span>}<span className={'ad-tag st-tag-' + o.status}>{lab(stage)}</span></div>
                  <div className="ad-order__total"><b>{inr(o.totals.total)}</b><small>{ago(o.createdAt)}</small></div>
                </div>
                <div className="ad-order__who">
                  <div><b>{name}</b><p>{addr}</p></div>
                  {!ret && phone && <a className="ad-chip" href={'https://wa.me/91' + phone} target="_blank" rel="noopener"><Icon d={I.wa} size={16} />+91 {phone}</a>}
                </div>
                <ul className="ad-items">{o.items.map((i, n) => <li key={n}><span>{i.qty}×</span> {i.name} <em>{i.size}</em></li>)}</ul>
                <div className="ad-meta">
                  <span>{o.totals.weightKg.toFixed(2)} kg</span>
                  <span className={'ad-pay ' + (o.payment.status === 'paid' ? 'paid' : '')}>{o.payment.method === 'cod' ? 'Cash on delivery' : o.payment.method === 'upi' ? 'UPI' : o.payment.method} · {o.payment.status === 'paid' ? 'payment confirmed' : 'payment not confirmed'}</span>
                  {o.shipment?.awb && <span>AWB {o.shipment.awb}</span>}
                  {o.notes && <span className="ad-note">“{o.notes}”</span>}
                </div>
                {ret && <RetailPanel o={o} reload={load} setToast={setToast} />}
                {o.status !== 'cancelled' && (
                  <ol className="ad-steps" aria-label="Progress">{flow.map((f, i) => <li key={f} className={(!ret && f === 'paid' ? o.payment.status === 'paid' : i <= step) ? 'done' : ''}><i />{lab(f)}</li>)}</ol>
                )}
                <div className="ad-actions">
                  {next && <button type="button" className="ad-btn ad-btn--sm" onClick={() => act(o.id, 'status', next)}>{ret ? (next === 'confirmed' ? 'Confirm order' : 'Mark as ' + lab(next).toLowerCase()) : 'Mark as ' + LABEL[next].toLowerCase()}</button>}
                  {o.payment.status !== 'paid' && o.status !== 'cancelled' && <button type="button" className="ad-btn ad-btn--sm ad-btn--ghost" onClick={() => act(o.id, 'mark-paid')}>{ret ? 'Confirm payment' : 'Mark as paid'}</button>}
                  {!ret && <button type="button" className="ad-btn ad-btn--sm ad-btn--ghost" onClick={() => act(o.id, 'ship')} disabled={!s?.shiprocket || !!o.shipment?.shiprocketOrderId} title={s?.shiprocket ? '' : 'Connect Shiprocket first'}>{o.shipment?.shiprocketOrderId ? 'In Shiprocket' : 'Create shipment'}</button>}
                  {awb[o.id] === undefined
                    ? <button type="button" className="ad-btn ad-btn--sm ad-btn--ghost" onClick={() => setAwb((a) => ({ ...a, [o.id]: o.shipment?.awb || '' }))}>{o.shipment?.awb ? 'Edit tracking' : 'Add tracking'}</button>
                    : <form className="ad-awb" onSubmit={(e) => { e.preventDefault(); if (awb[o.id].trim()) act(o.id, 'set-awb', awb[o.id].trim()); setAwb((a) => { const n = { ...a }; delete n[o.id]; return n; }); }}>
                        <input autoFocus value={awb[o.id]} onChange={(e) => setAwb((a) => ({ ...a, [o.id]: e.target.value }))} placeholder="Tracking number" aria-label="Tracking number" />
                        <button className="ad-btn ad-btn--sm" type="submit">Save</button>
                      </form>}
                  <a className="ad-btn ad-btn--sm ad-btn--ghost" href={'/order/' + o.id} target="_blank" rel="noopener"><Icon d={I.link} size={16} /> Page</a>
                  <select aria-label="Change status" value={stage} onChange={(e) => act(o.id, 'status', e.target.value)}>{[...new Set([stage, ...(ret ? [...RFLOW, 'cancelled'] : ALL.filter((x) => !['pending', 'confirmed'].includes(x)))])].map((x) => <option key={x} value={x}>{lab(x)}</option>)}</select>
                </div>
              </li>
            );
          })}
        </ul>
      </main>
      {toast && <div className="ad-toast" role="status">{toast}</div>}
    </div>
  );
}
