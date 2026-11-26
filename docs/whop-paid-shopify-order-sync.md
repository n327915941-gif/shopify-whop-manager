# Whop payment.succeeded → Shopify order (opt-in, disabled by default)

This is an **implementation branch**, not a successful live payment integration.

## Existing flow and new wiring
- The Shopify Theme App Extension redirects cart checkout to the signed Worker app proxy **preview**. Production Whop embed remains gated by Shopify quote verification.
- The Worker already accepts `POST /webhook/<whop_profile>`, verifies the raw Standard Webhooks HMAC, timestamp and dedicated Whop profile key, then acknowledges diagnostics. This change **routes only signed `payment.succeeded`** payloads containing `data.id = pay_...` to a strict per-store gate.
- Exactly one enabled Shopify store must be linked to the Whop profile. Multiple stores sharing one Whop account cannot route automatically without a cryptographically bound checkout-store reference; those events remain diagnostic-only.
- Both `WHOP_AUTO_ORDER_SYNC_ENABLED="true"` (global Worker variable) and `SHOPIFY_STORES[store].enable_webhook_order_sync=true` **and** `enable_order_import=true` (per shop) are required to attempt any Shopify write. Default/unconfigured is **off**, including existing live Worker.
- The existing `v25Import` engine performs an authoritative Whop payment GET and owner/status check, verifies detailed zero-tax/zero-shipping totals, confirms shop currency, reads a durable Shopify shop metafield CAS lock, and only then performs a Shopify `orderCreate` with PAID external Whop transaction. The new pipeline first calls `v25Import` as a preview, then as a create operation only when preview has zero blockers. Both phases revalidate provider/payment data.
- Errors, ambiguous writes, duplicate/cross-shop associations never get automatic retries or unsupervised failover. **The Shopify shop-metafield CAS lock must be validated in the actual target shop before enabling this mode.** Real-world provider schema and OrderCreate transaction semantics remain unverified. No inventory or fulfillment should auto-release.

## Not yet solved
- Existing direct-plan Whop embeds may lack an immutable store/checkout/order reference; multiple Shopify stores sharing one Whop account are intentionally unsupported by this gate.
- Arbitrary shipping, tax, discounts and mapped Shopify line items cannot be automatically reconciled by the existing V25 importer. It correctly rejects these cases; **do not flip the opt-in flags as a workaround**.
- Whop webhook may be delivered more than once. No in-memory dedup is used; only the durable Shopify CAS lock provides the write gate. Ambiguous outcomes require a manual order lookup before any retry.
- Proper end-to-end sandbox charge, signed webhook delivery, Shopify order PAID readback, order association and fulfillment controls still require provider-side tests.

The deployed main Worker is not changed by this draft PR. The implementation deliberately does not turn on payment or order creation for existing stores. Use sandbox evidence and a dedicated test store before authorizing the flags.
