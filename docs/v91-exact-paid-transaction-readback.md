# V91 — Exact Shopify PAID order and external Whop SALE readback

Adds a pure read-only verifier that accepts authenticated, independently verified Whop Sandbox payment evidence and reads one exact Shopify Order GID. The Shopify GraphQL selection requests **no buyer PII**, and verifies matching `whop_sync.payment_id` and `whop_sync.checkout_id` metafields, `PAID` financial status, `test:true`, exact USD order amount, and one and only one Shopify transaction of kind `SALE`, status `SUCCESS`, gateway `Whop`, test flag true, and exact USD amount.

The query requests `transactionsCount{count}` and `transactions(first:10)`; a count other than one is blocked, rather than trusting a truncated sample. Any missing field or lookup failure fails closed. The response never includes actual payment ID or buyer details. Only a structurally exact positive comparison returns `verified:true`, and **all outcomes preserve** `order_creation_allowed:false`, `automatic_retry_allowed:false`, and `automatic_order_sync:false`. This verifies matching records only, not that Whop actually settled funds: payment evidence must be independently authenticated.

Tests are synthetic and the verifier is not connected to production Worker or existing V80 deployed Worker. No live Shopify reads, writes, payments or Cloudflare deployments occurred. This requires further validation of `transactionsCount` on the actual Shopify Admin 2026-10 schema before future isolated deployment.

Run: `node --test tests/v91-exact-paid-transaction-readback.test.js`.
