# V92 — Correct Shopify Order readback schema dependencies

V91's exact read-only Shopify order readback requires `Order.transactionsCount` to reject incomplete/truncated transaction arrays, and `Order.metafield` for the Whop payment/checkout identity markers. The V89 isolated live introspection originally checked `transactions` but omitted these two fields, so readiness could have been reported without verifying everything the V91 query selects.

V92 adds both fields to the authenticated `POST /order-readback-schema-check` introspection and adds negative tests for each missing field. A missing or malformed required field always blocks readiness; read scope remains required.

Shopify's documentation describes `transactionsCount { count }` and `transactions(first: 10)`. This documentation is not a replacement for actual authenticated introspection on the target shop. There is still no Cloudflare deployment, Shopify order query, mutation, payment, or automatic retry in this stage.
