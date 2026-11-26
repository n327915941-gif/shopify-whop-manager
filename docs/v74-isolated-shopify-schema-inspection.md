# V74 — Shopify Admin API permissions and input-schema inspection with NO writes

This standalone isolated Cloudflare Worker is based on the successful V54 synthetic snapshot Worker and preserves its existing endpoints. It adds:
- GET /schema-panel, password-based Chinese admin-only diagnostic form
- POST /schema-check, requires the existing SHOPIFY_TEST_ADMIN_TOKEN
- /health build v74-readonly-admin-schema-readiness

The endpoint first uses the already configured Shopify test client ID and client secret to obtain a temporary Shopify Admin token, then performs one GraphQL READ query for:
- OrderCreateOrderInput input fields including metafields, sourceIdentifier and transactions
- OrderCreateOrderTransactionInput fields
- OrderCreateLineItemInput and OrderCreateShippingLineInput fields
- DraftOrderInput fields
- currentAppInstallation.accessScopes for read_orders/write_orders/write_draft_orders.

The response reports ONLY field names present/absent and scope flags. No API secrets or buyer data, no Whop calls, no order mutation, no D1/KV/database.

This diagnostic works with SHOPIFY_TEST_ALLOW_WRITE=false and does not toggle or require the write flag. A scope being granted does not authorize creating an order. GraphQL introspection may be blocked or unavailable for a particular store and then the endpoint fails closed.

Manual checkpoint, only when ready:
1. Deploy the full sandbox/shopify-admin-schema-check-worker.js to the existing separate shopify-storage-check Worker, NOT production whop-to-shopify.
2. Leave SHOPIFY_TEST_ALLOW_WRITE=false.
3. Confirm /health build then open /schema-panel, enter the existing admin test token, run once and send redacted JSON.
4. Do not share token or Shopify app secrets, do not enable order creation.

This standalone code is staged on GitHub and has not been deployed automatically. No new Cloudflare env vars required.
