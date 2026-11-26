# V69 Shopify OrderCreate identities in the same payload (dry run only)

Shopify 2026-10 OrderCreateOrderInput supports both sourceIdentifier and metafields. MetafieldInput accepts namespace, key, type and value.

V69 takes the previously strict zero-tax/zero-discount V67 private candidate and attaches whop_sync.payment_id and whop_sync.checkout_id to the very same proposed OrderCreateOrderInput. This means that if Shopify supports and successfully commits a future one-request orderCreate, the identifiers can be included atomically in that order rather than updated in a separate risky request. The sourceIdentifier is whop:<payment_id> for manual correlation, not an idempotency key.

The input is built only if:
- independently verified paid Whop receipt and exact signed metadata reference,
- verified Shopify HMAC quote bound to checkout ID/store/amount and encrypted snapshot,
- strict V66/V67 zero-tax/zero-discount input checks.

The module performs NO network calls or Shopify mutation, never marks paid, never permits automatic retries. A unique sourceIdentifier or existing metafield does NOT establish idempotent orderCreate. A Shopify CAS lock remains necessary, and unknown response after orderCreate remains a manual reconciliation case.

The returned private order input contains customer PII and must not be logged or sent to the browser. Use v69RedactedOrderIdentityPreview for JSON diagnostics.

References:
- https://shopify.dev/docs/api/admin-graphql/2026-10/input-objects/OrderCreateOrderInput
- https://shopify.dev/docs/api/admin-graphql/2026-10/input-objects/MetafieldInput
No D1, KV, new database, real charges or orders, production merge or deployment.
