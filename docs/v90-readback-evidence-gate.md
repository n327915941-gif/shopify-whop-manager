# V90 — fail-closed readback schema evidence gate

Consumes the sanitized V89 `/order-readback-schema-check` response. Requires all required `Order` and `OrderTransaction` fields, current `read_orders` scope, and explicit read-only safety flags.

Acceptance means **only** readback GraphQL schema visibility. It does not prove an order can be created, a paid order was read, or a Whop transaction was processed. In all cases order creation, automatic synchronization and retry remain disabled.

V90 is a pure function with no network, credentials or Shopify access. Mock tests and PR CI protect the contract. V89 has not yet been deployed to the isolated Worker; live readback schema evidence remains a separate manual checkpoint. The current V80 deployment cannot serve V89's route.
