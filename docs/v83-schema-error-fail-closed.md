# V83 — Explicit fail-closed response for Shopify schema errors

When the isolated Shopify Admin schema inspector fails due to an invalid domain, OAuth failure, or Shopify GraphQL failure, the JSON now always includes:

- `ok: false`
- `schema_readiness: "BLOCKED"`
- `all_schema_fields_verified: false`
- `paid_order_fields_verified: false`
- `order_scopes_verified: false`
- `manual_review_required: true`
- `order_creation_allowed: false`
- `automatic_order_sync: false`

This makes error responses unambiguous for administrative UI clients. The changes do not perform or authorize Shopify writes. The isolated Worker and mock-based test suite remain the only modified code paths; production payment/checkout code is untouched.

Local check: `node --test tests/v74-admin-schema-check.test.js`. The live authenticated Shopify schema inspection is not substituted by these mocks. Keep `SHOPIFY_TEST_ALLOW_WRITE=false`.
