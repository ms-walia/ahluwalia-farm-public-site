import AdminApp from '@/components/AdminApp';
import { isAdmin } from '@/lib/server/session';
export const metadata = { title: 'Orders (admin)', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';
export default async function AdminPage() { return <main style={{ maxWidth: 1080 }}><AdminApp loggedIn={await isAdmin()} /></main>; }
