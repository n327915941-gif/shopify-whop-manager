# V96 — Cloudflare isolated deployment with manual, protected release

The isolated Worker implementation is in `sandbox/v95-readonly-entrypoint.js`, configured by `sandbox/wrangler.v95.jsonc`; GitHub workflow `v96-isolated-deploy.yml` is an explicit **workflow_dispatch** path. It is intentionally not deployed by ordinary PR or push. `v96-deploy-config-test.yml` automatically runs tests and Wrangler dry-run on pull requests with **no credentials**.

Required Cloudflare configuration (within the isolated Worker only):

- `SHOPIFY_TEST_DOMAIN=jxm0cd-e8.myshopify.com`
- `SHOPIFY_TEST_ALLOW_WRITE=false`
- `SHOPIFY_TEST_CLIENT_ID` and `SHOPIFY_TEST_CLIENT_SECRET` as Cloudflare Worker secrets
- `SHOPIFY_TEST_ADMIN_TOKEN` as a Cloudflare Worker secret

The deploy workflow needs GitHub Actions secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, with Cloudflare token permission limited to Workers Scripts edit for this account. Set GitHub environment `shopify-isolated-readonly` to require approval if available. Use the specific workflow and acknowledgement `DEPLOY_ISOLATED_READONLY`; do not create a production route. The workflow deploys a **different named** workers.dev Worker, not the checkout Worker.

IMPORTANT: Cloudflare Worker secrets are stored in the Cloudflare account and are **not** the GitHub deployment credentials; configure both separately. Do not paste credentials or API keys into chat, documentation or commits. Do not run workflow_dispatch before reviewing the configuration and environment restrictions. A safe dry-run is not evidence the deployment is live.

Once deployed, open `GET /health` and verify `read_only:true`, `write_probe_enabled:false`, `order_creation_allowed:false`, and that only the five expected endpoints appear. Use `/order-readback-schema-panel` for a read-only Shopify Admin 2026-10 schema inspection. No Whop payments, Shopify OrderCreate or automatic retry is included.

The native Shopify Payments paid test is not a valid substitute for an independently authenticated Whop Sandbox success payment. External Whop paid sync requires a distinct scoped integration test, paid provider evidence, unambiguous order identity/duplicate prevention and isolated Shopify write verification.

GitHub does not provide a supported Cloudflare deployment connection in the currently available assistant tools, and dispatching the release requires configured credentials and an explicit workflow operation. This PR does **not** deploy by itself.
