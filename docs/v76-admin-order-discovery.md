# V76 admin-only read-only Shopify order discovery

V74 live Shopify Admin schema/scope verification confirmed OrderCreate input fields and read_orders/write_orders, but write_draft_orders is not granted; no real orders were created. To improve future recovery without new scopes or writes, V76 extends the existing bearer-token-protected POST /admin/reconciliation-preview.

Optional JSON field discover_shopify_order:true triggers V76 after the existing Whop and Shopify signed reference audit. It verifies the independently paid Whop evidence, signed Shopify HMAC checkout ID/store/amount, then uses the authenticated Shopify Admin GraphQL API to scan up to three pages of 100 orders with tag whop_external. A matched payment/checkout marker is independently checked for exact Order GID, PAID status and USD cents.

The response is under shopify_order_discovery. It never exposes buyer address, email, API credentials or raw decrypted snapshot; does not create orders or payments. Search failure, no result and duplicate markers never authorize retry; even a verified match retains manual_review_required:true because a capped search cannot rule out duplicates beyond the sampled window.

This is only staged GitHub code. Do not merge or deploy production until end-to-end authorized tests are complete. No D1/KV/database or UI changes.
