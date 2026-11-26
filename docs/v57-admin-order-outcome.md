# V57 Optional admin-only exact Order GID outcome

The existing authenticated POST /admin/reconciliation-preview accepts two optional fields: inspect_shopify_order:true and shopify_order_id:"gid://shopify/Order/NNN". Only when requested, and only after independently verified Whop payment and a valid signed Shopify quote, V57 queries the specified Shopify Order GID.

It reads Order.displayFinancialStatus, currency, current total cents, and exact whop_sync.payment_id and whop_sync.checkout_id metafields. It fails closed when any evidence is missing, stale or inconsistent. The existing default reconciliation response remains unchanged. The new field is named shopify_order_outcome and does not disclose shipping/customer details, secrets or decrypted snapshots. A lookup that doesn't find an order does NOT imply it's safe to create another one. Orders older than accessible permissions can also return unavailable; no absence assumptions.

No write mutation, real Whop payment, new database, D1/KV, or live deployment. Staged PR only. This admin-only API is not a public endpoint and still requires existing bearer admin token.

Sample redacted diagnostic POST body:
{ "payment_id":"pay_example", "checkout_reference":"signed-reference", "historical_audit":true, "inspect_shopify_order":true, "shopify_order_id":"gid://shopify/Order/1234" }

Not yet approved for production: orderCreate atomicity and durable recovery remain unresolved.
