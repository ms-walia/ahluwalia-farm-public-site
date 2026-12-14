import './site.css';
import { SITE_URL } from '@/lib/config/site';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Ahluwalia Farm', template: '%s | Ahluwalia Farm' },
  robots: { index: false, follow: true }, // cart, order, admin and tracking pages stay out of search; policy pages override this
  icons: { icon: [{ url: '/icon.png', type: 'image/png', sizes: '512x512' }, { url: '/favicon.ico', sizes: '48x48' }], apple: '/apple-touch-icon.png' },
};
export const viewport = { width: 'device-width', initialScale: 1 };

export default function SiteLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      </head>
      <body>
        <div className="bar">
          <a className="logo" href="/">Ahluwalia<span>Farm</span></a>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <a className="back" href="/track">Track order</a>
            <a className="back" href="/#tickets">Keep shopping</a>
          </div>
        </div>
        {children}
      </body>
    </html>
  );
}
