import fs from 'node:fs';
import path from 'node:path';
import JsonLd from '@/lib/seo/JsonLd';
import { SITE_URL, EMAIL, PHONE_DISPLAY, INSTAGRAM } from '@/lib/config/site';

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
        description: 'Raw & unprocessed honey in five varieties and fresh cage-free eggs from Amritsar, Punjab.',
      }} />
      <div style={{ display: 'contents' }} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: html }} />
    </>
  );
}
