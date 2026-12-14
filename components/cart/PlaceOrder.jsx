import { fmt } from './format';

// Payment choice, notes and the final button.
export default function PlaceOrder({ online, method, setMethod, notes, setNotes, err, busy, disabled, amount, onSubmit }) {
  return (
    <form onSubmit={onSubmit} noValidate style={{ marginTop: 18 }}>
      <div className="addr" role="radiogroup" aria-label="How to pay">
        <label className={'pay-opt' + (online ? '' : ' off')}>
          <input type="radio" name="pay" disabled={!online} checked={method === 'online'} onChange={() => setMethod('online')} />
          <span><b>Pay online</b><small>{online ? 'UPI, cards and netbanking through Razorpay.' : 'Coming soon. Switched on once Razorpay is connected.'}</small></span>
        </label>
        <label className="pay-opt">
          <input type="radio" name="pay" checked={method === 'whatsapp'} onChange={() => setMethod('whatsapp')} />
          <span><b>Send order on WhatsApp</b><small>We confirm the order and payment details there.</small></span>
        </label>
      </div>
      <label>Notes (optional)<input value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={200} placeholder="Preferred time, gift message" /></label>
      <p className="err" role="alert">{err}</p>
      <button className="send" type="submit" disabled={busy || disabled}>{busy ? 'Please wait…' : method === 'online' ? 'Pay ' + fmt(amount) : 'Send order on WhatsApp'}</button>
    </form>
  );
}
