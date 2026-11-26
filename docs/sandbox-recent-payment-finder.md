# Sandbox recent-payment finder — no manual Payment ID needed

This extension of the independent `wild-cake-990a` Worker adds `GET /recent-payments` and a new button on the existing `/panel` page.

It uses the already configured and tested sandbox-only API key and `SANDBOX_CHECK_TOKEN`. It lists up to 10 recent payments for `biz_ukZR6ReoaEcKAE`, then **re-fetches by ID** to independently validate each receipt. It returns only matching paid/succeeded USD $1.00 one-time plan `plan_qPTerllrdvJsJ` receipts. It reports sanitized metadata key names, never values.

A missing match is **inconclusive**: the payment may be outside this 10-item sample, delayed, or formatted differently. The route does not confirm an actual Shopify cart link, does not create orders or handle webhook delivery.

## User test after CI passes

1. Open Cloudflare Worker `wild-cake-990a`, edit code and replace with the complete `sandbox/sandbox-worker.js` from this branch. Deploy. Never edit `whop-to-shopify`.
2. Open `https://wild-cake-990a.n327915941.workers.dev/panel`.
3. Enter the private **SANDBOX_CHECK_TOKEN** and click **查找最近 Sandbox 测试付款**.
4. Return only the sanitized JSON result; never send the check token, Whop API key or customer/card details.

If Whop API responds with a different payment data structure, adapt the server code based on trustworthy API documentation or safe shape information, not assumptions. The existing `/receipt-check` remains available when the exact `pay_...` ID is known.

**No D1, KV, database, Shopify writes, real payments, additional secrets or production deploy.**

Next, the actual Whop Sandbox Elements demo's current `metadata:{sandbox_test:'shopify_whop_embed_preview'}` should be inspected by **metadata key presence only**. It is not yet an authenticated Shopify signed checkout session, and automatic order creation remains disabled.
