# V81 — Paid-order schema fail-closed regression tests

V81 extends the existing V80 isolated Shopify Admin schema checks without changing the Worker or production deployment.

New mock-based regression cases:
- A missing `financialStatus` field is reported separately even when `test` is present.
- A completely unavailable `OrderCreateOrderInput` fails readiness and includes required missing fields.
- Shopify GraphQL errors fail closed, require manual review, and do not leak a temporary token.

Run: `node --test tests/v74-admin-schema-check.test.js`.

All tests are local mocks: they do not access Whop or real Shopify stores. `order_creation_allowed` remains false; automatic order synchronization stays off. This is not confirmation of the live Shopify paid-order fields. A real authenticated `/schema-check` response from the isolated Worker is still needed for that checkpoint.

Keep `SHOPIFY_TEST_ALLOW_WRITE=false`. Do not deploy to production or enable a write probe.
