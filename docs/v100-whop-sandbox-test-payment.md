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

## Sandbox TEST order button in /dashboard

The login-protected dashboard now offers **Whop Sandbox → Shopify test order**. It lists ONLY Shopify stores whose linked Whop account is explicitly `sandbox:true`. After a *genuine* sandbox payment completes, paste the Whop Sandbox `pay_...` receipt ID, select the Shopify test store, and click **检查测试支付** to run the existing V25 read-only payment and Shopify dedup preflight. Only if the authenticated response confirms sandbox ownership, zero blockers and `order_import_ready:true` will **创建 Shopify 测试订单** unlock. The button requires one further confirmation, then invokes the existing V25 CAS-locked `orderCreate` with Shopify `test:true` on the order and SALE transaction. It displays the Shopify order ID, final dedup lock status and an explicit manual reconciliation warning if ambiguous.

V25 currently only handles **zero shipping, zero tax, zero discount, unmapped custom line items**. It rejects other cases. The button will remain disabled for the screenshot's arbitrary multiple-item/discount/shipping cart unless that receipt meets all existing safeguards; do not bypass these checks. A complete paid order including arbitrary shipping/tax/discount and verified item mapping still requires a separate enhanced importer, authenticated checkout snapshot, and an actual Shopify API readback. With unconfigured Cloudflare management API credentials, the dashboard cannot update `WHOP_ACCOUNTS` until the owner uses Cloudflare Worker Secrets. Do not send credentials to chat.

Make sure Whop test keys and plan come from `sandbox.whop.com` and Whop sandbox API. A live Whop plan does not become sandbox by toggling a flag. Never use a live card for sandbox tests.
