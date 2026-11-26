# V67 Shopify OrderCreate input assembly preview (staging only)

Official Admin API 2026-10 OrderCreateLineItemInput.priceSet and OrderCreateShippingLineInput.priceSet use MoneyBagInput with shopMoney amount and currencyCode. Sources:
- https://shopify.dev/docs/api/admin-graphql/2026-10/input-objects/OrderCreateLineItemInput
- https://shopify.dev/docs/api/admin-graphql/2026-10/input-objects/OrderCreateShippingLineInput
- https://shopify.dev/docs/api/admin-graphql/2026-10/input-objects/MoneyBagInput

V67 assembles a private candidate with variant ID + quantity + cents-exact per-unit prices, a single USD shipping line, US shipping address, and NO payment transaction. It is only available if V66 independently calculated zero taxes and zero discounts and the quote matches exactly V59–V65 financial evidence, with no cent-level rounding.

Two interfaces are exported: v67BuildPrivateOrderCreateCandidate returns the private payload for a future isolated server-side integration; NEVER put that result into logs, admin responses or browsers. v67RedactedOrderCreatePreflight returns only non-PII status and amounts.

This code NEVER calls orderCreate, draftOrderCreate, Whop or any network endpoint; order_creation_allowed and automatic_retry_allowed are always false. Even valid input is not a sufficient guarantee of final Shopify tax, inventory, or safe retries after ambiguous orderCreate responses. Shopify Admin orderCreate's limitations around multiple discounts remain a significant blocker for non-zero-discount baskets. No D1, KV, extra database or production deployment.
