// Retailer (wholesale) price list, from the "Honey Price List - Retailer" PDF.
// To change a price or mark something in or out of stock, edit this file, push, and redeploy.
export const SELL_DISCOUNT = 100; // retailers can sell each jar at MRP minus this many rupees (the "after giving ₹100 discount" table in the price list)
export const BULK_KG = 20; // total weight (any mix of flavours) at which the lower per-kg rate applies
export const PACKS = [{ grams: 250, label: '250 g' }, { grams: 500, label: '500 g' }, { grams: 1000, label: '1 kg' }];

// rate = retailer price per kg: bulk = order of 20 kg or above (delivered by us), small = order below 20 kg.
// mrp = printed price per jar by pack size.
export const RETAIL_PRODUCTS = [
  { id: 'multiflora', image: '/images/m-multi.webp', alt: 'Multiflora honey jar on a wooden table with wildflowers', blurb: 'Our everyday honey. Light, floral and smooth.', name: 'Multiflora Honey', inStock: true, rate: { bulk: 850, small: 870 }, mrp: { 250: 400, 500: 700, 1000: 1250 } },
  { id: 'mustard', packs: [250, 500], image: '/images/m-mustard.webp', alt: 'Mustard honey jar in a field of mustard flowers', blurb: 'Creamy, set honey from mustard fields. Comes back in season.', name: 'Mustard Honey', inStock: false, note: 'Seasonal', rate: { bulk: 850, small: 870 }, mrp: { 250: 400, 500: 700, 1000: 1250 } },
  { id: 'jamun', packs: [250, 500], image: '/images/m-jamun.webp', alt: 'Jamun honey jar beside ripe jamun fruit', blurb: 'Dark, rich and slightly tangy, from jamun blossom.', name: 'Jamun Honey', inStock: true, rate: { bulk: 1100, small: 1120 }, mrp: { 250: 500, 500: 900, 1000: 1650 } },
  { id: 'ajwain', packs: [250, 500], image: '/images/m-ajwain.webp', alt: 'Ajwain honey jar with ajwain flowers and seeds', blurb: 'Amber honey with a warm, spiced finish.', name: 'Ajwain Honey', inStock: true, rate: { bulk: 1100, small: 1120 }, mrp: { 250: 500, 500: 900, 1000: 1650 } },
  { id: 'kashmiri', packs: [250, 500], image: '/images/m-kashmiri.webp', alt: 'Kashmiri Acacia honey jar under acacia blossoms', blurb: 'Pale, mild and clear. Our premium honey.', name: 'Kashmiri Acacia Honey', inStock: true, rate: { bulk: 1600, small: 1620 }, mrp: { 250: 700, 500: 1200, 1000: 2200 } },
  // No retailer price list yet: shown as out of stock and cannot be ordered.
  { id: 'mustard-oil', image: '/images/mustard-oil.webp', alt: 'Bottle of cold-pressed mustard oil in a mustard field', blurb: 'Cold-pressed yellow mustard oil.', name: 'Cold-pressed Mustard Oil', inStock: false, noPrice: true },
  { id: 'gulkand', images: [{ src: '/images/gulkand-250.webp', label: '250 g' }, { src: '/images/gulkand-400.webp', label: '400 g' }], alt: 'Honey Rose Gulkand jars, 250 g and 400 g', blurb: 'Rose petals slow-cooked in our honey.', name: 'Honey Rose Gulkand', inStock: false, noPrice: true },
  { id: 'turmeric', image: '/images/turmeric.webp', alt: 'Jar of stone-ground turmeric powder', blurb: 'Stone-ground turmeric powder.', name: 'Turmeric Powder', inStock: false, noPrice: true },
];

// Pack sizes offered for a product. Default: all. A product can list fewer with `packs: [250, 500]`.
export const packsFor = (p) => PACKS.filter((k) => !p.packs || p.packs.includes(k.grams));
export const orderable = (p) => p.inStock && !p.noPrice;
export const findRetail = (id) => RETAIL_PRODUCTS.find((p) => p.id === id);
export const packPrice = (p, grams, bulk) => Math.round(p.rate[bulk ? 'bulk' : 'small'] * grams / 1000);

// lines: [{ id, grams, qty }] -> totals. Used by the page (display) and the server (the real price).
export function priceRetail(lines) {
  const kg = lines.reduce((t, l) => t + l.grams * l.qty, 0) / 1000;
  const bulk = kg >= BULK_KG;
  const rows = lines.map((l) => { const p = findRetail(l.id); const each = packPrice(p, l.grams, bulk); return { ...l, name: p.name, each, mrp: p.mrp[l.grams], total: each * l.qty }; });
  return { kg, bulk, rows, subtotal: rows.reduce((t, r) => t + r.total, 0), mrpTotal: rows.reduce((t, r) => t + r.mrp * r.qty, 0) };
}
