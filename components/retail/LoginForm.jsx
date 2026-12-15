'use client';
import { useState } from 'react';
import PasswordInput from '@/components/PasswordInput';
import { PHONE_DISPLAY } from '@/lib/config/site';
import { useRetail, post } from './RetailProvider';

const JARS = ['/images/multiflora.webp', '/images/m-jamun.webp', '/images/m-ajwain.webp', '/images/kashmiri.webp'];

export default function LoginForm() {
  const { on, router } = useRetail();
  const [u, setU] = useState(''); const [pw, setPw] = useState('');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function login(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    const r = await post('/api/retail/login', { username: u, password: pw });
    if (r.ok) { router.refresh(); return; }
    setBusy(false); setErr(r.data.error || 'Could not log in.');
  }
  return (
    <section className="rt-login">
      <div className="rt-login__pitch">
        <p className="rt-kicker">For our retail partners</p>
        <h1>Raw honey, straight from our hives.</h1>
        <p className="rt-lead">Log in to see wholesale rates, pick your jars and send your order on WhatsApp. Order 20 kg or more, in any mix, for our best rate.</p>
        <div className="rt-jars" aria-hidden="true">{JARS.map((s) => <img key={s} src={s} alt="" width="140" height="150" loading="lazy" />)}</div>
      </div>
      <form className="rt-card rt-login__form" onSubmit={login} noValidate>
        <h2>Retailer login</h2>
        {!on && <p className="rt-err">The retailer store is not switched on yet.</p>}
        <label>Username<input value={u} onChange={(e) => setU(e.target.value)} autoComplete="username" autoCapitalize="none" spellCheck="false" /></label>
        <label>Password<PasswordInput value={pw} onChange={(e) => setPw(e.target.value)} /></label>
        <p className="rt-err" role="alert">{err}</p>
        <button className="rt-btn" type="submit" disabled={busy || !u || !pw || !on}>{busy ? 'Please wait…' : 'Log in'}</button>
        <p className="rt-fine">No login yet? Call or WhatsApp us on {PHONE_DISPLAY}.</p>
      </form>
    </section>
  );
}
