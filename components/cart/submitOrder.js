// Sends the order to the server and, for online payment, opens Razorpay. The server decides every price.
// Returns { error } or { login: true } or { done: {id,text,url} } or { paying: true } (Razorpay window opened).
export async function submitOrder(AF, { items, addr, notes, method, reqId, user }) {
  const r = await AF.post('/api/order', { reqId, items: items.map((i) => ({ id: i.id, qty: i.qty })), address: addr, notes, method });
  if (r.data.login) return { login: true };
  if (!r.ok) return { error: r.data.error || 'Something went wrong. Please try again.' };
  const o = r.data;
  if (o.method === 'online' && o.razorpay) return payOnline(AF, o, user);
  AF.cart.clear();
  return { done: { id: o.id, text: o.whatsapp.text, url: o.whatsapp.url } };
}

function loadCheckout() {
  return new Promise((res, rej) => {
    if (window.Razorpay) return res();
    const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = res; s.onerror = () => rej(new Error('Could not load the payment window.')); document.body.appendChild(s);
  });
}

async function payOnline(AF, o, user) {
  try { await loadCheckout(); } catch (e) { return { error: e.message + ' Your order ' + o.id + ' is saved: you can pay from its page.' }; }
  new window.Razorpay({
    key: o.razorpay.keyId, amount: o.razorpay.amount, currency: o.razorpay.currency, order_id: o.razorpay.orderId,
    name: 'Ahluwalia Farm', description: 'Order ' + o.id, prefill: { name: user.name, contact: '+91' + user.phone }, theme: { color: '#1f3f2a' },
    handler: async (resp) => {
      const v = await AF.post('/api/payment/verify', { orderId: o.id, ...resp });
      AF.cart.clear();
      location.href = '/order/' + o.id + (v.ok ? '' : '?check=1');
    },
    modal: { ondismiss: () => { AF.cart.clear(); location.href = '/order/' + o.id; } },
  }).open();
  return { paying: true };
}
