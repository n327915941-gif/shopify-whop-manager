# V70: Shopify orderCreate response assessment (no mutation)

The Shopify Admin orderCreate mutation can return a created Order ID and userErrors; a network timeout after the request is sent does not imply the order was not created. Never replay it blindly.

V70 is a read-only result classifier:
- Transport errors and missing/malformed responses are UNKNOWN, manual reconciliation, no retry.
- Explicit userErrors with no Order ID are REJECTED, but still not automatically retried.
- Order ID with userErrors is CONFLICT, no retry.
- Order ID without errors must be independently read via Shopify Admin GraphQL and show exact PAID status, whop_sync.payment_id, whop_sync.checkout_id and USD cents, or remains ORDER_UNVERIFIED.
- Only full readback produces EXACT_ORDER_VERIFIED. Even then, automatic_retry_allowed and order_creation_allowed remain false.

Important: V67/V69 staging input does not create a Shopify payment transaction, so a newly-created Shopify Order may be financially PENDING. The classifier correctly leaves this outcome unresolved, rather than falsely marking the Whop payment as a settled Shopify order.

This is a staged module, not a live webhook or Shopify orderCreate function. It does not implement idempotent OrderCreate, which Shopify CAS cannot make atomic with OrderCreate. No real Shopify order or charge. No D1, KV or additional database.
