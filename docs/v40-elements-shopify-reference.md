# V40: Shopify signed quote → Whop Elements metadata (opt-in only)

This branch finally connects the V38 *real Shopify server-signed quote reference* to the **existing Shopify App Proxy checkout page** using the officially tested non-React Whop Elements checkout with `metadata:{shopify_checkout_reference:reference}`.

Explicit conditions before mounting this Elements checkout:
- Valid signed Shopify App Proxy and a complete non-estimated Shopify Storefront quote, with selected shipping and applicable discount;
- Whop account/product/Plan independently validated with the exact quote price;
- Cloudflare Secret `CHECKOUT_CORRELATION_SECRET` configured (min 32 characters);
- Existing store flag `whop_embed_test_enabled:true` (already used to restrict Whop checkout tests);
- New independent environment variable `WHOP_ELEMENTS_METADATA_TEST=true`.

**Default remains off**. Existing legacy loader behavior remains for stores without the new Elements opt-in. If the new switch is enabled but the signature is missing, wrong or unavailable, fail closed and DO NOT fall back to a checkout that cannot carry the signed reference. Whenever a customer changes their address/discount the earlier payment UI is invalidated, and requires a fresh real Shopify quote.

**Important**: This opt-in is for **live Whop production Elements** and can charge real funds. Do not enable or deploy it until the user explicitly agrees to a live controlled test. Previously demonstrated Sandbox Elements checkout still lives separately in `wild-cake-990a` and remains the safest payment test environment.

The receipt flow's admin-only V39 `POST /admin/reconciliation-preview` can later independently check that the metadata value returns unmodified in the real Whop payment. But even verified payment does not create Shopify orders: no durable checkout shipping snapshot, no atomic order commit/recovery, and no production webhook-driven create path exists yet.

No D1/KV/new database, no UI modes removed, no new payments initiated in tests. Staged in GitHub only, not merged or deployed. Next step should implement Shopify-native durable checkout snapshot storage and idempotent recovery in a disabled-by-default path.
