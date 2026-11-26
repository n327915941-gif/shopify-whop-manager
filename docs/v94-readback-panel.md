# V94 — One-click read-only Shopify order readback schema panel

The isolated Worker now serves `GET /order-readback-schema-panel` as a single-page Chinese diagnostic interface. It calls the already authenticated `POST /order-readback-schema-check` introduced in V89 and hardened in V92/V93. The HTML has no external assets or network dependencies beyond its own origin.

The operator enters the **existing isolated Worker admin token** into the password field. The panel immediately clears the field and submits the token only in the same-origin Authorization header; neither tokens nor customer records are written to local/session storage or URLs. Results show a redacted JSON response with schema names, verified flags, missing fields or arguments, and no Shopify order data.

This stage is a **GitHub branch only**. Existing Cloudflare V80 deployment does not yet have the panel. Deploy `sandbox/shopify-admin-schema-check-worker.js` **only as the isolated Shopify read-only Worker**, not as the production checkout Worker. Leave `SHOPIFY_TEST_ALLOW_WRITE=false`, with existing isolated Shopify credentials and `SHOPIFY_TEST_DOMAIN=jxm0cd-e8.myshopify.com`. Confirm `GET /health` reports `shopify_order_creation:false`, then open `/order-readback-schema-panel` on that isolated Worker origin. Do not submit credentials to chat or source control. The panel is not an order creation or Whop payment test.

Prior to deployment, note that the isolated Worker contains other legacy synthetic metafield write-probe routes gated separately by `SHOPIFY_TEST_ALLOW_WRITE`. Keeping that flag false is important even though this new panel is read-only.

Run `node --test tests/v74-admin-schema-check.test.js tests/v89-readback-schema.test.js tests/v94-readback-panel.test.js`.
