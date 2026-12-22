import { json } from '@/lib/server/http';
import { razorpayOn } from '@/lib/server/razorpay';
import { demoMode } from '@/lib/server/session';
import { emailLoginOn } from '@/lib/server/firebase';
// What the browser may know: which payment and login options are switched on. No keys, no secrets (the Google client ID is public by design).
export async function GET() { return json({ onlinePayment: razorpayOn(), emailLogin: emailLoginOn(), phoneLogin: demoMode(), googleClientId: emailLoginOn() ? (process.env.GOOGLE_CLIENT_ID || '') : '' }); }
