import { json } from '@/lib/server/http';
import { clearAdmin } from '@/lib/server/session';
export async function POST() { await clearAdmin(); return json({ ok: true }); }
