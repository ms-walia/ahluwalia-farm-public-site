import RetailStore from '@/components/retail/RetailStore';
import { getRetailer, retailOn } from '@/lib/server/retailer';

// Retailer store: not linked from the public site and kept out of search.
export const metadata = { title: 'Retailer store', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function Page() {
  const me = await getRetailer();
  return <RetailStore on={retailOn()} name={me?.name || null} address={me?.address || ''} />;
}
