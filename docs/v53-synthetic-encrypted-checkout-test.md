# V53 isolated Shopify AES-GCM snapshot roundtrip diagnostic

This completely independent Cloudflare Worker is a drop-in replacement for the previous isolated shopify-storage-check Worker (NOT for production whop-to-shopify or the Whop Sandbox Worker). It retains previous V46 read-only and orphan cleanup routes and adds:
- /snapshot-panel — Chinese browser UI with explicit one-time test confirmation
- /snapshot-test — protected server-side synthetic AES-GCM write/read/decrypt/delete/absence verification
- /health reports v53-synthetic-encrypted-snapshot-test

The test uses only fake customer fields with email synthetic@example.invalid and address 100 Example Test Road. It creates a random Shopify whop_checkout.c_<SHA256(random checkout ID)> Metafield with AES-GCM encrypted synthetic payload using domain-separated key derived from the existing private SHOPIFY_TEST_ADMIN_TOKEN. It does not call Whop, initiate a payment, create an order, use a real customer address, or require D1/KV/new database.

An authenticated test requires ALL:
- existing Shopify domain, app client ID, app secret and random admin token in the isolated Worker
- SHOPIFY_TEST_ALLOW_WRITE=true (currently switched OFF by user; do not turn on just to load the panel)
- explicit JSON confirm SHOPIFY_ENCRYPTED_SNAPSHOT_TEST and UI confirmation checkbox

The Worker attempts best-effort cleanup even on ambiguous writes, but if it reports manual_cleanup_review_required:true, stop and investigate the exact synthetic_test_key before testing again. The read/delete experiment must not touch production checkout records.

## Manual checkpoint
1. Copy the complete sandbox/shopify-encrypted-snapshot-test-worker.js file from this branch and deploy to the **existing isolated** shopify-storage-check Worker only. Do not modify production or Whop Sandbox.
2. Open /health to check build. Keep SHOPIFY_TEST_ALLOW_WRITE=false initially.
3. Open /snapshot-panel to review the action. When ready for exactly one synthetic database-free Metafield roundtrip, temporarily set SHOPIFY_TEST_ALLOW_WRITE=true and redeploy. Run the test once with your saved admin token, consent checkbox and confirmation phrase SHOPIFY_ENCRYPTED_SNAPSHOT_TEST.
4. Verify encryption/readback/deletion/absence all true. Immediately set the write flag back to false.
5. Share only the redacted JSON; NEVER share Shopify app ID/secret or test admin token.

Previous V37–V52 core changes are still unmerged and not deployed. Real end-to-end customer payments/automatic Shopify order creation remain disabled and require a separate safe integration plan.
