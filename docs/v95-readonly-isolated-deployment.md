# V95 — Deployment-safe isolated Shopify read-only entrypoint

**Deploy `sandbox/v95-readonly-entrypoint.js`, not the legacy `sandbox/shopify-admin-schema-check-worker.js` directly.** The wrapper imports the existing diagnostics engine but explicitly limits incoming routes to:

- `GET /health`
- `GET /schema-panel`
- `GET /order-readback-schema-panel`
- `POST /schema-check`
- `POST /order-readback-schema-check`

Legacy synthetic metafield writes, snapshot probes, checkout routes, and production webhooks are unreachable even if `SHOPIFY_TEST_ALLOW_WRITE=true` was mistakenly configured. The wrapper forces that flag false. It pins `SHOPIFY_TEST_DOMAIN=jxm0cd-e8.myshopify.com` and filters outgoing requests to Shopify's same-domain OAuth token route or Admin API 2026-10 **GraphQL schema introspection query**. It does not permit order queries or any mutation. The admin endpoints keep their existing bearer authorization checks. Admin credentials remain server-side.

This change is a branch-only CI-tested code artifact and **has not been deployed**. It cannot prove Shopify readback fields without a live request.

Cloudflare's separate isolated Worker must be deployed from this entrypoint, using the existing three secrets `SHOPIFY_TEST_CLIENT_ID`, `SHOPIFY_TEST_CLIENT_SECRET`, `SHOPIFY_TEST_ADMIN_TOKEN`, and the domain configuration. Do not expose any token in chat, the repository, or a shared screenshot. Keep the production checkout Worker unchanged.

For deployment from the repository with Wrangler, configure an isolated Worker build entry with `main = "sandbox/v95-readonly-entrypoint.js"` and a separate nonproduction Worker name. Restrict credentials, check `GET /health` for `write_probe_enabled:false`, and run the readback panel. Never point a production Worker route at this entrypoint.

No Whop payments, Shopify orders, database or production Worker changes.
