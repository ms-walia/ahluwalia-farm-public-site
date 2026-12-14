import { getOrder } from '@/lib/server/store';
import { getUser, isAdmin } from '@/lib/server/session';
import { razorpayOn, razorpayKeyId } from '@/lib/server/razorpay';
import PayNow from '@/components/PayNow';

export const metadata = { title: 'Your order' };
export const dynamic = 'force-dynamic';

const STEPS = [['placed', 'Order placed'], ['paid', 'Payment confirmed'], ['packed', 'Packed'], ['shipped', 'Shipped'], ['delivered', 'Delivered']];
const rank = { awaiting_payment: -1, placed: 0, paid: 1, packed: 2, shipped: 3, delivered: 4, cancelled: -2 };
const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');

export default async function OrderPage({ params, searchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  const order = await getOrder(String(id).toUpperCase());
  const user = await getUser();
  const admin = await isAdmin();

  if (!order) return <main><div className="card"><h2>Order not found</h2><p className="note">We could not find order {String(id).slice(0, 20)}. If you just placed it, give it a moment and refresh. You can also <a href="/track">track it with your phone number</a>.</p></div></main>;
  if (!admin && (!user || user.phone !== order.customer.phone)) return <main><div className="card"><h2>Order {order.id}</h2><p className="note">To keep your details private, please use <a href="/track">Track order</a> with the order number and the phone number you ordered with.</p></div></main>;

  const r = rank[order.status] ?? 0;
  const paid = order.payment.status === 'paid';
  const canPay = !paid && order.payment.method === 'online' && order.status !== 'cancelled' && razorpayOn() && order.payment.razorpayOrderId;
  return (
    <main>
      <div className="pagehead"><h1>Order {order.id}</h1><p className="lead">Placed {new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })} · {order.status === 'cancelled' ? 'Cancelled' : order.status === 'awaiting_payment' ? 'Waiting for payment' : 'In progress'}</p></div>
      {sp?.check && <div className="draft">We could not confirm your payment yet. If money was taken it will show here shortly; otherwise WhatsApp us with the order number.</div>}
      <div className="layout">
        <section className="panel">
          <h2>Items</h2>
          <ul className="lines">{order.items.map((i) => (
            <li className="line" key={i.id}><div><b>{i.name}</b><div className="meta">{i.size} × {i.qty}</div></div><div className="sum">{inr(i.price * i.qty)}</div></li>
          ))}</ul>
          <div className="sum2">
            <div><span>Items total</span><span>{inr(order.totals.subtotal)}</span></div>
            <div><span>Delivery</span><span>{order.totals.delivery ? inr(order.totals.delivery) : 'Free'}</span></div>
            <div className="grand"><span>Total</span><strong>{inr(order.totals.total)}</strong></div>
          </div>
          <p className="note">Payment: {paid ? 'received' : order.payment.method === 'online' ? 'not received yet' : 'to be confirmed on WhatsApp'}</p>
          {canPay && <PayNow keyId={razorpayKeyId()} orderId={order.payment.razorpayOrderId} amount={Math.round(order.totals.total * 100)} appOrderId={order.id} name={order.customer.name} phone={order.customer.phone} />}
        </section>
        <section className="panel">
          <h2>Progress</h2>
          <ol className="tl">{STEPS.map(([k, label], n) => <li key={k} className={r >= n && order.status !== 'cancelled' ? 'on' : ''}>{label}</li>)}</ol>
          {order.shipment?.awb && <p className="note">Courier {order.shipment.courier || ''} · tracking number {order.shipment.awb}{order.shipment.trackUrl ? <> · <a href={order.shipment.trackUrl} target="_blank" rel="noopener">Track parcel</a></> : null}</p>}
          <h2 style={{ marginTop: 8 }}>Delivering to</h2>
          <p className="note">{order.address.name}, {order.address.line}, {order.address.city}, {order.address.state} {order.address.pin}</p>
          <a className="btn" href="/">Back to the farm</a>
        </section>
      </div>
    </main>
  );
}
