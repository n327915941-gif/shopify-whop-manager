# Durable Shopify → Whop Sandbox checkout preparation

Current status: the independent USD 1 Whop Elements Sandbox payment has been verified.
It is **not** payment for the Shopify cart. The end-to-end dynamic checkout and
automatic Shopify order creation are **not enabled**.

## One-time Cloudflare setup

1. Create a D1 database in the same Cloudflare account as `whop-to-shopify`.
   Example CLI: `npx wrangler d1 create whop_shopify_checkout_sandbox`.
2. Copy the **actual** database ID returned by Cloudflare into `wrangler.toml`.
   Do not use an example UUID, and do not delete existing bindings/secrets.
   Append:

   ```toml
   [[d1_databases]]
   binding = "CHECKOUT_DB"
   database_name = "whop_shopify_checkout_sandbox"
   database_id = "<real Cloudflare D1 database UUID>"
   migrations_dir = "migrations"
   ```

3. Run `npx wrangler d1 migrations apply CHECKOUT_DB --remote`.
4. Deploy the Worker: `npm run deploy`.
5. Call the authenticated GET route `/admin/checkout-pipeline-status`. It should
   return `database_bound: true` and `migration_applied: true`.

Cloudflare may require an authorized login and D1 billing entitlement.
No passwords or payment details belong in D1.

## Current implemented functionality

- Signed Shopify App Proxy requests calculate the server-side verified quote.
- POST to the **existing** `/a/checkouts/proxy/checkout?...` with
  `prepare_intent: true` and the same validated address/selected-shipping
  fields can create a durable, 15-minute `quoted` intent.
- This action returns the intent ID and final amount, but **does not** create
  a Whop checkout or accept payment.
- The schema enforces one-to-one Whop payment IDs and Shopify order IDs and
  a full monetary equation.

## Next implementation stages (not yet functional)

1. Use a documented supported Whop Sandbox endpoint to create a *per-cart*
   payable checkout with exactly the Shopify-verified total, and bind the
   provider checkout ID to the durable intent before presenting the Elements UI.
2. Store/verify purchase-specific identifiers, product variants, shipping
   address and consented contact information securely. The present D1 schema
   intentionally stores only hashes and totals, not an address.
3. Verify signed Whop payment Webhooks AND independently re-fetch the payment;
   verify unique intent, checkout identifier, paid status, currency and amount,
   refund state, line items, shipping/tax allocation and cart snapshot.
4. Create a Shopify TEST order with exact verified variants/quantities, shipping,
   tax, discount and address; atomically enforce idempotency and perform manual
   reconciliation on ambiguous writes. Do not turn on real-world fulfillment.

Never enable production Whop payments or order sync based on the fixed
USD 1 demonstration payment.
