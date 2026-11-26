# V39: ADMIN-ONLY payment-to-quote and Shopify lock audit

Only when the Shopify App Proxy has created a real final quote, Whop Plan has been independently matched, and Cloudflare `CHECKOUT_CORRELATION_SECRET` is configured, V38 may return a signed `checkout_reference` in the `POST /proxy/checkout` response.

V39 adds a protected `POST /admin/reconciliation-preview` endpoint. Its caller must provide an existing `ADMIN_TOKEN` Bearer header and JSON with `payment_id` and `checkout_reference`. The endpoint verifies the quote signature, store/profile/product binding, fetches Whop's actual payment by ID from `api.whop.com`, checks paid/succeeded, buyer charge-independent merchant USD total, exact Plan/product/account and Whop `metadata.shopify_checkout_reference` equality. It reads Shopify's shop-owned `whop_sync.p_<SHA256(paymentId)>` metafield and a limited recent tagged-orders sample, without altering anything.

**Critical**: Current V38 signs the quote but the production checkout has not yet been wired to send `checkout_reference` to the Whop Elements metadata. Therefore payment correlation should fail closed until that browser path is integrated. There is no reason to perform new real charges yet.

Even with all the read-only checks passing, the response **always** includes:
- `durable_checkout_snapshot_missing`
- `safe_order_recovery_not_implemented`
- `order_creation_allowed:false`
- `automatic_order_sync:false`

Shopify's recent-orders sample is NOT an exhaustive duplicate scan, and reading an absent lock is NOT equivalent to atomically acquiring it.

No new database, no D1/KV, no Shopify order mutation, no live payment creation, and no changes to the simple or professional admin modes. Staged PR; not deployed.
