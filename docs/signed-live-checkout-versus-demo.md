# Signed Shopify cart versus mock UI preview

The `/checkout-preview` route displays a **static demonstration only**. It never contains a Shopify-signed cart or live quote; consequently the Whop payment region is a placeholder. A screenshot of that route does **not** prove an embedded Whop component was removed.

The **existing live checkout entry** is the installed Shopify Theme App Extension's cart Checkout button, which navigates via Shopify signed App Proxy to `/proxy/checkout`. The signed page now uses a merchant-facing UI with contact, delivery, shipping selection and coupon input; it removes fake credit card / Google Pay buttons and clearly indicates that the official Whop embed is awaiting the total reconciliation.

The page calls `POST /proxy/checkout` with the same signed App Proxy URL after complete address and shipping selection. Only an exact non-estimated Shopify quote with reconciled tax, duty, shipping, discount allocations, *and* a matching configured one-time Whop plan can result in a `whop-checkout-embed` mount. It still calls Whop's official `js.whop.com/static/checkout/loader.js`, never handles payment card inputs itself.

The existing Whop test plan may **charge real money**: the code's `whop_embed_test_enabled` flag does not prove Whop Sandbox mode or guarantee no charge. Automatic Shopify PAID order sync has NOT been verified and is still disabled without a dedicated queue + per-store opt-in + valid provider evidence. Do not treat this UI as production readiness, or ask a customer to pay before the completed end-to-end acceptance test.

Shopify's `orderCreate` supports shipping lines, tax lines and a single supported discount code; arbitrary discounts, custom tax rates, multi-item product mappings, exact Whop checkout metadata, full shipping identity and fulfilled-order totals require proven provider evidence and a controlled Shopify write/readback test before unconditional activation.
