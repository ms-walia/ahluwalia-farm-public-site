import './shop.css';
import './nav.css';
import { SITE_URL } from '@/lib/config/site';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  icons: { icon: [{ url: '/icon.png', type: 'image/png', sizes: '512x512' }, { url: '/favicon.ico', sizes: '48x48' }], apple: '/apple-touch-icon.png' },
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#46593B' };

export default function GulkandLayout({ children }) {
  return (
    <html lang="en">
      <head><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" /></head>
      <body>{children}</body>
    </html>
  );
}
