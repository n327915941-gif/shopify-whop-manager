# V34 signed Shopify-to-Whop checkout reference (no database)

This is a **preparatory security boundary**, not a completed payment integration.

Whop's 2026 Elements documentation supports metadata on embedded checkout sessions. Unlike the older simple `loader.js` HTML embed (currently deployed in this project), Elements has a JavaScript `checkout.create({ plan, metadata, returnUrl })` interface. The migration and verification of metadata echo through the webhook are **not implemented in this PR**.

## Implemented
After a trusted Shopify signed App Proxy quote and a matching Whop one-time plan are validated, Worker can optionally sign a short-lived reference containing: random checkout ID, store ID, Whop profile, plan ID, cart digest, currency, verified quote total (in cents) and issuance/expiry times.

Enable signing only with a Worker Secret `CHECKOUT_CORRELATION_SECRET` (random >=32 chars). Without it, the Worker returns null and preserves existing behavior. The proof uses HMAC SHA-256 and expires after 10 minutes; it has no customer address, email or other personal details. Do **not** place its signing secret in source code or GitHub.

The signed reference is returned as `checkout_reference` with explicit `checkout_reference_usage:'not_connected_to_live_embed_or_order_creation'`. The current Whop loader **does not consume it** and automatic Shopify orders stay disabled.

## Required before live sync
1. Verify the official Elements browser integration and metadata propagation in Whop sandbox.
2. Store a trusted full quote and shipping/contact information via Shopify's existing metafields, not D1, with authenticated checkout access and retention policy. Never put customer PII into Whop metadata.
3. Fetch the resulting payment independently from Whop; validate returned signed metadata, plan/merchant, exact charged amount and current refund status.
4. Implement Shopify atomic order claim, idempotent state transitions, uncertain-result recovery and a complete proof of final order totals including tax and delivery.
5. Validate the full workflow with a sandbox payment and then an expressly approved small production payment.

## No-D1 guarantee
No D1, KV, R2, Durable Objects or additional external database. No true payment capture, auto-order creation or customer-charge changes.
Sources:
- https://whop.com/blog/how-to-use-the-whop-api/
- https://whop.com/blog/integrate-checkout-api/
