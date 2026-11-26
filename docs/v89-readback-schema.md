# V89 — Shopify Order and OrderTransaction readback schema readiness

The isolated Worker gains a protected `POST /order-readback-schema-check` endpoint. It requires the same `SHOPIFY_TEST_ADMIN_TOKEN` bearer authorization as `/schema-check`. It only obtains a server-to-server Shopify Admin access token and executes `__type` GraphQL introspection for `Order` and `OrderTransaction` plus current app scope handles.

It checks fields needed for future independent PAID order readback: `Order.id`, `displayFinancialStatus`, `currencyCode`, `currentTotalPriceSet`, `test`, `transactions`, and transaction `id`, `gateway`, `kind`, `status`, `test`, `amountSet`. If an exact field is absent, the response reports that fact instead of inventing support. `read_orders` is required for readiness. Response never contains access tokens, order IDs, customer PII, financial records, or provider payloads.

**No Shopify order is queried or created**, no Whop access, and no mutation is permitted. Both `order_creation_allowed` and `automatic_order_sync` are always false. This is a code-only change on the isolated branch, not a deployment; the user's existing deployed V80 Worker will not have this endpoint until the isolated Worker is separately deployed.

Run `node --test tests/v74-admin-schema-check.test.js tests/v89-readback-schema.test.js`. For the later live read-only checkpoint, deploy only the isolated Worker with `SHOPIFY_TEST_ALLOW_WRITE=false` to a nonproduction route and call authenticated `POST /order-readback-schema-check`. Do not send admin tokens in chat.
