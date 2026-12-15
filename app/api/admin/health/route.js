import { json } from '@/lib/server/http';
import { isAdmin } from '@/lib/server/session';
import { pingStore } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return json({ error: 'Not allowed' }, 401);
  return json({ store: await pingStore() });
}
