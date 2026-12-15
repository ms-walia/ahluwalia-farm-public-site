'use client';
import { BULK_KG } from '@/lib/data/retail';
import { useRetail } from './RetailProvider';

// Shows how close the basket is to the 20 kg rate.
export default function BulkMeter({ compact = false }) {
  const { priced } = useRetail();
  const kg = priced?.kg || 0, pct = Math.min(100, (kg / BULK_KG) * 100), bulk = kg >= BULK_KG;
  const fmt = (n) => (Math.round(n * 100) / 100).toString();
  return (
    <div className={'rt-meter' + (compact ? ' rt-meter--c' : '')}>
      <div className="rt-meter__top"><b>{fmt(kg)} kg</b><span>{bulk ? 'You have the 20 kg rate' : fmt(BULK_KG - kg) + ' kg more for the 20 kg rate'}</span></div>
      <div className="rt-meter__bar" role="progressbar" aria-valuemin="0" aria-valuemax={BULK_KG} aria-valuenow={Math.min(kg, BULK_KG)} aria-label="Progress to the 20 kg rate"><i style={{ width: pct + '%' }} /></div>
    </div>
  );
}
