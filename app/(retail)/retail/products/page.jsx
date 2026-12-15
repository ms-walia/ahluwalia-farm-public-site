import { getRetailer } from '@/lib/server/retailer';
import LoginForm from '@/components/retail/LoginForm';
import ProductsView from '@/components/retail/ProductsView';

export const metadata = { title: 'Products' };

export default async function Page() {
  const me = await getRetailer();
  return me ? <ProductsView /> : <LoginForm />;
}
