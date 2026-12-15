import './retail.css';
import { SITE_URL } from '@/lib/config/site';
import { getRetailer, retailOn } from '@/lib/server/retailer';
import { outIds } from '@/lib/server/stock';
import RetailProvider from '@/components/retail/RetailProvider';
import RetailHeader from '@/components/retail/RetailHeader';
import RetailFooter from '@/components/retail/RetailFooter';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Retailer store', template: '%s | Ahluwalia Farm Retail' },
  robots: { index: false, follow: false },
  manifest: '/retail.webmanifest',
  appleWebApp: { capable: true, title: 'Farm Retail', statusBarStyle: 'default' },
  icons: { icon: [{ url: '/icon.png', type: 'image/png', sizes: '512x512' }, { url: '/favicon.ico', sizes: '48x48' }], apple: '/admin-apple-touch.png' },
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#46593B' };
export const dynamic = 'force-dynamic';

export default async function RetailLayout({ children }) {
  const me = await getRetailer();
  const out = await outIds();
  return (
    <html lang="en">
      <head><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" /></head>
      <body>
        <RetailProvider user={me} on={retailOn()} out={out}>
          <RetailHeader />
          <main className="rt-main">{children}</main>
          <RetailFooter />
        </RetailProvider>
      </body>
    </html>
  );
}
