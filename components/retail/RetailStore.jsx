'use client';
import { useRef, useState } from 'react';
import { RETAIL_PRODUCTS, PACKS, BULK_KG, orderable, priceRetail } from '@/lib/data/retail';
import { PHONE_DISPLAY } from '@/lib/config/site';

const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }).then(async (r) => ({ ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) }));

export default function RetailStore({ on, name: initialName, address: initialAddress }) {
  const [name, setName] = useState(initialName);
  const [address, setAddress] = useState(initialAddress || '');
  const [cart, setCart] = useState({}); // "id:grams" -> qty
  const [notes, setNotes] = useState('');
  const [u, setU] = useState(''); const [pw, setPw] = useState('');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const reqId = useRef(null);

  async function login(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    const r = await post('/api/retail/login', { username: u, password: pw });
    setBusy(false);
    if (r.ok) { setName(r.data.name); setAddress(r.data.address || ''); setPw(''); } else setErr(r.data.error || 'Could not log in.');
  }
  async function logout() { await post('/api/retail/logout'); setName(null); setCart({}); setDone(null); }

  const lines = Object.entries(cart).filter(([, q]) => q > 0).map(([k, qty]) => { const [id, g] = k.split(':'); return { id, grams: Number(g), qty }; });
  const priced = lines.length ? priceRetail(lines) : null;
  const setQty = (k, q) => setCart((c) => ({ ...c, [k]: Math.max(0, Math.min(500, q)) }));

  async function place(e) {
    e.preventDefault(); setErr('');
    if (!lines.length) return setErr('Add at least one jar to your order.');
    setBusy(true);
    reqId.current ||= (crypto.randomUUID?.() || String(Date.now()) + Math.random().toString(36).slice(2));
    const r = await post('/api/retail/order', { reqId: reqId.current, items: lines, notes });
    setBusy(false);
    if (r.status === 401) { setName(null); setErr('Please log in again.'); return; }
    if (!r.ok) return setErr(r.data.error || 'Something went wrong. Please try again.');
    reqId.current = null; setDone(r.data); setCart({});
    const w = window.open(r.data.whatsapp.url, '_blank'); if (!w) location.href = r.data.whatsapp.url;
  }

  if (!on) return <main><div className="pagehead"><h1>Retailer store</h1><p className="lead">This store is not switched on yet.</p></div></main>;

  if (!name) return (
    <main>
      <div className="pagehead"><h1>Retailer store</h1><p className="lead">For our retail partners. Log in with the username and password we gave you.</p></div>
      <div style={{ maxWidth: 420, margin: '24px auto 0' }}>
        <form className="panel" onSubmit={login} noValidate>
          <label>Username<input value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck="false" /></label>
          <label>Password<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" /></label>
          <p className="err" role="alert">{err}</p>
          <button className="send" type="submit" disabled={busy || !u || !pw}>{busy ? 'Please wait…' : 'Log in'}</button>
          <p className="s">No login yet? Call or WhatsApp us on {PHONE_DISPLAY}.</p>
        </form>
      </div>
    </main>
  );

  return (
    <main>
      <div className="pagehead" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
        <div><h1>{name}</h1>{address && <p className="note">{address}</p>}<p className="lead">Retailer store. Welcome. Wholesale prices per jar. Any mix of flavours counts towards the {BULK_KG} kg rate.</p></div>
        <button className="ghost" type="button" onClick={logout}>Log out</button>
      </div>
      {done && (
        <div className="panel" style={{ maxWidth: 1080, margin: '18px auto 0' }}>
          <h2>Order {done.id} sent</h2>
          <p className="note">If WhatsApp did not open, copy the message below and send it to {PHONE_DISPLAY}. We confirm the order, payment and delivery there.</p>
          <pre style={{ whiteSpace: 'pre-wrap', margin: 0, font: 'inherit', fontSize: 14 }}>{done.whatsapp.text}</pre>
          <div className="row"><button className="ghost" type="button" onClick={() => navigator.clipboard?.writeText(done.whatsapp.text)}>Copy message</button><a className="ghost" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }} href={done.whatsapp.url} target="_blank" rel="noopener">Open WhatsApp</a></div>
        </div>
      )}
      <div className="layout" style={{ maxWidth: 1080, margin: '18px auto 0' }}>
        <section className="panel" aria-label="Price list">
          <h2>Price list</h2>
          <ul className="lines">
            {RETAIL_PRODUCTS.map((p) => (
              <li className="line" key={p.id} style={{ gridTemplateColumns: 'minmax(0,1fr)', opacity: orderable(p) ? 1 : .55 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <b>{p.name}</b>
                  {!orderable(p) ? <span className="badge">Out of stock{p.note ? ' · ' + p.note : ''}</span> : <span className="meta">{inr(p.rate.bulk)}/kg at {BULK_KG} kg+ · {inr(p.rate.small)}/kg below</span>}
                </div>
                {orderable(p) && (
                  <div style={{ display: 'grid', gap: 10, marginTop: 8 }}>
                    {PACKS.map((k) => {
                      const key = p.id + ':' + k.grams, q = cart[key] || 0;
                      const bulk = priced ? priced.bulk : false;
                      const each = Math.round(p.rate[bulk ? 'bulk' : 'small'] * k.grams / 1000);
                      return (
                        <div key={key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                          <span><b style={{ fontWeight: 500 }}>{k.label}</b> <span className="meta">· MRP {inr(p.mrp[k.grams])} · you pay {inr(each)}</span></span>
                          <span className="qty" style={{ marginTop: 0 }}>
                            <button type="button" aria-label={'Fewer ' + p.name + ' ' + k.label} onClick={() => setQty(key, q - 1)}>−</button>
                            <output>{q}</output>
                            <button type="button" aria-label={'More ' + p.name + ' ' + k.label} onClick={() => setQty(key, q + 1)}>+</button>
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
        <section className="panel" aria-label="Your order">
          <h2>Your order</h2>
          {!priced ? <p className="note">Use the + buttons to add jars.</p> : (
            <>
              <ul className="lines">{priced.rows.map((r) => <li className="line" key={r.id + r.grams}><div><b>{r.name}</b><div className="meta">{r.grams === 1000 ? '1 kg' : r.grams + ' g'} × {r.qty} at {inr(r.each)}</div></div><div className="sum">{inr(r.total)}</div></li>)}</ul>
              <div className="sum2">
                <div><span>Total weight</span><span>{priced.kg.toFixed(2).replace(/\.?0+$/, '')} kg</span></div>
                <div><span>Rate applied</span><span>{priced.bulk ? 'Order of ' + BULK_KG + ' kg or above' : 'Order below ' + BULK_KG + ' kg'}</span></div>
                {!priced.bulk && <div className="save"><span>Add {(BULK_KG - priced.kg).toFixed(2).replace(/\.?0+$/, '')} kg more for the lower rate and delivery by us</span><span /></div>}
                <div className="grand"><span>Order total</span><strong>{inr(priced.subtotal)}</strong></div>
              </div>
              <p className="note">{priced.bulk ? 'Delivered by us.' : 'Delivery for orders below ' + BULK_KG + ' kg is arranged through a suitable medium and confirmed with you on WhatsApp.'} Payment is arranged on WhatsApp.</p>
            </>
          )}
          <form onSubmit={place} noValidate style={{ display: 'grid', gap: 12 }}>
            <label>Notes (optional)<input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={200} placeholder="Delivery details, preferred date" /></label>
            <p className="err" role="alert">{err}</p>
            <button className="send" type="submit" disabled={busy || !priced}>{busy ? 'Please wait…' : 'Send order on WhatsApp'}</button>
          </form>
        </section>
      </div>
    </main>
  );
}
