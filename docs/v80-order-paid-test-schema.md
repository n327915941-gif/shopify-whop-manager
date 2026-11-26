# V80 — extra Shopify read-only OrderCreate paid/test field confirmation

The user independently verified V74 real Shopify 2026-10 schema: all five major input objects present, read_orders and write_orders true, write_draft_orders false. V74 did not explicitly request two fields used by the V77 private external paid SALE candidate: OrderCreateOrderInput.financialStatus and OrderCreateOrderInput.test.

V80 extends the same isolated Shopify Admin GraphQL introspection request to inspect these additional fields. It needs no permissions beyond the existing app and works with SHOPIFY_TEST_ALLOW_WRITE=false. All order/payment mutation paths remain disabled. The health build changes to v80-readonly-paid-order-field-check; original /panel and /snapshot-panel remain present, as does the same /schema-panel UI.

Optional future manual checkpoint: deploy only the isolated sandbox/shopify-admin-schema-check-worker.js Worker, NOT the production payment Worker. Keep test writes disabled and check /schema-panel. If schema is missing financialStatus or test, treat it as a Shopify OrderCreate compatibility blocker. Do not enable orderCreate merely because both fields exist.

No D1, KV, new database, real Shopify order, Whop payment or production deployment.
