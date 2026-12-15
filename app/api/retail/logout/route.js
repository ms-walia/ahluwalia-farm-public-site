import { json } from '@/lib/server/http';
import { clearRetailer } from '@/lib/server/retailer';
export async function POST() { await clearRetailer(); return json({ ok: true }); }
