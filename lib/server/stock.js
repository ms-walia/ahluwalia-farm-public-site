// Which products the admin has switched to "out of stock". Everything is in stock unless it is listed here.
import { kvGet, kvSet } from '@/lib/server/store';

// What the admin can switch. id: shared by the public site and the retailer store.
export const STOCK_ITEMS = [
  { id: 'multiflora', name: 'Multiflora honey', group: 'Honey' },
  { id: 'mustard', name: 'Mustard honey', group: 'Honey' },
  { id: 'jamun', name: 'Jamun honey', group: 'Honey' },
  { id: 'ajwain', name: 'Ajwain honey', group: 'Honey' },
  { id: 'kashmiri', name: 'Kashmiri Acacia honey', group: 'Honey' },
  { id: 'blackforest', name: 'Black Forest honey', group: 'Honey' },
  { id: 'gulkand-250', name: 'Honey Rose Gulkand 250 g', group: 'Gulkand' },
  { id: 'gulkand-400', name: 'Honey Rose Gulkand 400 g', group: 'Gulkand' },
  { id: 'eggs-12', name: 'Eggs, carton of 12', group: 'Eggs' },
  { id: 'eggs-25', name: 'Eggs, tray of 25', group: 'Eggs' },
  { id: 'eggs-30', name: 'Eggs, tray of 30', group: 'Eggs' },
];
const IDS = new Set(STOCK_ITEMS.map((i) => i.id));

// Ids that are out of stock right now. Never throws: if the store is down, everything counts as in stock.
// Until the admin saves a stock choice for the first time, Mustard honey (seasonal) starts as out of stock.
const FIRST_TIME_OUT = ['mustard'];
export async function outIds() {
  try { const v = await kvGet('stock_out'); return Array.isArray(v) ? v.filter((x) => IDS.has(x)) : FIRST_TIME_OUT; } catch { return []; }
}
export async function setInStock(id, inStock) {
  if (!IDS.has(id)) throw new Error('Unknown product.');
  const out = new Set(await outIds());
  if (inStock) out.delete(id); else out.add(id);
  await kvSet('stock_out', [...out]);
  return [...out];
}
// A public cart line such as "honey-jamun-500" -> a readable error if that honey is out of stock, else null.
export function cartStockError(lines, out) {
  const set = new Set(out);
  for (const l of lines) { const m = /^honey-([a-z]+)-/.exec(l.id); if (m && set.has(m[1])) return String(l.name || m[1]) + ' is out of stock right now. Please remove it from your cart.'; }
  return null;
}
