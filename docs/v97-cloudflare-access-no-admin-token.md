# V97 — No manually entered random administrator token

**This supersedes the V96 instructions requiring SHOPIFY_TEST_ADMIN_TOKEN.** The end-user opens the isolated readback panel and uses the existing Cloudflare Access signed-in session; the page has no password input. The V97 entrypoint verifies the Access JWT RS256 signature against the team certs endpoint, expiry, issuer and the configured Application Audience tag. Only then is a temporary per-request in-memory credential generated to invoke the existing V95 read-only diagnostics; it is never shown to the user or persisted.

## Manual steps

1. Deploy **only the new isolated Worker** with `npx --yes wrangler@4 deploy --config sandbox/wrangler.v95.jsonc`. It is configured to use `sandbox/v97-cloudflare-access-entrypoint.js` and does **not** affect the `whop-to-shopify` production Worker.
2. Cloudflare dashboard > Workers & Pages > **shopify-whop-schema-readonly-v95** > **Access** > Enable Cloudflare Access. Protect that Worker with policy limited to your own Cloudflare account membership or exact verified email; **not** Everyone, Bypass, or the entire production Worker. Choose a session duration suitable for your normal browser use. Cloudflare's worker-level protection can cover workers.dev as well as previews. Do not configure a public bypass.
3. In that Worker > Settings > Variables and Secrets, configure:
   - `SHOPIFY_TEST_CLIENT_ID` (secret)
   - `SHOPIFY_TEST_CLIENT_SECRET` (secret)
   - `ACCESS_TEAM_DOMAIN` (text, for example `https://team.cloudflareaccess.com`)
   - `ACCESS_POLICY_AUD` (text, exact Application Audience AUD tag copied from Access application settings)
   - `SHOPIFY_TEST_DOMAIN=jxm0cd-e8.myshopify.com` and `SHOPIFY_TEST_ALLOW_WRITE=false` are already nonsecret vars in the Wrangler configuration.
4. **Do not create `SHOPIFY_TEST_ADMIN_TOKEN`.** If it already exists, delete the unused secret from this **isolated** Worker only. Do not remove any production login secrets.
5. After Access is enabled and variables exist, open `https://<isolated-worker-url>/order-readback-schema-panel`. Cloudflare will authenticate your browser (or reuse the Access session). The panel offers a one-click read-only check without a token field.

The Worker fails closed if Access is unconfigured, its JWT header is absent, signature invalid, issuer or audience incorrect, token expired, or the source Shopify shop differs from the fixed allowed domain. Health endpoint and UI are protected too. Shopify readback remains a *schema* check and does not create or read actual customer orders, trigger Whop payments, or enable writes.

## Important differences from earlier versions

- Earlier V96 `/health` was accessible without login; V97 requires a valid Cloudflare Access login for every endpoint.
- V96 and older documentation mention admin-token setup; **ignore those older steps** for V97.
- This is code on a draft GitHub PR; it is not automatically deployed. Use the V97 branch, not V96, for new deployment. Cloudflare Access must actually be enabled in the dashboard before using the panel.
- The Access team domain and application AUD are security configuration, not arbitrary values. These must come from **the specific isolated Worker's** Access app. Do not paste secrets into chat or GitHub.
- No formal Cloudflare Access session is created merely by a valid JWT from test code; real authentication requires Cloudflare Access policy setup in the user's Cloudflare account.
