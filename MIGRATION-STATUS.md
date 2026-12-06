# Migration staging

Source baseline: PR #176, df6fa602879fe168a7997b74cedf159280fd16d6.

Do not enable Actions or deploy until environment-specific configuration and isolation checks are complete. No live credentials or merchant configuration are imported.

## Deployment isolation checklist

- Source import verified: 182 original files matched.
- Main Worker and component deployment workflows require PORTABLE_DEPLOY_READY.
- Keep Actions disabled until all old environment references are reviewed.
- Use independent deployment credentials, Shopify application authorization, and provider-approved payment integration.
- Do not copy merchant credentials or live order records.
- Validate configuration and read-only connectivity before enabling production operations.

## Verified isolation review (2026-11-29)

Reviewed main at feadac29a906af9674579afb6f62e231b85e309c.

- Wrangler already declares producer binding WHOP_ORDER_QUEUE and consumer for whop-to-shopify-orders. This is static configuration, not evidence of a deployed binding.
- Worker deployment has a PORTABLE_DEPLOY_READY gate and validates independent HTTPS origins before Wrangler is invoked.
- The Shopify app TOML still contains the original application's identity and URL. The deploy workflow rejects that identity; do not release it from this repository.
- Six historical workflows have unconditional false job gates. The following five additional workflows were found with original-instance references and no job gate: inspect-storefront-and-card-ui, release-native-checkout-recovery, verify-free-address-lookup, verify-live-cart-and-card, verify-sandbox-financial-quote. verify-sandbox-order-1001 is also ungated and contains an original-instance reference.
- These findings cover 24 of the 37 workflow files by direct inspection, not a completed repository-wide audit. No Actions run, live probe, deployment or payment was performed.
- Keep Actions disabled and PORTABLE_DEPLOY_READY unset. A separate authorized Shopify application and approved payment integration are required before any payment-related release.

## Completed file-level workflow inventory and offline preflight tests

- All 37 workflow files have now been reviewed for direct original-instance literal references and job gates. This is a file-level inventory, not a transitive execution/security audit.
- Offline reproduction of the existing deploy-worker preflight: 13/13 cases passed (independent origins, trailing slash normalization, original main/component origins, missing origin, HTTP, identical origins, path, query, URL credentials, original repository, malformed repository, explicit port). Valid cases preserved the existing queue and rate-limit configuration. Invalid cases left the input TOML unchanged.
- Runtime source review confirmed remaining original-instance literal references in worker.js (2), admin-v27.js (5), shopify-deployment-verification.js (2), and shopify.app.toml (3).
- No source adaptation of these four files, full npm regression run, Actions activation, payment or deployment was performed in this review. Existing safety gates must remain in place. Do not treat this partial preflight as release approval.


## Current blockers and verified staging state (2026-11-30)

- Repository main at e4775393b8f015c4ffaabc41e391402d81e11465 was inspected. The known twelve-workflow inventory has eight unconditional false job gates; four remain without them. The audit script is a read-only inventory, not a remediation.
- The repository owner supplied a screenshot of Actions permissions showing Disable actions. Keep this setting and leave PORTABLE_DEPLOY_READY unset.
- The deploy-worker and deploy-shopify files still contain original-instance literals and have deployment gates; literal presence alone does not establish whether these are executable references or deny-list checks. release-theme-read-scope and shopify-isolated-verify lack the portable deployment gate and require further review.
- The deployed management Worker returned HTTP 200 for the read-only Cloudflare settings diagnostic, as shown by the owner. This verifies reading, not writing. The live bundle has not been verified against current main.
- SHOPIFY_STORES is a secret_text binding in the new account. Current code explicitly refuses to write this binding with ENCRYPTED_SHOPIFY_REGISTRY_UPDATE_UNAVAILABLE. Preserve the encrypted binding and the stale-snapshot protection; do not convert credentials to ordinary variables as a workaround.
- The token expiry reminder and its ten date logic cases were committed. The separate management isolation command exists, but a complete execution of the combined command has not been established in this review.
- No original project changes, deployments, live payment tests, or credential writes were performed in this review. Migration is not complete.
