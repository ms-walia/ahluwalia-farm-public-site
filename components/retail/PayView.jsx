'use client';
import Link from 'next/link';
import PayBox from './PayBox';
import { WA_NUMBER } from '@/lib/config/site';

export default function PayView() {
  const wa = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent('Hello, I have made a payment. Screenshot attached.');
  return (
    <>
      <div className="rt-pagehead"><h1>Pay</h1><p className="rt-lead">Pay for your order by UPI. Scan the QR with any UPI app, then send us the screenshot on WhatsApp.</p></div>
      <PayBox />
      <div className="rt-cta"><a className="rt-btn rt-btn--wa" href={wa} target="_blank" rel="noopener">Send payment screenshot</a><Link className="rt-btn rt-btn--ghost" href="/retail/orders">Past orders</Link></div>
    </>
  );
}
