import { json, readJson } from '@/lib/server/http';
import { limited } from '@/lib/server/limit';
import { setSession } from '@/lib/server/session';
import { clean, validPhone } from '@/lib/clean';
import { emailLoginOn, signUp, createAccount, signIn, signInWithGoogle, sendVerify, isVerified, saveProfile, sendReset, friendly } from '@/lib/server/firebase';

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

// Body: { mode: 'verify' | 'checkverify' | 'signup' | 'login' | 'reset', email, password, name?, phone? } or { mode: 'google', idToken, name?, phone? }
export async function POST(req) {
  if (!emailLoginOn()) return json({ error: 'Email login is not switched on yet.' }, 501);
  const b = await readJson(req, 4000);
  const mode = b?.mode;
  const [lk, lmax] = mode === 'reset' ? ['email-reset', 5] : mode === 'checkverify' ? ['email-check', 150] : mode === 'verify' ? ['email-verify-send', 8] : ['email-auth', 12];
  if (limited(req, lk, lmax, 10 * 60 * 1000)) return json({ error: 'Too many tries. Please wait a few minutes.' }, 429);
  if (mode === 'google') {
    const gt = String(b?.idToken ?? '');
    if (gt.length < 20 || gt.length > 3500) return json({ error: 'Google sign-in did not work. Please try again.' }, 400);
    try {
      const origin = req.headers.get('origin') || 'https://' + (req.headers.get('x-forwarded-host') || req.headers.get('host'));
      const u = await signInWithGoogle(gt, origin);
      const nn = u.name || clean(b?.name, 60), pp = u.phone || String(b?.phone ?? '').replace(/\D/g, '').slice(-10);
      if (nn.length < 2 || !validPhone(pp)) return json({ needDetails: true, email: u.email, name: nn, error: 'Add your name and mobile number to finish.' }, 409);
      if (nn !== u.name || pp !== u.phone) await saveProfile(u.idToken, nn, pp);
      await setSession({ phone: pp, name: nn, email: u.email });
      return json({ ok: true, user: { phone: pp, name: nn, email: u.email } });
    } catch (e) {
      console.error('firebase google auth:', e.code || e.message);
      return json({ error: friendly(e) }, e.code && e.code !== 'FIREBASE_ERROR' ? 401 : 503);
    }
  }
  const email = clean(b?.email, 200).toLowerCase();
  if (!EMAIL.test(email)) return json({ error: 'Enter a valid email address.' }, 400);
  try {
    if (mode === 'reset') { await sendReset(email).catch((e) => { if (e.code !== 'EMAIL_NOT_FOUND') throw e; }); return json({ ok: true }); }
    const password = String(b?.password ?? '').slice(0, 200);
    if (password.length < 6) return json({ error: 'Choose a password with at least 6 characters.' }, 400);
    const phone = String(b?.phone ?? '').replace(/\D/g, '').slice(-10);
    const name = clean(b?.name, 60);

    // Signup, step 1 ("Verify email" button): make the account and email the verification link. Nobody is logged in yet.
    if (mode === 'verify') {
      let u;
      try { u = await createAccount(email, password); }
      catch (e) { if (e.code !== 'EMAIL_EXISTS') throw e; u = await signIn(email, password); } // started before, or an older account: same password gets the link again
      if (await isVerified(u.idToken)) return json({ ok: true, verified: true });
      await sendVerify(u.idToken);
      return json({ ok: true, sent: true, email });
    }
    // The popup asks every few seconds whether the link has been clicked yet.
    if (mode === 'checkverify') {
      const u = await signIn(email, password);
      return json({ ok: true, verified: await isVerified(u.idToken) });
    }
    // Signup, step 2 ("Create account"): only works once the email is verified. Saves name and mobile number and logs the customer in.
    if (mode === 'signup') {
      if (name.length < 2) return json({ error: 'Please enter your name.' }, 400);
      if (!validPhone(phone)) return json({ error: 'Enter a valid 10-digit mobile number. We use it for delivery and order tracking.' }, 400);
      let u;
      try { u = await signIn(email, password); } catch (e) { if (['EMAIL_NOT_FOUND', 'INVALID_LOGIN_CREDENTIALS', 'INVALID_PASSWORD'].includes(e.code)) return json({ needVerify: true, error: 'Please verify your email first. Tap "Verify email".' }, 403); throw e; }
      if (!(await isVerified(u.idToken))) return json({ needVerify: true, error: 'Please verify your email first. Open the link we sent to ' + email + '.' }, 403);
      await saveProfile(u.idToken, name, phone);
      await setSession({ phone, name, email });
      return json({ ok: true, user: { phone, name, email } });
    }
    if (mode === 'login') {
      const u = await signIn(email, password);
      if (!(await isVerified(u.idToken))) {
        if (!limited(req, 'email-verify', 3, 10 * 60 * 1000)) await sendVerify(u.idToken).catch(() => {}); // resend the link, at most 3 times per 10 minutes
        return json({ needVerify: true, error: 'Please verify your email first. We have sent a link to ' + email + '. Open it, then log in here. Check your spam folder too.' }, 403);
      }
      let { name: n, phone: p } = u;
      if (!n || !p) { // account made in the Firebase console, or older: ask once for the missing details
        const nn = n || name, pp = p || phone;
        if (nn.length < 2 || !validPhone(pp)) return json({ needDetails: true, error: 'Add your name and mobile number to finish.' }, 409);
        await saveProfile(u.idToken, nn, pp); n = nn; p = pp;
      }
      await setSession({ phone: p, name: n, email });
      return json({ ok: true, user: { phone: p, name: n, email } });
    }
    return json({ error: 'Unknown request.' }, 400);
  } catch (e) {
    if (!['EMAIL_EXISTS', 'INVALID_LOGIN_CREDENTIALS', 'INVALID_PASSWORD', 'EMAIL_NOT_FOUND', 'WEAK_PASSWORD', 'INVALID_EMAIL'].includes(e.code)) console.error('firebase auth:', e.code || e.message);
    return json({ error: friendly(e) }, e.code && e.code !== 'FIREBASE_ERROR' && !e.code.startsWith('TOO_MANY') ? 401 : 503);
  }
}
