import { getRetailer } from '@/lib/server/retailer';
import LoginForm from '@/components/retail/LoginForm';
import OrdersView from '@/components/retail/OrdersView';

export const metadata = { title: 'Past orders' };

export default async function Page() {
  const me = await getRetailer();
  return me ? <OrdersView /> : <LoginForm />;
}
