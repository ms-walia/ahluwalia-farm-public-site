import './home.css';
import { DEVICE_SCRIPT } from '@/lib/config/device-script';
import { SITE_URL } from '@/lib/config/site';

const TITLE = 'Ahluwalia Farm — Raw honey & cage-free eggs, Amritsar';
const DESC = 'Raw & unprocessed honey in five varieties and fresh cage-free eggs from Ahluwalia Farm, Amritsar, Punjab. Order online or on WhatsApp.';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESC,
  alternates: { canonical: '/' },
  openGraph: { type: 'website', title: TITLE, description: DESC, images: ['/images/hero.webp'], siteName: 'Ahluwalia Farm', locale: 'en_IN' },
  twitter: { card: 'summary_large_image' },
  icons: { icon: [{ url: '/icon.png', type: 'image/png', sizes: '512x512' }, { url: '/favicon.ico', sizes: '48x48' }], apple: '/apple-touch-icon.png' },
};
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function HomeLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Gurmukhi:wght@400;500&display=swap" rel="stylesheet" />
        <link rel="preload" href="https://fonts.gstatic.com/s/astasans/v3/XoHk2Y74XaWovvhMb0cduPcs.woff2" as="font" type="font/woff2" crossOrigin="" />
        <script dangerouslySetInnerHTML={{ __html: DEVICE_SCRIPT }} />
      </head>
      <body className="m-text" suppressHydrationWarning>{children}</body>
    </html>
  );
}
