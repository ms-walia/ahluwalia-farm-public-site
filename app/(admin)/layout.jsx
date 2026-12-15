import './admin.css';

export const metadata = {
  title: { default: 'Admin', template: '%s | Ahluwalia Farm Admin' },
  robots: { index: false, follow: false },
  manifest: '/admin.webmanifest',
  appleWebApp: { capable: true, title: 'Farm Admin', statusBarStyle: 'black-translucent' },
  icons: { icon: [{ url: '/icon.png', type: 'image/png', sizes: '512x512' }, { url: '/favicon.ico', sizes: '48x48' }], apple: '/admin-apple-touch.png' },
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#33422b' };
export const dynamic = 'force-dynamic';

export default function AdminLayout({ children }) {
  return (<html lang="en"><body>{children}</body></html>);
}
