import fs from 'node:fs';
import path from 'node:path';
import JsonLd from '@/lib/seo/JsonLd';
import { SITE_URL, EMAIL, PHONE_DISPLAY, INSTAGRAM, FSSAI } from '@/lib/config/site';
import { HONEY, discounted } from '@/lib/data/catalog';

const IMG = { multiflora: 'm-multi', mustard: 'm-mustard', jamun: 'm-jamun', ajwain: 'm-ajwain', kashmiri: 'm-kashmiri', blackforest: 'm-blackforest-500' };
const SIZE = { 250: '250 g', 500: '500 g', 1000: '1 kg' };
const products = Object.entries(HONEY).map(([id, h]) => ({
  '@type': 'Product', name: h.name + ' Honey (raw, unprocessed)', brand: { '@type': 'Brand', name: 'Ahluwalia Farm' },
  image: SITE_URL + '/images/' + IMG[id] + '.webp', category: 'Honey',
  description: 'Raw, unprocessed ' + h.name + ' honey from Ahluwalia Farm, Amritsar. Delivered across India.',
  offers: Object.entries(h.mrp).map(([g, mrp]) => ({ '@type': 'Offer', priceCurrency: 'INR', price: discounted(mrp), url: SITE_URL + '/products', availability: 'https://schema.org/InStock', itemCondition: 'https://schema.org/NewCondition', name: h.name + ' honey ' + SIZE[g], eligibleRegion: { '@type': 'Country', name: 'IN' } })),
}));

// The page body (markup plus its animation scripts) lives in content/home.html and is served as-is,
// so the animation scripts see exactly the DOM they were written for. Edit that file to change the page.
const html = fs.readFileSync(path.join(process.cwd(), 'content', 'home.html'), 'utf8');

export default function Home() {
  return (
    <>
      <JsonLd data={{
        '@context': 'https://schema.org', '@type': 'LocalBusiness', name: 'Ahluwalia Farm', url: SITE_URL,
        image: SITE_URL + '/images/hero.webp', email: EMAIL, telephone: PHONE_DISPLAY, sameAs: [INSTAGRAM],
        address: { '@type': 'PostalAddress', addressLocality: 'Amritsar', addressRegion: 'Punjab', addressCountry: 'IN' },
        description: 'Raw & unprocessed honey in six varieties, Honey Rose Gulkand and cage-free eggs from Amritsar, Punjab. Honey and gulkand are delivered across India.',
        areaServed: { '@type': 'Country', name: 'India' }, priceRange: '₹₹', identifier: 'FSSAI ' + FSSAI,
      }} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Ahluwalia Farm', url: SITE_URL, inLanguage: 'en-IN' }} />
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': products }} />
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [
        ['Do you deliver honey across India?', 'Yes. Honey and Honey Rose Gulkand are delivered across India by courier. Delivery is free on orders of ₹1,000 or more. Eggs are delivered in Amritsar only.'],
        ['Is your honey raw and unprocessed?', 'Yes. Ahluwalia Farm honey is raw and unprocessed, straight from the farm in Amritsar, Punjab, with nothing added. We are FSSAI licensed (' + FSSAI + ').'],
        ['Which honey varieties do you sell?', 'Multiflora, Mustard, Jamun, Ajwain, Kashmiri Acacia and Black Forest honey, in 250 g and 500 g jars (Multiflora also in 1 kg).'],
        ['How do I order?', 'Choose a honey and jar size on the website and add it to your cart. Gulkand and eggs are ordered on WhatsApp.'],
      ].map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }} />
      <div style={{ display: 'contents' }} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: html }} />
    </>
  );
}
