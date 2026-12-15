'use client';
import { useState } from 'react';
import { UPI_ID, UPI_NAME, WA_NUMBER } from '@/lib/config/site';

// Pay by UPI: scan the QR, or tap to open a UPI app on the phone.
export default function PayBox({ amount, note, orderId }) {
  const [copied, setCopied] = useState(false);
  const link = 'upi://pay?pa=' + UPI_ID + '&pn=' + encodeURIComponent(UPI_NAME) + (amount ? '&am=' + Math.round(amount) + '&cu=INR' : '') + (note ? '&tn=' + encodeURIComponent(note) : '');
  const copy = async () => { try { await navigator.clipboard.writeText(UPI_ID); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {} };
  return (
    <div className="rt-pay">
      <img src="/images/pay-qr.png" width="180" height="180" alt={'UPI QR code to pay ' + UPI_NAME} />
      <div>
        <b>Pay by UPI</b>
        <p>Scan the QR with any UPI app{amount ? ', and pay ₹' + Math.round(amount).toLocaleString('en-IN') : ''}.</p>
        <p className="rt-pay__id"><code>{UPI_ID}</code> <button type="button" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button></p>
        <a className="rt-btn rt-btn--sm rt-pay__app" href={link}>Pay in my UPI app</a>
        <a className="rt-btn rt-btn--wa rt-btn--sm rt-pay__app" href={'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent('Hello, I have paid' + (orderId ? ' for order ' + orderId : '') + (amount ? ' (Rs ' + Math.round(amount).toLocaleString('en-IN') + ')' : '') + '. Payment screenshot attached.')} target="_blank" rel="noopener">Send payment screenshot</a>
        <small>We confirm the payment after we see it in our bank. Until then it shows as not confirmed.</small>
      </div>
    </div>
  );
}
