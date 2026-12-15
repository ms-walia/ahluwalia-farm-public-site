import { getRetailer } from '@/lib/server/retailer';
import LoginForm from '@/components/retail/LoginForm';
import PayView from '@/components/retail/PayView';

export const metadata = { title: 'Pay' };

export default async function Page() {
  const me = await getRetailer();
  return me ? <PayView /> : <LoginForm />;
}
