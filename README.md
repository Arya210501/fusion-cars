# FUSION CARS
Run: `node server.js` (Node 18+, no npm install needed), then open http://localhost:3000

Features: car catalogue, test drives, pre-orders with deposit, service bookings, SIMULATED UPI payments, order tracking.

- Photos: put JPGs in `public/images/` using the filenames in `data/cars.json` (or paste any image URL into the "image" field).
- Cars, services and prices: edit `data/cars.json` and `data/services.json`.
- Saved data: `orders.json` (test drives), `preorders.json`, `bookings.json`, `payments.json`, `subscribers.json`.
- Admin view: `curl -H "x-admin-key: change-me" localhost:3000/api/admin`

Settings (environment variables), for example:
  ADMIN_KEY=secret DEPOSIT=50000 node server.js
- ADMIN_KEY: admin password (default change-me)
- DEPOSIT: pre-order deposit in rupees (default 100000)
- MERCHANT_VPA: your UPI ID shown in the payment link (default fusioncars@upi)
- SIMULATE_PAYMENTS: set to false to disable the fake Approve/Decline buttons when using a real gateway

UPI payments here are a simulation. To take real money, connect a gateway such as Razorpay or Cashfree
and mark orders paid only from the gateway's signed webhook.
## 11. Real payments with Razorpay (test mode is free)

1. Create a free account at https://razorpay.com. Test mode works straight away, with no KYC and no real money.
2. In the Razorpay Dashboard switch to Test Mode, then open Account & Settings > API Keys > Generate Key. Save the Key Id (starts with rzp_test_) and the Key Secret.
3. Start the server with the keys. Never put the secret in any file inside `public`.

PowerShell (Windows):
```
$env:RAZORPAY_KEY_ID="rzp_test_xxxxxxxx"; $env:RAZORPAY_KEY_SECRET="your_secret"; node server.js
```
Command Prompt (Windows):
```
set RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
set RAZORPAY_KEY_SECRET=your_secret
node server.js
```
Mac or Linux:
```
RAZORPAY_KEY_ID=rzp_test_xxxxxxxx RAZORPAY_KEY_SECRET=your_secret node server.js
```
The terminal should say `payments: Razorpay TEST`. In the Razorpay window, test UPI ID `success@razorpay` succeeds and `failure@razorpay` fails.

Going live: finish KYC in the Razorpay Dashboard, generate Live keys (rzp_live_...) and start the server with them. The site must run on a public HTTPS address.

Optional webhook (recommended when live): in Dashboard > Webhooks add `https://your-site/api/payments/razorpay/webhook`, tick payment.captured, set a secret, and start the server with `RAZORPAY_WEBHOOK_SECRET` set to it.