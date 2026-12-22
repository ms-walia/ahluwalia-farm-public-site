import { useEffect, useRef, useState } from 'react';
import { STATES } from '@/lib/data/states';
import { CITIES } from '@/lib/data/cities';
import { validPin, validPhone } from '@/lib/clean';

const EMPTY = { name: '', phone: '', line: '', city: '', state: 'Punjab', pin: '' };

// Saved addresses (radio list) and the add-address form. Typing a 6-digit pincode fills city and state through /api/pincode.
export default function AddressPanel({ AF, user, addrs, sel, setSel }) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [formErr, setFormErr] = useState('');
  const [pinNote, setPinNote] = useState('');
  const filled = useRef({ city: '', state: '' }); // what the lookup put in, so we never overwrite the customer's own typing

  // The form is open when asked for, or when there is no saved address yet (derived, so it can never get stuck open).
  const formOpen = showForm || addrs.length === 0;
  useEffect(() => { if (formOpen) setForm((f) => (f.name || f.phone ? f : { ...f, name: user.name, phone: user.phone })); }, [formOpen, user.phone]); // eslint-disable-line

  useEffect(() => {
    setPinNote('');
    if (!validPin(form.pin)) return;
    const ctl = new AbortController();
    (async () => {
      try {
        const r = await fetch('/api/pincode?pin=' + form.pin, { signal: ctl.signal });
        const j = await r.json();
        if (!r.ok) { setPinNote(r.status === 404 ? 'We could not find this pincode. Please check it.' : 'Type your city and state.'); return; }
        setForm((f) => {
          const n = { ...f };
          if (!f.city.trim() || f.city === filled.current.city) { n.city = j.city; filled.current.city = j.city; }
          if (STATES.includes(j.state) && (f.state === EMPTY.state || f.state === filled.current.state)) { n.state = j.state; filled.current.state = j.state; }
          return n;
        });
      } catch (e) { if (e.name !== 'AbortError') setPinNote('Type your city and state.'); }
    })();
    return () => ctl.abort();
  }, [form.pin]);

  function saveAddress(e) {
    e.preventDefault();
    const v = (k) => String(form[k] || '').trim();
    const phone = v('phone').replace(/\D/g, '');
    const bad = (m) => setFormErr(m);
    if (v('name').length < 2) return bad('Enter the name for delivery.');
    if (!validPhone(phone)) return bad('Enter a valid 10-digit mobile number.');
    if (v('line').length < 6) return bad('Enter your house, street and area.');
    if (v('city').length < 2) return bad('Enter your city.');
    if (!STATES.includes(form.state)) return bad('Choose your state.');
    if (!validPin(v('pin'))) return bad('Enter a valid 6-digit pincode.');
    setFormErr('');
    const a = { id: 'a' + Date.now(), name: v('name'), phone, line: v('line'), city: v('city'), state: form.state, pin: v('pin') };
    setSel(a.id); AF.auth.saveAddresses([...addrs, a]); setForm(EMPTY); setShowForm(false);
  }
  // When the address form opens, ask the browser for the location once and fill in city, state and pincode. The street is left for the customer to type.
  const triedLoc = useRef(false);
  function autoLocate() {
    if (!navigator.geolocation) return;
    setPinNote('Finding your city and pincode…');
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        const r = await fetch('/api/reverse?lat=' + pos.coords.latitude + '&lon=' + pos.coords.longitude);
        const j = await r.json();
        if (!r.ok || !(j.city || j.pin)) { setPinNote(''); return; }
        filled.current = { city: j.city || '', state: j.state || '' };
        setForm((f) => ({ ...f, city: f.city.trim() ? f.city : j.city || f.city, state: f.state === EMPTY.state && j.state ? j.state : f.state, pin: f.pin ? f.pin : j.pin || f.pin }));
        setPinNote('We filled in your city, state and pincode from your location. Please check them and type your street address.');
      } catch (e) { setPinNote(''); }
    }, () => setPinNote(''), { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  }
  useEffect(() => { if (formOpen && !triedLoc.current) { triedLoc.current = true; autoLocate(); } }, [formOpen]); // eslint-disable-line
  function openForm() { setForm({ ...EMPTY, name: user.name, phone: user.phone }); setShowForm(true); }
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <>
      <div className="addr">
        {addrs.map((a) => (
          <label className="opt" key={a.id}>
            <input type="radio" name="addr" checked={a.id === sel} onChange={() => setSel(a.id)} />
            <span>
              <b>{a.name} · {a.phone}</b>
              <small>{a.line}, {a.city}{a.state ? ', ' + a.state : ''} {a.pin}</small>
              <a className="maplink" target="_blank" rel="noopener" href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(a.line + ', ' + a.city + ' ' + a.pin + ', India')}>View on map</a> ·{' '}
              <button type="button" className="rm" style={{ minHeight: 32 }} onClick={(e) => { e.preventDefault(); AF.auth.saveAddresses(addrs.filter((x) => x.id !== a.id)); }}>Delete</button>
            </span>
          </label>
        ))}
      </div>
      {!formOpen && <button className="ghost" type="button" style={{ marginTop: 12 }} onClick={openForm}>+ Add a new address</button>}
      {formOpen && (
        <form onSubmit={saveAddress} noValidate style={{ marginTop: 14 }}>
          <label>Name for delivery<input value={form.name} onChange={set('name')} autoComplete="name" /></label>
          <label>Phone number<input value={form.phone} onChange={set('phone')} type="tel" inputMode="numeric" maxLength={10} autoComplete="tel-national" /></label>
          <label>House, street, area<textarea value={form.line} onChange={set('line')} autoComplete="street-address" /></label>
          <label>City<input value={form.city} onChange={set('city')} autoComplete="address-level2" list="af-cities" placeholder="Choose from the list or type" /></label>
          <datalist id="af-cities">{(CITIES[form.state] || []).map((c) => <option key={c} value={c} />)}</datalist>
          <label>State<select value={form.state} onChange={set('state')} autoComplete="address-level1">{STATES.map((s) => <option key={s}>{s}</option>)}</select></label>
          <label>Pincode<input value={form.pin} onChange={set('pin')} inputMode="numeric" maxLength={6} autoComplete="postal-code" placeholder="143001" /></label>
          {pinNote && <p className="s">{pinNote}</p>}
          <p className="err" role="alert">{formErr}</p>
          <div className="row"><button className="send" type="submit" style={{ minHeight: 48 }}>Save address</button>{addrs.length > 0 && <button className="ghost" type="button" onClick={() => setShowForm(false)}>Cancel</button>}</div>
        </form>
      )}
    </>
  );
}
