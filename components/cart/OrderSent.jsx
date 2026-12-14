import { PHONE_DISPLAY } from '@/lib/config/site';

// Shown after the order is saved and WhatsApp has been opened.
export default function OrderSent({ done }) {
  return (
    <div className="done">
      <h2>Order {done.id} sent</h2>
      <p className="note">If WhatsApp did not open, copy the message below and send it to {PHONE_DISPLAY}. Your cart has been cleared. Keep the order number to track it.</p>
      <pre>{done.text}</pre>
      <div className="row">
        <button className="ghost" type="button" onClick={() => navigator.clipboard?.writeText(done.text)}>Copy message</button>
        <a className="ghost" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }} href={done.url} target="_blank" rel="noopener">Open WhatsApp</a>
        <a className="btn" href={'/order/' + done.id}>View order</a>
      </div>
    </div>
  );
}
