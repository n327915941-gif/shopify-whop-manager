# Whop Elements Sandbox-only checkout render test

This preview uses the exact sandbox product and one-time plan confirmed via the user's **successful** `/catalog` response:
- Business `biz_ukZR6ReoaEcKAE`
- Product `prod_MLz3uYzYkWZ3w`
- Plan `plan_qPTerllrdvJsJ`
- Price: USD 1.00, one time.

## Deploy and use
Update only the isolated Cloudflare Worker `wild-cake-990a` by copying the complete `sandbox/sandbox-worker.js` source file from this branch. Existing Secrets and variables remain the same. The main production Worker stays unchanged.

Open `https://wild-cake-990a.n327915941.workers.dev/embed` and enter the preexisting `SANDBOX_CHECK_TOKEN`. Then click **验证 Plan 并加载 Whop Sandbox 组件**.

Before loading the external SDK, the test Worker uses the existing read-only Sandbox API credentials to recheck the product visibility, account, linked Plan, one-time billing, $1.00 price, USD currency and zero renewal. If it fails, it does NOT mount the payment component.

Uses the officially described non-React SDK `https://cdn.whop.com/elements/amber/elements.js` and **explicitly** calls `window.WhopElements({environment:'sandbox'})`; this explicit flag is essential to avoid accidentally targeting Whop production. No credentials are stored in browser storage or logs.

The page only calls the SDK after a deliberate test button click. It does not verify a completed payment or create Shopify orders, and the return route never claims success. This branch does not modify Cloudflare production, start real charging, enable automatic Shopify order creation or introduce D1/KV/new database.

## Manual browser checkpoint
1. Open the deployed /embed page.
2. Confirm Sandbox badge, $1.00 and one-time plan.
3. Enter the private check token and click load.
4. Inspect whether the Elements card checkout fully displays (screenshots, errors).
5. **Do not enter real card information.** Wait for explicit sandbox simulated payment instructions before proceeding to a transaction test.

Official docs:
- https://whop.com/blog/add-promo-codes/
- https://whop.com/blog/how-to-use-the-whop-api/
