# Signed per-payment correlation proof — Sandbox only

This branch enhances the standalone `wild-cake-990a` sandbox Worker without touching production.

After a protected `/embed-check` validates the configured `$1.00 USD` one-time plan, it issues a fresh random, 3-hour HMAC-SHA256 signed reference. The Whop Elements checkout receives the reference as `metadata.sandbox_checkout_reference`. When Whop's independent GET Payment API returns this same field in the completed payment's metadata, the backend verifies it with a domain-separated derived key from the *existing* Sandbox check token.

The metadata payload contains only a random checkout ID, Sandbox merchant, product, plan, currency, amount and expiry. It contains no customer PII and does not store the browser check token.

The signed reference is an **experimental sandbox transaction correlation**, not persistent order fulfillment authorization, not a verified Shopify cart, and not globally single-use (stateless signature alone cannot prevent replay). The current `/panel` recent-payment response includes a redacted `checkout_correlation: {verified,reason,checkout_id?}`, never the signed token or metadata value.

Previous payment `pay_HwfUxxjAZ4Mpyx` predates this feature. It will still show successful payment status, but its new correlation field must be `verified:false` since its metadata only contained `sandbox_test`.

## Test boundary

After GitHub Actions passes, manually deploy the standalone file into **wild-cake-990a only**. Open /embed, verify the $1.00 sandbox plan, perform a fresh **Sandbox fake-card** payment (never a real card), then visit /panel and click “查找最近 Sandbox 测试付款”. Report only redacted JSON.

**No D1, KV, other database, real payment activation, Shopify order creation, or new secret variables**.

This approach is **NOT** adequate for real Shopify order automation: it does not persist the signed Shopify cart, shipping address, taxes, discounts or claim state; real order sync still requires exact quote/payment binding, safe idempotency and failure recovery.
