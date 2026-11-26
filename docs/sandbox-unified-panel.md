# Sandbox Unified Read-only Test Panel

Only deploy this standalone file into Cloudflare Worker `wild-cake-990a`. Never replace the production `whop-to-shopify` Worker.

## Why previous catalog returned HTTP 400

The current Whop API docs use:
- `GET /products?account_id=biz_...`
- `GET /variants?account_id=biz_...` where a variant has a `plan_...` ID.

The old `/plans?company_id=...` is not the current catalog endpoint, and sending `company_id` to products did not match the new API documentation.

## Deploy once, test from the browser

1. Copy the complete `sandbox/sandbox-worker.js` from this branch into `wild-cake-990a` and deploy. No new environment variables are needed.
2. Open `https://wild-cake-990a.n327915941.workers.dev/panel`.
3. Select **查看配置** to verify the three existing settings.
4. Enter the separately stored `SANDBOX_CHECK_TOKEN` in the password field and click **测试 API 连接**, then **检查商品及 Plan**.
5. Copy just the sanitized JSON results. No PowerShell necessary.

No tokens are stored in the browser or disclosed in the response. The panel uses same-origin authenticated GET requests, does not load external JS/CSS, and sends the check token in a request header, never URL parameters. Do not copy secrets to chat.

If the products/variants return 403, review granular read permissions. If they return 400 after this correction, inspect Whop's current version and documented request parameters before changing permissions. The Worker never creates products, payments or orders and does not require D1/KV/R2/database.

API documentation:
- https://docs.whop.com/api-reference/products/list-products
- https://docs.whop.com/api-reference/variants/list-variants
