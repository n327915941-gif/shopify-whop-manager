# V33 — Shopify-only post-create reconciliation, no D1

This change makes the existing **manually authorized V25 external import** more conservative. It does not enable automatic imports, change checkout, or activate Whop payments.

- After `orderCreate` reports an order, the response is checked against the independently calculated, verified Whop total and currency.
- When the total differs, the order ID is returned, the Shopify shop metafield remains in its `pending` state, and the response requests manual reconciliation.
- After a matching order, the shop-level `whop_sync.p_<SHA256(payment ID)>` metafield is finalized with `metafieldsSet` using the existing `compareDigest`. The result must contain exactly the intended order ID and no GraphQL user errors before `lock_finalized: true`.
- If finalization fails or the API call throws, the response retains the confirmed order ID when available and sets `retry_automatically:false`.
- Does not release a pending lock after an uncertain `orderCreate`, since doing so could create a duplicate.
- **No D1, KV, new database or Cloudflare binding.**

## Boundaries and unresolved requirements
This strengthens error handling of the pre-existing **manual import only**; it is **not** a complete automatic Whop→Shopify synchronization solution.

Whop official embedded checkout docs describe Plan ID, prefill, and affiliate attribution, but have not established a checkout-specific Shopify cart reference that the payment webhook reliably echoes. Do not infer correlation by customer email, timestamp or plan alone. A server-authenticated cart-to-payment linkage and a tested recovery procedure are prerequisites for safe automatic order creation.

Source: https://shopify.dev/docs/api/admin-graphql/latest/mutations/metafieldsSet
