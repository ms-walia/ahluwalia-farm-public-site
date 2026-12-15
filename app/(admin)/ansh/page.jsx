import AdminApp from '@/components/admin/AdminApp';
import { isAdmin } from '@/lib/server/session';

export const metadata = { title: 'Orders' };
export const dynamic = 'force-dynamic';

export default async function AdminPage() { return <AdminApp loggedIn={await isAdmin()} />; }
