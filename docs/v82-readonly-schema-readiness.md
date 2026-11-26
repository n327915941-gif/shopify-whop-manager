# V82 — Read-only schema readiness summary

This change extends the isolated V80 Shopify Admin GraphQL inspector only.

Additional `/schema-check` response fields:
- `paid_order_fields_verified`: `financialStatus` and `test` are both present on `OrderCreateOrderInput`.
- `order_scopes_verified`: both `read_orders` and `write_orders` scopes are visible.
- `schema_readiness`: `FIELDS_PRESENT` only when all required input fields and order scopes are available, otherwise `BLOCKED`.
- `manual_review_required`: true when required schema fields or scopes are missing.

**Caution**: `FIELDS_PRESENT` means only schema/scopes are observable, not that order creation is authorized or safe. `order_creation_allowed=false` and `automatic_order_sync=false` remain hard-coded. No payments, Whop access, database, mutation, or write probes are added.

Test locally using `node --test tests/v74-admin-schema-check.test.js`. Actual live Shopify API confirmation is a separate authenticated check in the isolated Worker, and should be performed with `SHOPIFY_TEST_ALLOW_WRITE=false`.
