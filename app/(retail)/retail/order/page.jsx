import { getRetailer } from '@/lib/server/retailer';
import LoginForm from '@/components/retail/LoginForm';
import OrderView from '@/components/retail/OrderView';

export const metadata = { title: 'My order' };

export default async function Page() {
  const me = await getRetailer();
  return me ? <OrderView /> : <LoginForm />;
}
