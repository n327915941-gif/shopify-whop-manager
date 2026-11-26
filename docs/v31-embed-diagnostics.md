# V31 Whop embedded checkout diagnostics

This revision adds status feedback to the existing signed Shopify App Proxy checkout. It does **not** change the Whop plan ownership/price gate, enable Whop charges by default, or create Shopify orders.

## What customers / testers will see
After a fully verified Shopify shipping/discount quote, with the opt-in Whop test plan configured and validated:
1. The page displays that the official Whop loader is being fetched.
2. On loader failure it displays a network/CSP diagnosis.
3. On loader success it watches for an iframe inside the official checkout container.
4. It reports iframe detection, or a non-detection warning after 12 seconds. Frame detection is not evidence of successful payment or proof that every payment method is available.

Changes to customer details invalidate the quote and remove the previous Whop embed, watcher and pending timeout.

## Before enabling any live test
- Confirm the official Plan ID, store-to-Whop account binding, product ownership, USD one-time pricing and final Shopify total.
- Confirm the allowed payment domain and Apple Pay configuration in Whop; supported wallets vary by device and browser.
- Do not enter real card details unless you intend a real charge.
- A successful Whop transaction **does not automatically create a Shopify order** in this version.

## Remaining blocker for the user's combined acceptance criteria
A secure end-to-end payment-to-order process must link the exact signed cart/quote to an independently verified Whop payment, preserve shipping address and totals, and atomically prevent duplicate Shopify order creation with crash recovery **without a new database**. The current frontend and backend do not provide that full guarantee. Until implemented and tested, never present a real payment as a completed Shopify order.
