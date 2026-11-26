# V44: Shopify Shop Metafield storage permission diagnostic — STOP for manual browser test

This branch adds an authenticated admin-only endpoint:
POST /admin/shopify-storage-readiness
Authorization: Bearer [existing ADMIN_TOKEN]
Content-Type: application/json

Read-only body: {"store":"store_01"}. It retrieves the bound Shopify Admin access token, reads authenticated Shop ID/currency and current app access scopes. A successful read-only response does NOT prove the app can perform CAS MetafieldsSet.

Only if the user explicitly opts in by setting env WHOP_SHOPIFY_PERMISSION_PROBE=true, with the existing admin auth, may the user request the **no-PII** write/delete probe:
{"store":"store_01","write_test":true,"confirm":"SHOPIFY_METAFIELD_TEST_WRITE"}.

That creates a randomly named Shop.whop_checkout_probe.p_<random> metafield via compareDigest:null, reads the result back, then deletes it with metafieldsDelete. It does not store customer addresses, charge money, create a Shopify order, alter inventory, or touch the production checkout session. If cleanup fails, stop and inspect Shopify metafields before repeating. NEVER run this test without explicit user approval, because it briefly writes a harmless test metafield to the real store.

This is staged on PR #33 and earlier V37–V42 branches and NOT deployed. The existing production Worker stays untouched until an authorized deploy. All auto-order and live-Elements switches remain OFF. No D1, KV or other database.

Official API references:
https://shopify.dev/docs/api/admin-graphql/latest/mutations/metafieldsSet
https://shopify.dev/docs/api/admin-graphql/latest/mutations/metafieldsDelete
https://shopify.dev/docs/api/admin-graphql/latest/queries/currentAppInstallation
