# V30 Shopify-only payment audit — no D1, KV, or new database

Administrator endpoint: `GET /admin/payment-link-audit?id=store_01&payment_id=pay_...`.

Uses only existing Shopify Admin API credentials to read the existing shop-level lock `whop_sync.p_<SHA256(payment ID)>`, plus up to 50 recent Shopify orders tagged `whop_external` and their `whop_sync.payment_id` metafields.

Both admin views show a simple summary; professional mode also shows JSON. This is read-only.

**Safety boundary:** An absent lock or matching order is *not* global proof that the payment has never been used. Older, untagged, inaccessible or separately created orders may not be in the sampled list. All results indicate `safe_to_auto_create: false` and `requires_manual_review: true`.

The feature does not query Whop payment status, reconcile real charged totals, verify delivery, or create any orders. The existing manual V25 importer, checkout and webhook behavior are unchanged. No database, KV, R2, Durable Objects or other new storage bindings.

To verify: run GitHub Actions V30 tests; after approved deployment, sign in to `/dashboard`, choose a store, enter a known Whop `pay_...` ID, and inspect. Use `/manager` for detailed JSON. Do not use absence of matches as permission for automatic import.
