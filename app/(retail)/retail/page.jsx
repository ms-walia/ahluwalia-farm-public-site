import { getRetailer } from '@/lib/server/retailer';
import LoginForm from '@/components/retail/LoginForm';
import RetailHome from '@/components/retail/RetailHome';

export const metadata = { title: 'Home' };

export default async function Page() {
  const me = await getRetailer();
  return me ? <RetailHome /> : <LoginForm />;
}
