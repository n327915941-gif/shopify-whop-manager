# V78 No-write Shopify payment/order preflight

Combines V51 Shopify payment reservation CAS read, V55 exact committed order reconciliation, and V77 protected Shopify external Whop PAID preview under a single read-only interface.

If the lock is reserved, prior order creation could already have succeeded. If committed, recheck exact paid order identity/status. If lock read is uncertain, fail closed. If lock is absent and the paid Whop evidence and strict no-tax/discount order payload pass, return STAGING_CANDIDATE but still manual_review_required:true, order_creation_allowed:false and automatic_retry_allowed:false.

This is not an exactly-once Shopify order transaction. CAS lock and Shopify orderCreate are separate mutations. A missing lock or bounded order search cannot prove no order exists; it cannot authorize retry.

No production Worker import, no Shopify mutation, no Whop payment or charge, no D1/KV/database, and no changes to existing management UI. V74 real store validation confirmed existing read_orders and write_orders scopes, but a real paid order creation test is not yet authorized.
