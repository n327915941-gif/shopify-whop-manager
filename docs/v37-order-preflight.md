# V37 Shopify–Whop order safety preflight (read-only)

Whop Sandbox now confirms the HMAC reference survives payment: `pay_VrkHXbrIj7txYD`, USD 1.00, paid/succeeded, `checkout_correlation.verified=true`. This only proves a **Sandbox checkout ID**, not binding to a Shopify cart, final quote, address, or final order.

This branch supplies a **pure no-network**, no-write module `v37-order-preflight.js` that documents and tests the safety gates needed before production auto-creation. It is not wired to the existing production routes and cannot create orders.

The existing `v26-shopify-quote.js` verifies Shopify Storefront delivery/discount/final quote; the existing manual import mechanism uses a shop-owned metafield `whop_sync.p_<sha256(payment)>` with Shopify `compareDigest` and requires explicit manual enablement. Those real integrations still need to be safely bound to actual signed Shopify checkout sessions and independent Whop payment responses. In particular, a signed reference alone must not assert that customer address, discounts or cart items have been persisted. Concurrent writes, lock recovery, stale quote and payment replay also require explicit integration tests.

All outcomes continue `order_creation_allowed:false`, `automatic_order_sync:false`, `shopify_order_created:false` and `database_required:false`. It uses no D1/KV/new database.

Next engineering step (not included here): create a durable Shopify-native checkout snapshot and payment claim, use signed App Proxy and verified Storefront quote; re-check Whop payment server-side; add idempotent, recoverable order create flow only after permission and end-to-end tests. Existing production Worker is intentionally unchanged.
