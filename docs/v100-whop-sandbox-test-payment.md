# V100 — Render real Whop Sandbox payment UI on verified Shopify cart

The existing signed Shopify App Proxy (/a/checkouts/proxy/checkout) has a real Whop official iframe/JS loader, but was previously using production Whop plan verification and could offer a real-money charge during development.

V100 introduces the **explicit Whop account sandbox flag** in the existing /dashboard credential editor:
- Whop account: `sandbox=true` (strict boolean), `account_id`, `product_id`, `api_key`, `embed_test_plan_id` must **all** belong to the separately registered `sandbox.whop.com` Whop account. Production Whop credentials are NOT valid in Sandbox.
- The Worker fetches the plan at `https://sandbox-api.whop.com/api/v1/variants/<plan>`, checks account, product, currency, one-time amount against the verified Shopify *final* total, then exposes `whop_test_environment='sandbox'`.
- The existing client mounts `js.whop.com/static/checkout/loader.js`, adding `data-whop-checkout-environment='sandbox'` to the embed host. No real card data is collected by the Worker.
- When `sandbox` is absent/false, or prices don't match, the test UI fails closed with a clear message rather than showing a production payment method. Other configured Whop API calls are unchanged except V25 read-only payment lookups now use the appropriate Whop host for the configured account.

**Do not flip sandbox=true on an existing production Whop profile without replacing its entire account ID, product ID, plan ID and API key with real Sandbox credentials.** That only results in a safe 401/mismatch, not an environment conversion.

**Important**: This displays an actual Sandbox iframe *only after* the customer completes address and selects shipping and the Shopify total is fully verified and matches a Sandbox Whop one-time Plan. It does **not** automatically create a Shopify order. The existing queue + importer is not validated for Shopify paid external transactions with mapped line items and nonzero shipping or taxes. A Sandbox payment and a Shopify test paid order cannot be treated as one successful integration until exact checkout identity, delivery address, item mapping, provider payment readback and deduplication are proven.

For the user screenshot showing a $170.97 cart, a $56.99 Whop Plan CANNOT be displayed/charged as though it is $170.97. Configure a sandbox plan with the same fully verified amount (including shipping and tax), or select a one-item cart that has exactly the matching final price.

This code is not intended to change live production Whop checkout credentials and has no live Shopify writes or payments in CI.
