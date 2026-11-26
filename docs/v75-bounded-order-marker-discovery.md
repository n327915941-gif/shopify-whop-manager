# V75 bounded Shopify order marker discovery — no OrderCreate writes

After an ambiguous Shopify OrderCreate transport result, a deterministic sourceIdentifier or a CAS Shopify shop metafield cannot prove the order did not complete. V75 adds a read-only bounded Shopify Admin order search for the fixed tag whop_external with cursor pagination and exact order metafield matches on whop_sync.payment_id and whop_sync.checkout_id, followed by a fresh exact Order GID read through V55 to verify PAID and exact USD cents.

The search caps at 100 nodes/page, maxPages default 5, and deliberately ALWAYS sets search_exhaustive:false because Shopify search permissions/history/filters and pagination cannot establish complete absence or no duplicate beyond the sampled window. NOT_FOUND_IN_SAMPLE is not permission to retry. If two orders share a payment ID or an order's checkout ID is inconsistent, the outcome is conflict/manual review. Even a single verified order keeps manual_review_required:true as it does not conclusively rule out duplicates outside the sampled window.

The helper NEVER constructs an order mutation, nor calls it; the caller provides an already authenticated Shopify Admin read-only GraphQL client. No real order, payment, D1/KV/database, production deploy or UI change.
