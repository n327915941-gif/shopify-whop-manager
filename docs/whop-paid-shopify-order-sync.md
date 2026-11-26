# Whop payment.succeeded → Shopify order (opt-in, disabled by default)

This is an **implementation branch**, not a successful live payment integration.

## Existing flow and new wiring
- The Shopify Theme App Extension redirects cart checkout to the signed Worker app proxy **preview**. Production Whop embed remains gated by Shopify quote verification.
- The Worker already accepts `POST /webhook/<whop_profile>`, verifies the raw Standard Webhooks HMAC, timestamp and dedicated Whop profile key, then acknowledges diagnostics. This change **routes only signed `payment.succeeded`** payloads containing `data.id = pay_...` to a strict per-store gate.
- Exactly one enabled Shopify store must be linked to the Whop profile. Multiple stores sharing one Whop account cannot route automatically without a cryptographically bound checkout-store reference; those events remain diagnostic-only.
- Both `WHOP_AUTO_ORDER_SYNC_ENABLED="true"` (global Worker variable) and `SHOPIFY_STORES[store].enable_webhook_order_sync=true` **and** `enable_order_import=true` (per shop) are required to attempt any Shopify write. Additionally, an actual bound `WHOP_ORDER_QUEUE` queue is REQUIRED. Default/unconfigured is **off**, including existing live Worker. Without queue, an enabled webhook returns HTTP 503 rather than pretending to have processed the payment.
- The existing `v25Import` engine performs an authoritative Whop payment GET and owner/status check, verifies detailed zero-tax/zero-shipping totals, confirms shop currency, reads a durable Shopify shop metafield CAS lock, and only then performs a Shopify `orderCreate` with PAID external Whop transaction. The incoming webhook enqueues a minimal verified payment reference to a **durable Cloudflare Queue** and acknowledges promptly. The queue consumer then calls `v25Import` as a preview, followed by create only when preview has zero blockers. Both phases revalidate provider/payment data.
- Errors, ambiguous writes, duplicate/cross-shop associations never get automatic retries or unsupervised failover. **The Shopify shop-metafield CAS lock must be validated in the actual target shop before enabling this mode.** Real-world provider schema and OrderCreate transaction semantics remain unverified. No inventory or fulfillment should auto-release.

## Not yet solved
- Existing direct-plan Whop embeds may lack an immutable store/checkout/order reference; multiple Shopify stores sharing one Whop account are intentionally unsupported by this gate.
- Arbitrary shipping, tax, discounts and mapped Shopify line items cannot be automatically reconciled by the existing V25 importer. It correctly rejects these cases; **do not flip the opt-in flags as a workaround**.
- Whop webhook may be delivered more than once. No in-memory dedup is used; only the durable Shopify CAS lock provides the write gate. Ambiguous outcomes require a manual order lookup before any retry.
- Proper end-to-end sandbox charge, signed webhook delivery, Shopify order PAID readback, order association and fulfillment controls still require provider-side tests.

The deployed main Worker is not changed by this draft PR. The implementation deliberately does not turn on payment or order creation for existing stores. Use sandbox evidence and a dedicated test store before authorizing the flags.

## Queue requirements before a live activation

Create a **new dedicated** Cloudflare Queue for this integration and bind it to the main Worker as a producer with binding `WHOP_ORDER_QUEUE`; configure the main Worker as its consumer. The GitHub repo intentionally does **not** turn on queue binding or automatic order creation: creating a queue is an account-level Cloudflare operation and must be checked first. The consumer reads queued payment references, re-checks the store binding and all enable flags, queries Whop payment and Shopify shop independently, and only creates an order if existing conservative importer allows it. It acknowledges (does not automatically retry) ambiguous outcomes to avoid duplicate orders, and logs a **manual reconciliation** marker instead. External monitoring/manual reconciliation procedure must exist before production activation.

This is essential because Whop webhook responses should be returned within **5 seconds**; attempting Shopify order mutations inline risks Whop redelivering the same message. The default diagnostic-only path continues to work even when no queue exists.

A successful CI run **does not** mean that the Cloudflare Queue, Shopify OrderCreate shape, checkout metadata, buyer shipping information or live Whop event delivery have been verified. Do not enable the flags until all these are validated.
