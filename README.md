# Ahluwalia Farm (Next.js)

Honey and eggs shop for Ahluwalia Farm, Amritsar. Next.js App Router with its own backend (API routes).
Payments (Razorpay) and shipping (Shiprocket) are built in but **switched off until you add their keys**.

## Run it

```
npm install
cp .env.example .env.local     # then fill in what you have
npm run dev                    # http://localhost:3000
npm run build && npm start     # production check
```

## Pages

| Address | What it is |
|---|---|
| `/` | Home page (content in `content/home.html`, styles in `app/(home)/home.css`) |
| `/cart` | Cart, delivery address, pay online or send on WhatsApp |
| `/order/AF-XXXXXXXX` | One order: items, progress, tracking, "Pay now" if unpaid. Only the buyer or admin can open it |
| `/track` | Customer tracking with order number + phone number |
| `/ansh` | Hidden orders portal (not linked anywhere, kept out of search) (password = `ADMIN_PASSWORD`): mark paid, change status, create Shiprocket shipment, set tracking number |
| `/policy/shipping`, `/refunds`, `/privacy`, `/terms` | Pages Razorpay asks to see. **Draft text**: read and edit `lib/policies.js`, then set `POLICIES_REVIEWED = true` |

## How an order flows

1. Browser sends only item ids and quantities. The server prices them from `lib/catalog.js` (the only place prices live), checks the address, works out delivery, and saves the order.
2. **WhatsApp** (works today): the order is saved and a WhatsApp message with the order number opens.
3. **Pay online** (needs Razorpay keys): server creates a Razorpay order for the server-calculated total, Razorpay's window opens, the server verifies the payment signature, then marks the order paid. `/api/payment/webhook` catches customers who pay and close the page.
4. **Shipping** (needs Shiprocket keys): delivery charge and serviceability come from Shiprocket by pincode (built-in rate card until then). In `/ansh`, "Create Shiprocket shipment" sends the order to Shiprocket.

## Before real customers

- [ ] `AUTH_SECRET` (random string), `ADMIN_PASSWORD`, `NEXT_PUBLIC_SITE_URL` set on the host.
- [ ] **Database**: add free Upstash Redis (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`). Without it orders sit in server memory and disappear. `/ansh` shows which mode you are in.
- [ ] **Login**: today any phone number logs in with the demo code `123456`. Connect a real SMS provider (MSG91, Twilio or Firebase) in `app/api/auth/send` and `verify`, then set `ALLOW_DEMO_OTP=false`.
- [ ] **Continue with Google** (optional): create a Web OAuth client ID in Google Cloud console, add the site address under Authorized JavaScript origins, turn on Google in Firebase > Authentication > Sign-in method (add the client ID under Web SDK configuration), then set `GOOGLE_CLIENT_ID`. Blank = the button is hidden.
- [ ] Policies reviewed (see above).
- [ ] Razorpay: put the keys in env, add webhook `https://YOUR-DOMAIN/api/payment/webhook` (events `payment.captured`, `order.paid`) with the same secret as `RAZORPAY_WEBHOOK_SECRET`. Test with test keys, then swap to live keys.
- [ ] Shiprocket: create an **API user** (Settings > API), put its email/password in env, set `SHIPROCKET_PICKUP_LOCATION` (name exactly as in the panel) and `SHIPROCKET_PICKUP_PINCODE`. Set the real packed box size in `lib/shiprocket.js` (`length/breadth/height`). The Shiprocket code follows their public docs but has not been run against a live account: ship one test order first.
- [ ] GST: if you ship outside Punjab you probably need registration first. Ask a CA.

## Secrets

Real keys live only in host environment variables or `.env.local`. `.gitignore` blocks `.env*` (except `.env.example`), `*.pem`, `*.key` and similar. Only `NEXT_PUBLIC_*` values and the Razorpay **key id** reach the browser.

## Notes

- The home page markup is served as one HTML file so its animation scripts (GSAP, Lenis) run against exactly the DOM they were written for. Converting it to React components is possible later.
- Rate limiting is in memory per server instance: fine for a small shop; add Vercel's firewall if you see abuse.

## Code layout

- `lib/config` site facts and the device script; `lib/data` catalogue, states, policy text; `lib/server` everything that runs only on the server (store, session, Razorpay, Shiprocket, quote, rate limit); `lib/seo` JSON-LD; `lib/clean.js` input cleaning.
- `components/CartApp.jsx` composes `components/cart/*` (cart lines, address panel with pincode autofill, payment and notes, order sent, `submitOrder.js` helper).
- `/api/pincode` is the only place the postal service is called (5 s timeout, rate limited). If it is down the customer types city and state.
- `/api/order` accepts a `reqId`: the same checkout sent twice returns the first order instead of creating another.

## Retailer store (/retail)

Not linked from the public site and kept out of search. Each retailer logs in with a username and password and sees the wholesale price list from `lib/data/retail.js` (edit that file to change prices or mark an item in or out of stock). Prices are always worked out on the server. A total of 20 kg or more, any mix of flavours, gets the lower per-kg rate. Orders are saved and appear in `/ansh` marked RETAILER; the retailer sends the order on WhatsApp.

Logins live in the `RETAIL_LOGINS` setting on the host (salted hashes, never in the code). To add or reset a retailer: `node scripts/retail-login.mjs "Name" username`, give them the printed password, and add the printed entry to `RETAIL_LOGINS` (join entries with `;`), then redeploy. Password pattern: `Ahl-<FirstName>-<8 random characters>`.
