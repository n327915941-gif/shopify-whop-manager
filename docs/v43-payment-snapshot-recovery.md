# V43: Recover Shopify-native encrypted checkout snapshot after Whop payment

V43 upgrades the existing **admin-only** `POST /admin/reconciliation-preview` to recover the encrypted Shopify quote snapshot after an independently verified Whop payment:

1. Verify the server-issued V38 Shopify quote signature, Whop account/plan/product/amount, payment paid/succeeded, and returned payment metadata reference.
2. Read the existing Shopify idempotency lock (V39).
3. Authenticate to the bound Shopify shop, read the encrypted per-checkout shop-level metafield by HMAC checkout ID, decrypt it privately.
4. Recreate the V38 signed reference from the recovered address, cart, shipping, discount and total to reject any mismatch.
5. Report only booleans and reason codes to the admin. No decrypted customer information is sent in response.

The latest response can show `checkout_snapshot_verified:true`, but **still** must return `order_creation_allowed:false` because safe Shopify order creation and failure recovery have not been built. The old audit always reported the snapshot missing; this branch can now independently check it when the V42 write actually exists.

No D1, KV, new database, browser card capture, payments or order writes. Feature modules remain **unmerged and not deployed**. Shopify Admin credentials/scopes are not yet verified against an actual customer store.
