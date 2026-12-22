/* Ahluwalia Farm shared shop logic: cart, login, saved addresses.
   Login and every price now go through the server (/api/*). This file only keeps the cart and addresses in the browser. */
(() => {
  'use strict';
  const CFG = {
    discount: 0.10,
    freeDeliveryAt: 1000,
    packagingGrams: 350, // display only: the server works out the real weight and price
  };
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return (window.__af || {})[k] ?? d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { (window.__af = window.__af || {})[k] = v; } };
  const fmt = n => '₹' + Math.round(n).toLocaleString('en-IN');
  const listeners = [];
  const emit = () => listeners.forEach(f => f());

  /* ---------- cart ---------- */
  const cart = {
    items: () => get('af-cart', []),
    count: () => cart.items().reduce((t, i) => t + i.qty, 0),
    add(item) {
      const items = cart.items(), f = items.find(i => i.id === item.id);
      if (f) f.qty += 1; else items.push({ ...item, qty: 1 });
      set('af-cart', items); emit();
    },
    save(items) { set('af-cart', items); emit(); },
    clear() { set('af-cart', []); emit(); },
    subtotal: () => cart.items().reduce((t, i) => t + i.price * i.qty, 0),
    mrpTotal: () => cart.items().reduce((t, i) => t + (i.mrp || i.price) * i.qty, 0),
    weightKg: () => cart.items().reduce((t, i) => t + i.qty * ((i.grams || 500) + CFG.packagingGrams), 0) / 1000
  };

  /* ---------- user ---------- */
  const auth = {
    user: () => get('af-user', null),
    logout() { set('af-user', null); emit(); fetch('/api/auth/logout', { method: 'POST' }).catch(() => {}); },
    addresses() { const u = auth.user(); return u ? (get('af-addrs', {})[u.phone] || []) : []; },
    saveAddresses(list) { const u = auth.user(); if (!u) return; const all = get('af-addrs', {}); all[u.phone] = list; set('af-addrs', all); emit(); fetch('/api/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ addresses: list }) }).catch(() => {}); },
    // Addresses are kept on the account too: combine this device's list with the account's, so they follow the customer to any device.
    mergeAddresses(server) {
      const u = auth.user(); if (!u) return; const all = get('af-addrs', {}), local = all[u.phone] || [];
      const merged = [...server, ...local.filter(a => !server.some(s => s.id === a.id))];
      if (JSON.stringify(merged) !== JSON.stringify(local)) { all[u.phone] = merged; set('af-addrs', all); emit(); }
      if (merged.length !== server.length) fetch('/api/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ addresses: merged }) }).catch(() => {});
    },
    pullAddresses() { if (!auth.user()) return; fetch('/api/profile?a=1').then(r => r.ok ? r.json() : null).then(j => { if (j && j.addresses) auth.mergeAddresses(j.addresses); }).catch(() => {}); }
  };

  /* ---------- delivery ---------- */
  const delivery = { validPin: p => /^[1-8]\d{5}$/.test(String(p).trim()) };

  /* ---------- login modal ---------- */
  const css = `
  .af-modal{position:fixed;inset:0;z-index:100;display:grid;place-items:center;padding:16px;background:rgb(10 14 8 / .72);font-family:"Asta Sans","Noto Sans Gurmukhi",Arial,sans-serif}
  .af-modal[hidden],.af-modal [hidden]{display:none!important}
  html.af-lock,html.af-lock body{overflow:hidden!important}
  .af-modal{overscroll-behavior:contain;overflow-y:auto}
  .af-card{width:min(100%,420px);background:#1f3f2a;color:#fbf6e9;border:1px solid rgb(251 246 233 / .22);border-radius:22px;padding:26px;display:grid;gap:14px;box-shadow:0 24px 60px rgb(0 0 0 / .45)}
  .af-card h2{margin:0;font-size:28px;font-weight:500;letter-spacing:-.03em;line-height:1.05}
  .af-card p{margin:0;color:#d8d2bd;font-size:15px}
  .af-card label{display:grid;gap:6px;font-size:14px;color:#d8d2bd}
  .af-card input{min-height:50px;padding:0 14px;border-radius:12px;border:1px solid rgb(251 246 233 / .28);background:rgb(0 0 0 / .25);color:#fbf6e9;font:400 18px "Asta Sans",Arial,sans-serif;width:100%}
  .af-card .pw-wrap{position:relative;display:block}.af-card .pw-wrap input{padding-right:48px}.af-card .pw-eye{position:absolute;right:4px;top:50%;transform:translateY(-50%);width:42px;height:42px;display:grid;place-items:center;background:none;border:0;color:#d8d2bd;cursor:pointer;border-radius:10px;padding:0;min-height:0}
  .af-card input:focus-visible,.af-card button:focus-visible{outline:2px solid #f4b630;outline-offset:2px}
  .af-row{display:flex;gap:10px}
  .af-cc{display:grid;place-items:center;min-width:58px;border-radius:12px;border:1px solid rgb(251 246 233 / .28);background:rgb(0 0 0 / .25);font-size:18px}
  .af-go{min-height:52px;border:0;border-radius:999px;background:#f4b630;color:#120d05;font:600 17px "Asta Sans",Arial,sans-serif;cursor:pointer}
  .af-go:hover{background:#ffc94f}
  .af-vb{position:absolute;right:6px;top:50%;transform:translateY(-50%);min-height:36px;padding:0 14px;border-radius:999px;background:rgb(0 0 0 / .2);border:1px solid rgb(251 246 233 / .22);color:#8f8a78;font:600 14px "Asta Sans",Arial,sans-serif;cursor:pointer;transition:color .2s,border-color .2s,box-shadow .2s}
  .vf-wrap{position:relative;display:block}.vf-wrap:has(.af-vb:not([hidden])) input{padding-right:112px}
  .af-vb.is-on{color:#f4b630;border-color:#f4b630}
  .af-vb.is-glow{color:#f4b630;border-color:#f4b630;animation:af-pulse 1.1s ease-in-out 3}
  .af-vb.is-done{color:#bfe8b0;border-color:#bfe8b0}
  @keyframes af-pulse{0%,100%{box-shadow:0 0 0 0 rgb(244 182 48 / 0)}50%{box-shadow:0 0 0 4px rgb(244 182 48 / .45),0 0 12px 2px rgb(244 182 48 / .5)}}
  .af-go.is-grey{background:rgb(251 246 233 / .18);color:#d8d2bd}
  .af-go.is-grey:hover{background:rgb(251 246 233 / .24)}
  .af-go[disabled]{opacity:.65;cursor:default}
  .af-link{background:none;border:0;color:#d8d2bd;text-decoration:underline;text-underline-offset:3px;font:400 14px "Asta Sans",Arial,sans-serif;cursor:pointer;justify-self:start;min-height:36px;padding:0}
  .af-err{color:#ffb4a2;font-size:14px;min-height:0}
  .af-ok{color:#bfe8b0;font-size:14px;min-height:0}
  .af-demo{font-size:13px;background:rgb(244 182 48 / .14);border:1px dashed rgb(244 182 48 / .6);border-radius:10px;padding:8px 10px;color:#ffe3a1}
  .af-x{justify-self:end;width:40px;height:40px;border-radius:50%;border:1px solid rgb(251 246 233 / .3);background:transparent;color:#fbf6e9;font-size:20px;cursor:pointer;margin:-8px -8px -6px 0}
  .nav__profile{position:relative;display:inline-grid;place-items:center;width:44px;height:44px;border:1px solid currentColor;border-radius:50%;background:transparent;color:#fbf6e9;cursor:pointer;font:600 17px "Asta Sans",Arial,sans-serif;margin-left:8px;flex:none;text-transform:uppercase}
  .nav__profile svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.5}
  .nav__profile.is-in{background:#f4b630;color:#120d05;border-color:#f4b630}
  .af-menu{position:fixed;top:62px;right:max(16px,env(safe-area-inset-right,0px));z-index:90;background:#1f3f2a;color:#fbf6e9;border:1px solid rgb(251 246 233 / .25);border-radius:16px;padding:16px;display:grid;gap:8px;min-width:220px;font:400 15px "Asta Sans",Arial,sans-serif;box-shadow:0 16px 40px rgb(0 0 0 / .4)}
  .af-menu[hidden]{display:none}
  .af-menu a{color:#fbf6e9}
  .af-menu b{font-weight:600;font-size:17px}
  `;
  const style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);

  const modal = document.createElement('div');
  modal.className = 'af-modal'; modal.hidden = true; modal.setAttribute('data-lenis-prevent', '');
  modal.innerHTML = `<div class="af-card" role="dialog" aria-modal="true" aria-labelledby="af-title">
    <button class="af-x" type="button" aria-label="Close">×</button>
    <h2 id="af-title">Log in or sign up</h2>
    <p id="af-sub">Enter your mobile number. We will send you a one-time code.</p>
    <form id="af-fe" novalidate hidden class="af-card" style="padding:0;border:0;background:none;box-shadow:none;width:auto">
      <label for="af-name-e" id="af-wn" hidden>Your name<input id="af-name-e" type="text" autocomplete="name" placeholder="Full name"></label>
      <label for="af-email">Email<span class="vf-wrap"><input id="af-email" type="email" autocomplete="email" placeholder="you@example.com"><button class="af-vb" id="af-verify" type="button" hidden aria-label="Verify email">Verify</button></span></label>
      <label for="af-phone-e" id="af-wp" hidden>Mobile number (for delivery and tracking)<span class="af-row"><span class="af-cc">+91</span><input id="af-phone-e" type="tel" inputmode="numeric" maxlength="10" autocomplete="tel-national" placeholder="98765 43210"></span></label>
      <label for="af-pw" id="af-wpw">Password<span class="pw-wrap"><input id="af-pw" type="password" autocomplete="current-password" placeholder="At least 6 characters"><button type="button" class="pw-eye" id="af-eye" aria-label="Show password" aria-pressed="false"><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z"/><circle cx="12" cy="12" r="3"/></svg></button></span></label>
      <p class="af-err" id="af-ee" role="alert"></p>
      <p class="af-ok" id="af-eo" role="status"></p>
      <button class="af-go" id="af-ego" type="submit">Log in</button>
      <div id="af-g" hidden style="display:grid;justify-items:center"></div>
      <button class="af-link" id="af-swap" type="button">New here? Create an account</button>
      <button class="af-link" id="af-forgot" type="button">Forgot password?</button>
      <button class="af-link" id="af-tophone" type="button" hidden>Use mobile number instead</button>
    </form>
    <form id="af-f1" novalidate class="af-card" style="padding:0;border:0;background:none;box-shadow:none;width:auto">
      <label for="af-phone">Mobile number<span class="af-row"><span class="af-cc">+91</span><input id="af-phone" type="tel" inputmode="numeric" maxlength="10" autocomplete="tel-national" placeholder="98765 43210"></span></label>
      <p class="af-err" id="af-e1" role="alert"></p>
      <button class="af-go" type="submit">Send code</button>
      <button class="af-link" id="af-toemail" type="button" hidden>Use email instead</button>
    </form>
    <form id="af-f2" novalidate hidden class="af-card" style="padding:0;border:0;background:none;box-shadow:none;width:auto">
      <p class="af-demo" id="af-demo" hidden>Test mode: use code <b>123456</b>. Real SMS codes are switched on at launch.</p>
      <label for="af-otp">6-digit code<input id="af-otp" type="text" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="123456"></label>
      <label for="af-name" id="af-namewrap" hidden>Your name<input id="af-name" type="text" autocomplete="name" placeholder="Full name"></label>
      <p class="af-err" id="af-e2" role="alert"></p>
      <button class="af-go" type="submit">Verify and continue</button>
      <button class="af-link" id="af-back" type="button">Use a different number</button>
    </form>
  </div>`;
  document.body.appendChild(modal);
  const $ = id => modal.querySelector('#' + id);
  // While the login popup is open the page behind it must not scroll (including the home page's smooth scroller).
  new MutationObserver(() => {
    const on = !modal.hidden;
    document.documentElement.classList.toggle('af-lock', on);
    if (window.lenis) { if (on) window.lenis.stop(); else window.lenis.start(); }
  }).observe(modal, { attributes: true, attributeFilter: ['hidden'] });
  let pending = null, phone = '';

  const known = p => get('af-known', {})[p];
  let cfg = null, emode = 'login', lastMsg = '', gtoken = '', gscript = null, everified = false, vtimer = null;
  const loadCfg = () => cfg ? Promise.resolve(cfg) : fetch('/api/config').then(r => r.json()).catch(() => ({})).then(c => (cfg = c));
  function showPhone(msg) {
    $('af-fe').hidden = true; $('af-f1').hidden = false; $('af-f2').hidden = true; $('af-e1').textContent = ''; $('af-e2').textContent = '';
    $('af-toemail').hidden = !(cfg && cfg.emailLogin);
    $('af-sub').textContent = msg || 'Enter your mobile number. We will send you a one-time code.';
    setTimeout(() => $('af-phone').focus(), 30);
  }
  /* Signup: the "Create account" button stays grey until the email is verified through the "Verify email" button. */
  function paintVerify(state) {
    const v = $('af-verify'), g = $('af-ego'), su = emode === 'signup';
    v.hidden = !su; g.classList.toggle('is-grey', su && !everified);
    v.disabled = state === 'sent' || everified;
    v.textContent = everified ? 'Verified ✓' : state === 'sent' ? 'Link sent' : state === 'busy' ? 'Sending…' : 'Verify';
    v.classList.toggle('is-on', !everified && !!$('af-email').value.trim());   // grey while the email box is empty, lit once they start typing
    v.classList.toggle('is-done', everified);
    v.classList.remove('is-glow');
  }
  function resetVerify() { clearInterval(vtimer); vtimer = null; everified = false; paintVerify(); }
  function pollVerify(email, password) {
    clearInterval(vtimer); let n = 0;
    vtimer = setInterval(async () => {
      if (modal.hidden || emode !== 'signup' || ++n > 150) { clearInterval(vtimer); return; }
      const r = await post('/api/auth/email', { mode: 'checkverify', email, password });
      if (r.ok && r.data.verified) { clearInterval(vtimer); everified = true; paintVerify(); $('af-ee').textContent = ''; $('af-eo').textContent = 'Email verified. Now tap Create account.'; }
    }, 4000);
  }
  function setMode(m, keepMsg) {
    emode = m; const su = m === 'signup', rs = m === 'reset';
    $('af-wn').hidden = !su; $('af-wp').hidden = !(su || m === 'details'); $('af-wpw').hidden = rs;
    if (m === 'details') $('af-wn').hidden = false;
    $('af-pw').type = 'password'; $('af-eye').setAttribute('aria-pressed', 'false'); $('af-eye').setAttribute('aria-label', 'Show password');
    $('af-pw').autocomplete = su ? 'new-password' : 'current-password';
    $('af-ego').textContent = su ? 'Create account' : rs ? 'Send reset link' : 'Log in';
    $('af-swap').textContent = su ? 'Already have an account? Log in' : 'New here? Create an account';
    $('af-forgot').hidden = su || rs;
    $('af-sub').textContent = rs ? 'Enter your email and we will send you a link to set a new password.' : su ? 'Create your account with your email.' : (keepMsg && lastMsg) || 'Log in with your email and password.';
    $('af-ee').textContent = ''; $('af-eo').textContent = '';
    clearInterval(vtimer); vtimer = null; everified = false; paintVerify();
    if (m !== 'details') gtoken = '';
    $('af-g').hidden = !(cfg && cfg.googleClientId) || rs || m === 'details';
    if (m === 'details' && gtoken) { $('af-wpw').hidden = true; }
  }
  /* "Continue with Google" (Google Identity Services) */
  function googleDone(r) {
    if (r.data.needDetails) { gtoken = gtoken || r.idToken; $('af-email').value = r.data.email || ''; $('af-name-e').value = r.data.name || ''; setMode('details'); $('af-sub').textContent = 'Add your name and mobile number to finish.'; setTimeout(() => $('af-phone-e').focus(), 30); return; }
    if (!r.ok) { $('af-ee').textContent = r.data.error || 'Google sign-in did not work. Please try again.'; return; }
    const u = r.data.user; set('af-user', u);
    const cb = pending; modal.hidden = true; pending = null; gtoken = ''; emit(); auth.pullAddresses();
    if (cb) cb();
  }
  function showGoogle() {
    if (!cfg || !cfg.googleClientId) return;
    const draw = () => {
      const g = window.google && window.google.accounts && window.google.accounts.id; if (!g) return;
      g.initialize({ client_id: cfg.googleClientId, callback: async resp => { const idToken = resp.credential; gtoken = idToken; const r = await post('/api/auth/email', { mode: 'google', idToken }); r.idToken = idToken; googleDone(r); } });
      const box = $('af-g'); box.textContent = '';
      g.renderButton(box, { type: 'standard', theme: 'filled_black', shape: 'pill', size: 'large', text: 'continue_with', width: Math.max(200, Math.min(368, box.clientWidth || 300)) });
    };
    if (window.google && window.google.accounts) { draw(); return; }
    if (!gscript) { gscript = document.createElement('script'); gscript.src = 'https://accounts.google.com/gsi/client'; gscript.async = true; document.head.appendChild(gscript); }
    gscript.addEventListener('load', draw, { once: true });
  }
  function showEmail(msg) {
    lastMsg = msg || '';
    $('af-f1').hidden = true; $('af-f2').hidden = true; $('af-fe').hidden = false;
    $('af-tophone').hidden = !(cfg && cfg.phoneLogin);
    setMode('login', true); showGoogle(); setTimeout(() => $('af-email').focus(), 30);
  }
  function open(cb, msg) {
    pending = cb || null; modal.hidden = false;
    loadCfg().then(c => { if (c.emailLogin) showEmail(msg); else showPhone(msg); });
  }
  function close() { modal.hidden = true; pending = null; }
  modal.querySelector('.af-x').onclick = close;
  modal.addEventListener('click', e => { if (e.target === modal) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) close(); });
  $('af-eye').addEventListener('click', () => { const i = $('af-pw'), show = i.type === 'password'; i.type = show ? 'text' : 'password'; $('af-eye').setAttribute('aria-pressed', String(show)); $('af-eye').setAttribute('aria-label', show ? 'Hide password' : 'Show password'); });
  const post = async (url, body) => {
    try { const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return { ok: r.ok, data: await r.json().catch(() => ({})) }; }
    catch (e) { return { ok: false, data: { error: 'No connection. Please try again.' } }; }
  };
  $('af-f1').addEventListener('submit', async e => {
    e.preventDefault();
    phone = $('af-phone').value.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(phone)) { $('af-e1').textContent = 'Enter a valid 10-digit Indian mobile number.'; return; }
    $('af-e1').textContent = '';
    const btn = e.submitter; if (btn) btn.disabled = true;
    const r = await post('/api/auth/send', { phone });
    if (btn) btn.disabled = false;
    if (!r.ok) { $('af-e1').textContent = r.data.error || 'Could not send the code.'; return; }
    $('af-demo').hidden = !r.data.demo;
    $('af-f1').hidden = true; $('af-f2').hidden = false;
    $('af-namewrap').hidden = !!known(phone);
    $('af-sub').textContent = 'Code sent to +91 ' + phone + '.';
    setTimeout(() => $('af-otp').focus(), 30);
  });
  $('af-back').onclick = () => showPhone(lastMsg);
  $('af-f2').addEventListener('submit', async e => {
    e.preventDefault();
    let name = known(phone);
    if (!name) {
      name = $('af-name').value.trim();
      if (name.length < 2) { $('af-e2').textContent = 'Please enter your name.'; $('af-name').focus(); return; }
    }
    const btn = e.submitter; if (btn) btn.disabled = true;
    const r = await post('/api/auth/verify', { phone, name, code: $('af-otp').value.trim() });
    if (btn) btn.disabled = false;
    if (!r.ok) { $('af-e2').textContent = r.data.error || 'That code is not right. Try again.'; return; }
    const k = get('af-known', {}); k[phone] = name; set('af-known', k);
    set('af-user', { phone, name });
    const cb = pending; modal.hidden = true; pending = null; emit(); auth.pullAddresses();
    if (cb) cb();
  });
  $('af-toemail').onclick = () => showEmail(lastMsg);
  $('af-tophone').onclick = () => showPhone(lastMsg);
  $('af-swap').onclick = () => setMode(emode === 'signup' ? 'login' : 'signup');
  $('af-forgot').onclick = () => setMode('reset');
  $('af-email').addEventListener('input', () => { if (emode === 'signup') resetVerify(); });
  $('af-pw').addEventListener('input', () => { if (emode === 'signup') resetVerify(); });
  $('af-verify').onclick = async () => {
    const email = $('af-email').value.trim(), password = $('af-pw').value;
    $('af-ee').textContent = ''; $('af-eo').textContent = '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { $('af-ee').textContent = 'Enter a valid email address.'; return; }
    if (password.length < 6) { $('af-ee').textContent = 'Choose a password with at least 6 characters first.'; return; }
    paintVerify('busy');
    const r = await post('/api/auth/email', { mode: 'verify', email, password });
    if (!r.ok) { paintVerify(); $('af-ee').textContent = r.data.error || 'Something went wrong. Please try again.'; return; }
    if (r.data.verified) { everified = true; paintVerify(); $('af-eo').textContent = 'Email verified. Now tap Create account.'; return; }
    paintVerify('sent'); $('af-eo').textContent = 'We sent a verification link to ' + email + '. Open it, then come back here. This page checks by itself.';
    pollVerify(email, password);
  };
  $('af-fe').addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('af-email').value.trim(), password = $('af-pw').value;
    const name = $('af-name-e').value.trim(), ph = $('af-phone-e').value.replace(/\D/g, '');
    $('af-ee').textContent = ''; $('af-eo').textContent = '';
    if (gtoken && emode === 'details') {
      if (name.length < 2) { $('af-ee').textContent = 'Please enter your name.'; return; }
      if (!/^[6-9]\d{9}$/.test(ph)) { $('af-ee').textContent = 'Enter a valid 10-digit mobile number.'; return; }
      const gb = e.submitter; if (gb) gb.disabled = true;
      const gr = await post('/api/auth/email', { mode: 'google', idToken: gtoken, name, phone: ph });
      if (gb) gb.disabled = false; gr.idToken = gtoken; googleDone(gr); return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { $('af-ee').textContent = 'Enter a valid email address.'; return; }
    if (emode === 'signup' && !everified) { $('af-ee').textContent = 'Please verify your email first. Tap "Verify".'; const v = $('af-verify'); v.classList.remove('is-glow'); void v.offsetWidth; v.classList.add('is-glow'); return; }
    if (emode !== 'reset' && password.length < 6) { $('af-ee').textContent = 'Password must be at least 6 characters.'; return; }
    if (emode === 'signup' && name.length < 2) { $('af-ee').textContent = 'Please enter your name.'; return; }
    if ((emode === 'signup' || emode === 'details') && !/^[6-9]\d{9}$/.test(ph)) { $('af-ee').textContent = 'Enter a valid 10-digit mobile number.'; return; }
    const btn = e.submitter; if (btn) btn.disabled = true;
    const r = await post('/api/auth/email', { mode: emode === 'details' ? 'login' : emode, email, password, name, phone: ph });
    if (btn) btn.disabled = false;
    if (r.data.needDetails) { setMode('details'); $('af-sub').textContent = 'Add your name and mobile number to finish.'; return; }
    if (!r.ok) { $('af-ee').textContent = r.data.error || 'Something went wrong. Please try again.'; return; }
    if (emode === 'reset') { $('af-eo').textContent = 'If an account exists for this email, a reset link is on its way. Check your inbox and spam.'; return; }
    const u = r.data.user; set('af-user', u);
    const cb = pending; modal.hidden = true; pending = null; $('af-pw').value = ''; emit(); auth.pullAddresses();
    if (cb) cb();
  });
  const requireLogin = (cb, msg) => { if (auth.user()) { cb(); } else open(cb, msg); };

  /* ---------- header profile button ---------- */
  const header = document.getElementById('navigation');
  let menu = null;
  if (header) {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'nav__profile'; btn.setAttribute('aria-haspopup', 'true');
    const cartLink = header.querySelector('.nav__cart');
    if (cartLink) cartLink.insertAdjacentElement('beforebegin', btn); else header.appendChild(btn);
    menu = document.createElement('div'); menu.className = 'af-menu'; menu.hidden = true; document.body.appendChild(menu);
    const paintBtn = () => {
      const u = auth.user();
      btn.classList.toggle('is-in', !!u);
      btn.innerHTML = u ? '' : '<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>';
      if (u) btn.textContent = u.name.trim()[0] || 'A';
      btn.setAttribute('aria-label', u ? 'Profile of ' + u.name : 'Log in or sign up');
    };
    btn.onclick = () => {
      const u = auth.user();
      if (!u) { open(); return; }
      menu.innerHTML = '<b></b><span></span><a href="/profile">My profile and orders</a><a href="/cart">Cart and checkout</a><a href="/track">Track an order</a><button class="af-link" type="button">Log out</button>';
      menu.querySelector('b').textContent = u.name; menu.querySelector('span').textContent = u.email || ('+91 ' + u.phone);
      menu.querySelector('button').onclick = () => { auth.logout(); menu.hidden = true; };
      menu.hidden = !menu.hidden;
    };
    document.addEventListener('click', e => { if (menu && !menu.hidden && !menu.contains(e.target) && e.target !== btn && !btn.contains(e.target)) menu.hidden = true; });
    listeners.push(paintBtn); paintBtn();
  }
  addEventListener('storage', emit);
  auth.pullAddresses();

  window.AF = { CFG, cart, auth, delivery, fmt, requireLogin, openLogin: open, onChange: f => listeners.push(f), post };
})();
