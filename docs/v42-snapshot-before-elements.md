# V42: Gated Shopify-native encrypted snapshot before Elements

For a Shopify App Proxy checkout on an opted-in store, the existing V38 quote proof is verified against the **exact same** cart lines, address, shipping handles, discount code, quote and Whop Plan that generated it. V42 then obtains the proper Shopify Admin access token, retrieves the authenticated Shop owner ID, encrypts the complete checkout snapshot with AES-GCM and attempts Shopify shop-level metafield CAS create (compareDigest:null).

The new Cloudflare variable WHOP_SNAPSHOT_WRITE_TEST=true is only honored when WHOP_ELEMENTS_METADATA_TEST=true and the existing store flag whop_embed_test_enabled=true. **All defaults remain disabled.** When a live Elements metadata trial is explicitly requested but Shopify snapshot save fails, the quote response hides the signed checkout reference and sets whop_elements_metadata_test_enabled=false. The client refuses to mount either Elements or fallback legacy checkout in that case.

This protects against a payment being launched without recoverable Shopify checkout details. However, it does not yet mean the system is safe to enable: automatic Shopify order creation, webhook idempotency and cleanup still need implementation and production permission tests. Old encrypted snapshots are not automatically deleted by this stage. No D1, KV or new database.

This branch is NOT deployed. Enabling WHOP_ELEMENTS_METADATA_TEST on production will initiate a **real Whop Elements checkout and can charge real money**. Do NOT deploy/enable yet. Wait for explicit approval and a controlled manual Shopify permissions/metadata test.
