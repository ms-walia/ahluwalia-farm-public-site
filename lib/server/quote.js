import { FREE_DELIVERY_AT } from '@/lib/data/catalog';
import { shiprocketOn, serviceability } from '@/lib/server/shiprocket';

// Fallback rate card, used until Shiprocket is connected (or if it is unreachable).
const ZONES = [
  { name: 'Punjab, Haryana, Chandigarh, HP, J&K', prefixes: ['12', '13', '14', '15', '16', '17', '18', '19'], base: 50, perHalfKg: 15 },
  { name: 'Delhi, UP, Uttarakhand, Rajasthan', prefixes: ['11', '20', '21', '22', '23', '24', '25', '26', '27', '28', '30', '31', '32', '33', '34'], base: 70, perHalfKg: 20 },
  { name: 'Rest of India', prefixes: [], base: 100, perHalfKg: 30 },
];
function zoneCharge(pin, weightKg) {
  const z = ZONES.find((x) => x.prefixes.some((p) => pin.startsWith(p))) || ZONES[ZONES.length - 1];
  const slabs = Math.max(0, Math.ceil((weightKg - 1) / 0.5));
  return { charge: z.base + slabs * z.perHalfKg, zone: z.name };
}

// Returns { serviceable, charge, free, pay, source, zone?, courier?, etd? }
export async function quoteDelivery({ pin, subtotal, weightKg }) {
  const free = subtotal >= FREE_DELIVERY_AT;
  if (shiprocketOn()) {
    try {
      const s = await serviceability({ pin, weightKg });
      if (!s) return { serviceable: false, charge: 0, free, pay: 0, source: 'shiprocket' };
      return { serviceable: true, charge: s.charge, free, pay: free ? 0 : s.charge, source: 'shiprocket', courier: s.courier, etd: s.etd };
    } catch (e) { console.error('shiprocket quote failed, using rate card:', e.message); }
  }
  const z = zoneCharge(pin, weightKg);
  return { serviceable: true, charge: z.charge, free, pay: free ? 0 : z.charge, source: 'ratecard', zone: z.zone };
}
