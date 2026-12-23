import { FREE_DELIVERY_AT, DISCOUNT } from '@/lib/data/catalog';
import { fmt } from './format';

const IMG = { multiflora: 'm-multi', mustard: 'm-mustard', jamun: 'm-jamun', ajwain: 'm-ajwain', kashmiri: 'm-kashmiri', blackforest: 'm-blackforest-500' };
const thumb = (id) => { const k = /^honey-([a-z]+)-/.exec(String(id)); return k && IMG[k[1]] ? '/images/' + IMG[k[1]] + '.webp' : null; };

// The jars in the cart with quantity buttons, and the price summary below them.
export default function CartLines({ AF, items, addr, quote, quoteErr, done }) {
  const has = items.length > 0;
  const sub = items.reduce((t, i) => t + i.price * i.qty, 0);
  const mrp = items.reduce((t, i) => t + (i.mrp || i.price) * i.qty, 0);
  const left = FREE_DELIVERY_AT - sub;
  const d = quote?.delivery;
  const setQty = (idx, q) => { const list = AF.cart.items(); list[idx].qty = Math.max(1, Math.min(50, q)); AF.cart.save(list); };
  const remove = (idx) => { const list = AF.cart.items(); list.splice(idx, 1); AF.cart.save(list); };

  return (
    <section className="panel" aria-labelledby="ch">
      <h2 id="ch">Cart</h2>
      {AF && !has && !done && <div className="empty"><p>Your cart is empty.</p><a className="btn" href="/#tickets">Choose a honey jar</a></div>}
      <ul className="lines">
        {items.map((it, idx) => (
          <li className="line" key={it.id}>
            <div className="th">
              {thumb(it.id) && <img src={thumb(it.id)} alt="" width="64" height="64" loading="lazy" />}
              <div>
              <b>{it.name}</b>
              <div className="meta">{it.size} · {fmt(it.price)} each{it.mrp > it.price ? ' (was ' + fmt(it.mrp) + ')' : ''}</div>
              <div className="qty">
                <button type="button" aria-label="Fewer" onClick={() => setQty(idx, it.qty - 1)}>−</button>
                <output>{it.qty}</output>
                <button type="button" aria-label="More" onClick={() => setQty(idx, it.qty + 1)}>+</button>
              </div>
              </div>
            </div>
            <div><div className="sum">{fmt(it.price * it.qty)}</div><button className="rm" type="button" onClick={() => remove(idx)}>Remove</button></div>
          </li>
        ))}
      </ul>
      {has && (
        <div>
          <div className="meter" aria-hidden="true"><i style={{ width: Math.min(100, sub / FREE_DELIVERY_AT * 100) + '%' }} /></div>
          <p className="s" style={{ margin: '8px 0 14px' }}>{left > 0 ? 'Add ' + fmt(left) + ' more for free delivery.' : 'You have free delivery on this order.'}</p>
          <div className="sum2">
            <div><span>Jars at full price</span><span>{fmt(mrp)}</span></div>
            <div className="save"><span>{Math.round(DISCOUNT * 100)}% jar discount</span><span>− {fmt(mrp - sub)}</span></div>
            <div><span>Items total</span><span>{fmt(sub)}</span></div>
            <div><span>{addr ? 'Delivery to ' + addr.pin : 'Delivery'}</span><span>{d ? (d.free ? 'Free' : fmt(d.charge)) : (sub >= FREE_DELIVERY_AT ? 'Free' : 'Choose address')}</span></div>
            <div className="grand"><span>You pay</span><strong>{fmt(sub + (d ? d.pay : 0))}</strong></div>
          </div>
          <p className="note" style={{ marginTop: 12 }}>
            {quoteErr || (d ? (!d.serviceable ? 'We cannot deliver to this pincode yet. WhatsApp us and we will try to arrange it.'
              : d.free ? 'Delivery is free because your items total is ' + fmt(FREE_DELIVERY_AT) + ' or more.'
              : (d.source === 'shiprocket' ? 'Courier charge for your pincode' + (d.courier ? ' (' + d.courier + ')' : '') + (d.etd ? ', arriving about ' + d.etd : '') + '.'
                : 'Estimated courier charge for ' + d.zone + ' and about ' + quote.weightKg.toFixed(1) + ' kg. The final charge is confirmed on WhatsApp.'))
              : 'Pick a delivery address to see the delivery charge.')}
          </p>
        </div>
      )}
    </section>
  );
}
