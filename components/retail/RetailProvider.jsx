'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { priceRetail, findRetail, packsFor } from '@/lib/data/retail';

const Ctx = createContext(null);
export const useRetail = () => useContext(Ctx);
export const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }).then(async (r) => ({ ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) }));

// Holds the retailer and their order basket for every retailer page. The basket is remembered on this phone.
export default function RetailProvider({ user, on, out = [], children }) {
  const router = useRouter();
  const key = user ? 'af_retail_cart_' + user.username : null;
  const [cart, setCart] = useState({}); // "id:grams" -> qty
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(false); setCart({});
    if (!key) return;
    try { const v = JSON.parse(localStorage.getItem(key) || '{}'); if (v && typeof v === 'object') setCart(v); } catch { /* private mode */ }
    setReady(true);
  }, [key]);
  useEffect(() => { if (key && ready) { try { localStorage.setItem(key, JSON.stringify(cart)); } catch { /* ignore */ } } }, [cart, key, ready]);

  const setQty = useCallback((k, q) => setCart((c) => { const n = { ...c }; const v = Math.max(0, Math.min(500, Math.floor(q) || 0)); if (v) n[k] = v; else delete n[k]; return n; }), []);
  const clear = useCallback(() => setCart({}), []);
  const lines = useMemo(() => Object.entries(cart).filter(([k, q]) => q > 0 && !out.includes(k.split(':')[0]) && findRetail(k.split(':')[0]) && packsFor(findRetail(k.split(':')[0])).some((x) => x.grams === Number(k.split(':')[1]))).map(([k, qty]) => { const [id, g] = k.split(':'); return { id, grams: Number(g), qty }; }), [cart]);
  const priced = useMemo(() => (lines.length ? priceRetail(lines) : null), [lines]);
  const count = lines.reduce((t, l) => t + l.qty, 0);
  const logout = useCallback(async () => { await post('/api/retail/logout'); clear(); router.push('/retail'); router.refresh(); }, [router, clear]);

  return <Ctx.Provider value={{ user, on, out, cart, setQty, clear, lines, priced, count, logout, router }}>{children}</Ctx.Provider>;
}
