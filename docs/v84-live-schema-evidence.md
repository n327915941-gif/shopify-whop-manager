# V84 — Authenticated V80 Shopify Admin schema evidence checkpoint

The store administrator supplied a **sanitized** live response from the existing isolated `/schema-check` panel on 2026-11-27 (user-provided response; no access credentials were provided to the repository).

Verified observations from the response:

| Observation | Value |
| --- | --- |
| HTTP | 200 |
| version | v80-shopify-admin-paid-fields-readiness |
| ok | true |
| all_schema_fields_verified | true |
| OrderCreateOrderInput | available, all requested fields verified, none missing |
| OrderCreateOrderTransactionInput | available, all requested fields verified, none missing |
| OrderCreateLineItemInput | available, all requested fields verified, none missing |
| OrderCreateShippingLineInput | available, all requested fields verified, none missing |
| DraftOrderInput | available, all requested fields verified, none missing |
| scopes.read_orders / scopes.write_orders | true / true |
| scopes.write_draft_orders | false |
| shopify_order_created / whop_payment_attempted | false / false |
| order_creation_allowed / automatic_order_sync | false / false |

V80 specifically requests `financialStatus` and `test` on `OrderCreateOrderInput`, so the returned all-fields-verified / empty-missing-fields result is evidence those requested fields are present on the inspected Shopify API schema. This **does not** validate a payment, an order mutation, transactional idempotency, webhook signatures, or an automatic paid-order sync.

`sandbox/v84-schema-evidence-gate.js` checks this sanitized evidence's consistency, always denies real order creation, and leaves the subsequent write-authorization checkpoint for explicit review. The evidence gate is a pure offline function; it makes zero network requests and reads no secrets.

Run: `node --test tests/v84-live-schema-evidence.test.js`.

**No deployment, Shopify mutation, Whop payment, database, or production checkout change is part of V84.** The original staging Worker remains read-only. Never commit Shopify Admin tokens, API secrets, customer details, or unredacted order JSON.
