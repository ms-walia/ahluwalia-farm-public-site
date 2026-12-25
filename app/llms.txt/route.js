import { SITE_URL, PHONE_DISPLAY, EMAIL, FSSAI, INSTAGRAM } from '@/lib/config/site';
import { HONEY, discounted } from '@/lib/data/catalog';
import { EGGS } from '@/lib/data/eggs';

// A plain-text summary of the site for AI assistants and crawlers (the llms.txt convention).
export const dynamic = 'force-static';

const SIZE = { 250: '250 g', 500: '500 g', 1000: '1 kg' };
const inr = (n) => 'Rs ' + n.toLocaleString('en-IN');

export function GET() {
  const honey = Object.values(HONEY).map((h) => '- ' + h.name + ' honey: ' + Object.entries(h.mrp).map(([g, m]) => SIZE[g] + ' ' + inr(discounted(m))).join(', ')).join('\n');
  const eggs = EGGS.map((e) => '- Carton of ' + e.n + ' eggs: ' + inr(e.price)).join('\n');
  const body = `# Ahluwalia Farm

> Ahluwalia Farm is a farm-to-consumer brand in Amritsar, Punjab, India. We sell raw, unprocessed honey, Honey Rose Gulkand and cage-free farm eggs. Honey and gulkand are delivered across India by courier. Eggs are delivered in Amritsar only.

## Products and prices (honey prices are after 10% off)

${honey}
- Honey Rose Gulkand (rose petals slow-cooked in honey): 250 g and 400 g jars. Ask for price and availability on WhatsApp.
${eggs}

## Pages

- [Home and honey shop](${SITE_URL}/): pick a honey and a jar size, add to cart
- [All products](${SITE_URL}/products): the full list with sizes and prices, order honey here
- [Honey Rose Gulkand](${SITE_URL}/gulkand): 250 g and 400 g jars
- [Farm eggs](${SITE_URL}/eggs): cartons of 12, 25 and 30, Amritsar delivery only
- [Sitemap](${SITE_URL}/sitemap.xml)

## Ordering and delivery

- Honey: order on the website. Free delivery on orders of Rs 1,000 or more across India.
- Gulkand and eggs: order on WhatsApp.
- Retail partners (shops and cafes) can apply for wholesale rates at ${SITE_URL}/retail.

## Contact

- Phone and WhatsApp: ${PHONE_DISPLAY}
- Email: ${EMAIL}
- Instagram: ${INSTAGRAM}
- Location: Amritsar, Punjab, India
- FSSAI licence: ${FSSAI}
`;
  return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}
