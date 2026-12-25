import './home.css';
import { DEVICE_SCRIPT } from '@/lib/config/device-script';
import { SITE_URL } from '@/lib/config/site';

const TITLE = 'Buy Raw Honey Online India | Ahluwalia Farm — Pure Unprocessed Honey from Punjab';
const DESC = 'Buy pure raw honey online, delivered across India. Six varieties: Multiflora, Mustard, Jamun, Ajwain, Kashmiri Acacia and Black Forest. Unprocessed, FSSAI licensed, from our farm in Amritsar, Punjab. Free delivery over ₹1,000.';
const KEYWORDS = ['raw honey online India', 'buy pure honey online', 'unprocessed honey', 'multiflora honey', 'mustard honey', 'jamun honey', 'ajwain honey', 'kashmiri acacia honey', 'black forest honey', 'honey rose gulkand', 'organic honey Punjab', 'farm fresh honey', 'Ahluwalia Farm'];

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESC,
  keywords: KEYWORDS,
  alternates: { canonical: '/' },
  openGraph: { type: 'website', title: TITLE, description: DESC, images: ['/images/hero.webp'], siteName: 'Ahluwalia Farm', locale: 'en_IN' },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESC, images: ['/images/hero.webp'] },
  robots: { index: true, follow: true, googleBot: { 'max-image-preview': 'large', 'max-snippet': -1 } },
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
