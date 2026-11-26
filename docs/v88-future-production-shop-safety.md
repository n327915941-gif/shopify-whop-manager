# V88 — Shopify store that may become production

The owner identified `jxm0cd-e8.myshopify.com` as the current test Shopify store, with an intention to use it for normal business later. A test phase **does not** make writes disposable, and this is not evidence that the shop is a dedicated disposable development shop.

V88 adds a pure offline guard for this exact domain. Only isolated `SCHEMA_READ` or `ORDER_READ` operations can pass its read-only classification. All mutation operations remain denied regardless of test-shop assertion. This module is NOT an authentication mechanism or a substitute for secure server-side credential isolation.

For future Shopify orderCreate or Whop sandbox PAID integration tests, prefer a separate dedicated development store. If using this shop instead, first establish the exact test impact and arrange a separately authorized one-shot test: verify environment, customer data and inventory safety, write semantics, durable duplicate prevention, independent readback, and cleanup. Never auto-retry an ambiguous OrderCreate.

No API tokens, no real API calls, no writes, no production deployment, no actual orders were created by this change.
