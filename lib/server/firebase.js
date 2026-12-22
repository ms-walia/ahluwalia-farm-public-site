// Email + password accounts through Firebase Authentication, using Google's public REST API (no extra library).
// Needs only FIREBASE_API_KEY (Firebase console > Project settings > General > Web API key).
// The account's display name holds "Name|mobile" so the mobile number lives with the account and survives restarts.
export const emailLoginOn = () => !!process.env.FIREBASE_API_KEY;

const BASE = (process.env.FIREBASE_AUTH_BASE || 'https://identitytoolkit.googleapis.com/v1') + '/accounts:'; // override is for tests only

async function call(method, body) {
  const r = await fetch(BASE + method + '?key=' + encodeURIComponent(process.env.FIREBASE_API_KEY), {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(d?.error?.message || 'FIREBASE_ERROR'); e.code = String(d?.error?.message || '').split(' ')[0]; throw e; }
  return d;
}

export const packProfile = (name, phone) => String(name).replace(/\|/g, ' ').trim() + '|' + (phone || '');
export function unpackProfile(displayName) {
  const [name = '', phone = ''] = String(displayName || '').split('|');
  return { name: name.trim(), phone: /^[6-9]\d{9}$/.test(phone) ? phone : '' };
}

export async function signUp(email, password, name, phone) {
  const d = await call('signUp', { email, password, returnSecureToken: true });
  await call('update', { idToken: d.idToken, displayName: packProfile(name, phone), returnSecureToken: false });
  return { uid: d.localId, email, name, phone, idToken: d.idToken };
}
// Signup step 1: make the account (no profile yet) so Firebase can email the verification link.
export async function createAccount(email, password) { const d = await call('signUp', { email, password, returnSecureToken: true }); return { uid: d.localId, idToken: d.idToken }; }
// Email verification: Firebase sends the link itself (template editable in Firebase > Authentication > Templates).
export const sendVerify = (idToken) => call('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken });
export async function isVerified(idToken) { const d = await call('lookup', { idToken }); return !!d?.users?.[0]?.emailVerified; }
export async function signIn(email, password) {
  const d = await call('signInWithPassword', { email, password, returnSecureToken: true });
  return { uid: d.localId, email: d.email || email, idToken: d.idToken, ...unpackProfile(d.displayName), rawName: d.displayName || '' };
}
// "Continue with Google": swap a Google ID token (from Google Identity Services) for a Firebase account. Needs the Google provider turned on in Firebase Authentication.
export async function signInWithGoogle(googleIdToken, origin) {
  const d = await call('signInWithIdp', { postBody: 'id_token=' + encodeURIComponent(googleIdToken) + '&providerId=google.com', requestUri: origin, returnSecureToken: true, returnIdpCredential: true });
  return { uid: d.localId, email: String(d.email || '').toLowerCase(), idToken: d.idToken, ...unpackProfile(d.displayName || d.fullName), rawName: d.displayName || d.fullName || '' };
}
export const saveProfile = (idToken, name, phone) => call('update', { idToken, displayName: packProfile(name, phone), returnSecureToken: false });
export const sendReset = (email) => call('sendOobCode', { requestType: 'PASSWORD_RESET', email });

// Firebase error code -> a message a customer can act on.
export function friendly(e) {
  switch (e.code) {
    case 'EMAIL_EXISTS': return 'An account with this email already exists. Please log in.';
    case 'INVALID_LOGIN_CREDENTIALS': case 'INVALID_PASSWORD': case 'EMAIL_NOT_FOUND': return 'Email or password is not right.';
    case 'WEAK_PASSWORD': return 'Choose a password with at least 6 characters.';
    case 'INVALID_EMAIL': return 'Enter a valid email address.';
    case 'INVALID_IDP_RESPONSE': return 'Google sign-in did not work. Please try again.';
    case 'USER_DISABLED': return 'This account has been disabled. Please contact us.';
    case 'TOO_MANY_ATTEMPTS_TRY_LATER': return 'Too many tries. Please wait a few minutes.';
    default: return 'We could not reach the login service. Please try again.';
  }
}
