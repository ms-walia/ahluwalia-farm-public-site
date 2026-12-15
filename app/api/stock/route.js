import { json } from '@/lib/server/http';
import { outIds } from '@/lib/server/stock';

export const dynamic = 'force-dynamic';

// Public: which products are out of stock, so the website can show it.
export async function GET() {
  const r = json({ out: await outIds() });
  r.headers.set('Cache-Control', 'no-store');
  return r;
}
