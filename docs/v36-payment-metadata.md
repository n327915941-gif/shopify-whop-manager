# V36 read-only Whop payment metadata verification — no database

V36 checks the independently fetched **payment record**. The incoming signed webhook is used only to identify the payment ID. It cannot substitute its own metadata.

## Opt-in conditions
- `WHOP_VERIFY_WEBHOOK_PAYMENTS=true` enables existing Whop GET payment lookup.
- `WHOP_CORRELATION_DIAGNOSTIC=true` additionally runs V36 only when `CHECKOUT_CORRELATION_SECRET` is present.
- Both switches default OFF. Legacy checkout is unchanged, and there is no Shopify order write.

## Strict payment-level checks
- Same event/payment ID, merchant account, `paid/succeeded` status.
- `payment.metadata.shopify_checkout_reference` must exist in the Whop API payment response, not merely a plan or webhook.
- Verify signature, expiry, Whop profile, exact USD charge amount in cents.
- No checkout snapshot/verified delivery address or persistent order state is created here, so `order_creation_allowed=false` ALWAYS.

### Manual test breakpoint
A single **Whop sandbox** Elements checkout is needed to see whether this actual merchant/payment API exposes `payment.metadata.shopify_checkout_reference`. If Whop stores Elements metadata elsewhere, the integration must adapt to the authoritative documented field and test response. Do not guess from generic metadata or plan metadata.

**Never initiate a live-charge test before a customer-facing Shopify order sync and recovery path are validated.** No new D1, KV, database or storage binding is introduced.

A 10-minute reference expiry is intentional for short-lived quotes. Late webhook retries can no longer pass V36 and will require a separate trusted persisted Shopify quote lookup/reconciliation design. This is NOT yet production-ready order synchronization.
