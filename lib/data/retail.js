// Retailer (wholesale) price list, from the "Honey Price List - Retailer" PDF.
// To change a price, edit this file, push, and redeploy. In stock / out of stock is set from the admin panel (Stock button), not here.
export const SELL_DISCOUNT = 100; // retailers can sell each jar at MRP minus this many rupees (the "after giving ₹100 discount" table in the price list)
export const BULK_KG = 20; // total weight (any mix of flavours) at which the lower per-kg rate applies
export const PACKS = [{ grams: 250, label: '250 g' }, { grams: 500, label: '500 g' }, { grams: 1000, label: '1 kg' }];

// rate = retailer price per kg: bulk = order of 20 kg or above (delivered by us), small = order below 20 kg.
// mrp = printed price per jar by pack size.
export const RETAIL_PRODUCTS = [
  { id: 'multiflora', image: '/images/m-multi.webp', alt: 'Multiflora honey jar on a wooden table with wildflowers', blurb: 'Our everyday honey. Light, floral and smooth.', name: 'Multiflora Honey', rate: { bulk: 850, small: 870 }, mrp: { 250: 400, 500: 700, 1000: 1250 } },
  { id: 'mustard', packs: [250, 500], image: '/images/m-mustard.webp', alt: 'Mustard honey jar in a field of mustard flowers', blurb: 'Creamy, set honey from mustard fields. Comes back in season.', name: 'Mustard Honey', note: 'Seasonal', rate: { bulk: 850, small: 870 }, mrp: { 250: 400, 500: 700, 1000: 1250 } },
  { id: 'jamun', packs: [250, 500], image: '/images/m-jamun.webp', alt: 'Jamun honey jar beside ripe jamun fruit', blurb: 'Dark, rich and slightly tangy, from jamun blossom.', name: 'Jamun Honey', rate: { bulk: 1100, small: 1120 }, mrp: { 250: 500, 500: 900, 1000: 1650 } },
  { id: 'ajwain', packs: [250, 500], image: '/images/m-ajwain.webp', alt: 'Ajwain honey jar with ajwain flowers and seeds', blurb: 'Amber honey with a warm, spiced finish.', name: 'Ajwain Honey', rate: { bulk: 1100, small: 1120 }, mrp: { 250: 500, 500: 900, 1000: 1650 } },
  { id: 'kashmiri', packs: [250, 500], image: '/images/m-kashmiri.webp', alt: 'Kashmiri Acacia honey jar under acacia blossoms', blurb: 'Pale, mild and clear. Our premium honey.', name: 'Kashmiri Acacia Honey', rate: { bulk: 1600, small: 1620 }, mrp: { 250: 700, 500: 1200, 1000: 2200 } },
  { id: 'blackforest', packs: [250, 500], image: '/images/m-blackforest-500.webp', alt: 'Black Forest honey jar with the Ahluwalia Farm label', blurb: 'Dark, deep and full-bodied. Our forest honey.', name: 'Black Forest Honey', rate: { bulk: 1250, small: 1270 }, mrp: { 250: 500, 500: 1000 } },
  // No retailer price list yet: shown as coming soon and cannot be ordered.
  { id: 'mustard-oil', image: '/images/mustard-oil.webp', alt: 'Bottle of cold-pressed mustard oil in a mustard field', blurb: 'Cold-pressed yellow mustard oil.', name: 'Cold-pressed Mustard Oil', noPrice: true },
  { id: 'gulkand-250', cat: 'gulkand', image: '/images/gulkand-250.webp', alt: 'Honey Rose Gulkand jar, 250 g', blurb: 'Rose petals slow-cooked in our honey. 250 g jar.', name: 'Honey Rose Gulkand 250 g', packs: [250], rate: { bulk: 1200, small: 1200 }, mrp: { 250: 399 }, sellAt: { 250: 369 } },
  { id: 'gulkand-400', cat: 'gulkand', image: '/images/gulkand-400.webp', alt: 'Honey Rose Gulkand jar, 400 g', blurb: 'Rose petals slow-cooked in our honey. 400 g jar.', name: 'Honey Rose Gulkand 400 g', packs: [400], rate: { bulk: 1200, small: 1200 }, mrp: { 400: 599 }, sellAt: { 400: 554 } },
  { id: 'eggs-12', cat: 'eggs', ask: true, image: '/images/egg-12.webp', alt: 'A clear carton of twelve light brown eggs with the Ahluwalia Farm label', blurb: 'The everyday carton of 12 cage-free farm eggs.', name: 'Farm Eggs, carton of 12', noPrice: true },
  { id: 'eggs-25', cat: 'eggs', ask: true, image: '/images/eggs.webp', alt: 'Clear cartons of light brown eggs on a sunny kitchen counter', blurb: 'A tray of 25 cage-free farm eggs for a busy kitchen.', name: 'Farm Eggs, tray of 25', noPrice: true },
  { id: 'eggs-30', cat: 'eggs', ask: true, image: '/images/egg-30.webp', alt: 'A carton of thirty eggs in a grey tray under a clear Ahluwalia Farm lid', blurb: 'The biggest tray, 30 cage-free farm eggs.', name: 'Farm Eggs, tray of 30', noPrice: true },
  { id: 'turmeric', image: '/images/turmeric.webp', alt: 'Jar of stone-ground turmeric powder', blurb: 'Stone-ground turmeric powder.', name: 'Turmeric Powder', noPrice: true },
];

// Pack sizes offered for a product. Default: all. A product can list fewer with `packs: [250, 500]`.
export const packsFor = (p) => (p.packs ? p.packs.map((g) => PACKS.find((k) => k.grams === g) || { grams: g, label: g + ' g' }) : PACKS);
export const orderable = (p) => !p.noPrice;
// What the retailer sells a jar at: a set price if the product has one, otherwise MRP minus the usual discount.
export const sellAt = (p, grams) => (p.sellAt && p.sellAt[grams]) || p.mrp[grams] - SELL_DISCOUNT;
export const findRetail = (id) => RETAIL_PRODUCTS.find((p) => p.id === id);
export const packPrice = (p, grams, bulk) => Math.round(p.rate[bulk ? 'bulk' : 'small'] * grams / 1000);

// lines: [{ id, grams, qty }] -> totals. Used by the page (display) and the server (the real price).
export function priceRetail(lines) {
  const kg = lines.reduce((t, l) => t + l.grams * l.qty, 0) / 1000;
  const bulk = kg >= BULK_KG;
  const rows = lines.map((l) => { const p = findRetail(l.id); const each = packPrice(p, l.grams, bulk); return { ...l, name: p.name, each, mrp: p.mrp[l.grams], total: each * l.qty }; });
  return { kg, bulk, rows, subtotal: rows.reduce((t, r) => t + r.total, 0), mrpTotal: rows.reduce((t, r) => t + r.mrp * r.qty, 0) };
}
