# V45 — isolated Shopify Metafield permission checker

This is a completely **standalone, copy/paste** Cloudflare Worker intended only to verify the Shopify Admin API connection and, later, safely test one no-PII Shopify Metafield CAS create/read/delete. It does **NOT** require any Whop key, does not invoke Whop, never charges funds, and does not create Shopify orders. No D1/KV/other database.

### Deployment checkpoint (manual action required)
1. Create a **new independent Cloudflare Worker**, e.g. `shopify-storage-check`. DO NOT edit the production `whop-to-shopify` or the working `wild-cake-990a` Sandbox payment Worker.
2. Copy the entire `sandbox/shopify-storage-probe-worker.js` contents from this branch into the new Worker's editor and **Deploy**.
3. Configure exactly these four values under the new Worker's Settings > Variables and Secrets:
   - `SHOPIFY_TEST_DOMAIN` — plaintext variable: a real `*.myshopify.com` domain from the existing Shopify store (not the customer-facing custom domain);
   - `SHOPIFY_TEST_CLIENT_ID` — Secret: the same Shopify app client ID already associated with that store (never paste it into chat);
   - `SHOPIFY_TEST_CLIENT_SECRET` — Secret: the corresponding Shopify client secret (never paste it into chat);
   - `SHOPIFY_TEST_ADMIN_TOKEN` — Secret: a random 32+ character token the user controls (the previously saved sandbox check token could be copied into this isolated Worker if desired, but avoid publishing it).
4. Keep `SHOPIFY_TEST_ALLOW_WRITE` **unset/false**. Do NOT run the temporary write test yet.
5. Open `https://<new-worker-domain>/health` and verify `configured:true`, `write_probe_enabled:false`.
6. Open `https://<new-worker-domain>/panel`, enter the new isolated test admin token, click **只读检查 Shopify 连接和权限**.
7. Share only the sanitized JSON output and the new Worker's public domain; NEVER share client ID/secret/admin token.

The read-only check verifies Shopify OAuth and the ability to query the authenticated Shop. It cannot prove write permissions. Only after reviewing the result and receiving the user's explicit consent should the user set `SHOPIFY_TEST_ALLOW_WRITE=true` and select the UI write test. That test creates and deletes one randomly named, no-PII test-only shop metafield. If deletion fails, do not repeat until cleanup is assessed.

The project staging branches #27–#34 are **not deployed**. This diagnostic Worker's code is standalone and needs no NPM build or GitHub merge.

No Shopify orders, real payments, production Worker change, D1, KV or new database.
