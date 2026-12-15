'use client';
import { useEffect } from 'react';

// Opens and closes the menu and fills in the cart count, the same way the Honey page does.
export default function NavScript() {
  useEffect(() => {
    const h = document.getElementById('navigation');
    const menu = h.querySelector('.menu'), scrim = h.querySelector('.menu__scrim'), open = h.querySelector('.nav__menu');
    const set = (on) => { menu.classList.toggle('is-open', on); scrim.classList.toggle('is-open', on); open.setAttribute('aria-expanded', String(on)); if (on) menu.removeAttribute('inert'); else menu.setAttribute('inert', ''); };
    const onOpen = () => set(true), onClose = () => set(false), onKey = (e) => { if (e.key === 'Escape') set(false); };
    open.addEventListener('click', onOpen); scrim.addEventListener('click', onClose); menu.querySelector('.menu__close').addEventListener('click', onClose); menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', onClose)); document.addEventListener('keydown', onKey);
    try { const n = (JSON.parse(localStorage.getItem('af-cart')) || []).reduce((t, i) => t + (i.qty || 0), 0); const c = h.querySelector('#cartcount'); if (n > 0) { c.textContent = n; c.hidden = false; } } catch {}
    return () => { open.removeEventListener('click', onOpen); document.removeEventListener('keydown', onKey); };
  }, []);
  return null;
}
