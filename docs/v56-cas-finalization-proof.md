# V56 hardening: CAS lock finalization must read the real Shopify Order

V51 previously accepted caller-supplied orderEvidence booleans. A caller could supply true even if the Shopify Order did not match. V56 removes those booleans from the proof requirement and instead performs a fresh Admin GraphQL Order lookup before finalizing the Shopify-native compareDigest lock.

The Order must match: exact Order GID; PAID financial status; USD order currency and current total cents; whop_sync.payment_id; whop_sync.checkout_id. Missing financial evidence, mismatched amount, GraphQL error, or stale compareDigest fails closed. No customer PII is returned and no Shopify OrderCreate occurs.

This is still a staged helper; it is **not a live automatic order transaction**. A reserved lock whose order creation may already have happened remains unresolved until a real order identity can be independently verified. Shopify's CAS write and orderCreate cannot be made one atomic transaction by this code. No D1/KV/database, no live charge, no real order mutation or production deploy.
