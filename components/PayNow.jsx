'use client';
import { useState } from 'react';
// Lets a customer finish paying for an order that is saved but unpaid. Only rendered when Razorpay is switched on.
export default function PayNow({ keyId, orderId, amount, appOrderId, name, phone }) {
  const [err, setErr] = useState('');
  async function pay() {
    setErr('');
    try {
      if (!window.Razorpay) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = res; s.onerror = rej; document.body.appendChild(s); });
      new window.Razorpay({
        key: keyId, amount, currency: 'INR', order_id: orderId, name: 'Ahluwalia Farm', description: 'Order ' + appOrderId, prefill: { name, contact: '+91' + phone }, theme: { color: '#1f3f2a' },
        handler: async (resp) => {
          await fetch('/api/payment/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderId: appOrderId, ...resp }) });
          location.href = '/order/' + appOrderId;
        },
      }).open();
    } catch { setErr('Could not open the payment window. Please try again.'); }
  }
  return (<div><button className="send" type="button" onClick={pay}>Pay now</button><p className="err" role="alert">{err}</p></div>);
}
