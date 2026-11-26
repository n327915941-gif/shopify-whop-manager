# V71 Whop external SALE transaction accounting dry-run

Shopify Admin API 2026-10 OrderCreateOrderTransactionInput supports amountSet (MoneyBagInput), kind (SALE), status (SUCCESS), gateway (String), and test (Boolean). Official: https://shopify.dev/docs/api/admin-graphql/2026-10/input-objects/OrderCreateOrderTransactionInput

V71 builds an offline private preview extending the V69 same-order Whop payment/checkout identity markers. The transaction is represented as an existing external SALE with Whop gateway, not a new payment charge. It requires independently verified Whop paid status, metadata reference, exact USD cents, signed Shopify HMAC checkout, encrypted snapshot, and V67 zero-tax/zero-discount exact order quote.

The test/live environment is NOT inferred from a checkbox: the server-supplied payment audit must include provider_environment (sandbox/live) AND provider_environment_verified:true. The current V39 payment audit does not yet independently supply those fields, so this module remains fail-closed and unintegrated; no real or test Shopify OrderCreate was performed.

Shopify may reject arbitrary gateway names or transaction representations. A future isolated test and authentic provider audit are required before allowing any real creation. Unknown network outcomes still cannot be retried due to non-atomic Shopify CAS/orderCreate.

No live Worker import, order mutation, payment capture, D1/KV/database or UI changes. Use v71RedactedWhopTransactionPreview for any JSON diagnostics; private OrderCreate input includes customer PII.
