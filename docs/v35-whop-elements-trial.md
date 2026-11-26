# V35 — Whop Elements metadata trial (no D1)

This is an opt-in browser integration staged on V34 signed checkout reference. Current live production code is **unchanged** until PRs are merged and a manual rollout is approved.

## Official integration
Whop describes non-React Elements as:
- Script: `https://cdn.whop.com/elements/amber/elements.js` with `data-whop-elements`.
- `window.WhopElements().checkout.create({plan,metadata})`, followed by `.create('checkout').mount(element)`.
- The custom `metadata.shopify_checkout_reference` carries a short-lived HMAC proof created by the Worker. It is NOT customer PII.

References:
- https://whop.com/blog/how-to-use-the-whop-api/
- https://whop.com/blog/add-checkout-to-nextjs-app/

## Triple opt-in
The new Elements browser branch runs only when ALL conditions hold:
1. Existing Shopify store's `whop_embed_test_enabled=true`.
2. A verified Shopify quote and matching Whop plan/price are available, and Worker secret `CHECKOUT_CORRELATION_SECRET` exists (at least 32 characters).
3. Independent Worker environment variable `WHOP_ELEMENTS_METADATA_TEST=true`.

Without all requirements, original legacy Whop embed branch remains the default, subject to the existing store-level gate. No secrets or payment records are stored in GitHub.

**Risk:** When enabled against a real Whop plan, Elements can charge real money. Do not turn on the trial until explicit manual sandbox preparation. Auto Shopify order creation remains disabled, so a paid customer may not have an order.

## What remains unverified
- A complete rendered Elements iframe and browser-specific wallet availability.
- Whether actual Whop payment webhooks or payment API include this checkout metadata in a stable documented field.
- Exact source-of-truth calculation and durable Shopify-only storage of quote, address, discounts and shipping.
- Atomic, crash-recoverable order sync and no duplicated fulfillment.

**No D1, KV, R2, Durable Objects, or new external database.** This does not enable automatic Shopify order creation. To validate, the user will need an approved Whop sandbox merchant/plan and browser test; do not use a live card.
