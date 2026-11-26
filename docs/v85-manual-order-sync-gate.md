# V85 — Manual-only order synchronization gate

V85 combines the administrator-provided sanitized live V80 Shopify schema evidence with the existing V78/V79 read-only order preflight result. This is an **offline classification tool**, not an order creation handler.

A fully verified schema plus `STAGING_CANDIDATE` yields `MANUAL_REVIEW_ONLY`. All other states yield `BLOCKED`. In every case `order_creation_allowed:false`, `automatic_order_sync:false`, and `automatic_retry_allowed:false` remain immutable.

A bounded Shopify order search cannot prove that an older order was never created. Live Whop payment status, refund/dispute state, signed quote, Shopify order matching, and ambiguous prior order-create outcomes must be independently reconciled before any separately approved isolated write test. In particular, this module does not authorize a write even when all current predicates are true.

No network calls, secrets, customer data, Whop charges, Shopify mutations, database, production deployments or UI changes. Tests use synthetic values only.

Run: `node --test tests/v84-live-schema-evidence.test.js tests/v85-order-sync-manual-gate.test.js`.
