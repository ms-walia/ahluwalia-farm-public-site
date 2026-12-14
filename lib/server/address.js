import { STATES } from '@/lib/data/states';
import { clean, validPin, validPhone } from '@/lib/clean';

// Returns { address } or { error }
export function checkAddress(a) {
  if (!a || typeof a !== 'object') return { error: 'Please add a delivery address.' };
  const address = {
    name: clean(a.name, 60),
    phone: String(a.phone ?? '').replace(/\D/g, ''),
    line: clean(a.line, 200),
    city: clean(a.city, 60),
    state: clean(a.state, 60),
    pin: String(a.pin ?? '').trim(),
  };
  if (address.name.length < 2) return { error: 'Enter the name for delivery.' };
  if (!validPhone(address.phone)) return { error: 'Enter a valid 10-digit mobile number.' };
  if (address.line.length < 6) return { error: 'Enter your house, street and area.' };
  if (address.city.length < 2) return { error: 'Enter your city.' };
  if (!STATES.includes(address.state)) return { error: 'Choose your state.' };
  if (!validPin(address.pin)) return { error: 'Enter a valid 6-digit pincode.' };
  return { address };
}
