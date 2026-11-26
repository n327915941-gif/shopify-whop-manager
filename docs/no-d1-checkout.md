# No-D1 Shopify ↔ Whop checkout architecture

The merchant has explicitly opted out of Cloudflare D1. **Do not introduce D1, KV,
Durable Objects or a new database as a prerequisite without permission.**

## Implemented and safe to test

- Shopify Storefront and Admin quote the real cart, shipping, tax and discount.
- The existing signed Shopify App Proxy protects checkout quote and prepare requests.
- `prepare_intent:true` requests always recompute the quote on the server and
  require a fully reconciled USD total and zero duty.
- A shop-scoped `whop_checkout` JSON metafield, keyed by SHA-256 of the verified
  quote, stores no customer name, email, address or card details.
- `metafieldsSet(compareDigest:null)` prevents a concurrent first write for the
  same intent key. Retries can read the same record.
- No external payment or Shopify order is created by this step.
- The existing fixed $1 Whop Elements Sandbox test remains separate from any
  Shopify cart and is **not** eligible to create a paid Shopify order.

## Testing

1. Deploy the Worker (no new Cloudflare binding needed).
2. From the Shopify cart open the signed /a/checkouts/proxy/checkout page.
3. Enter the shipping address and calculate Shopify shipping, tax and discounts.
4. Only after the quote is fully verified, press
   **Verify Shopify checkout intent (no payment)**.
5. The result returns an intent ID and authoritative final USD amount, or a
   precise preflight blocker. No card is charged.
6. In the dashboard, authenticated GET
   `/admin/checkout-pipeline-status` confirms that no D1 is required.

## Not implemented: do not enable auto-import

- A documented, tested Whop Sandbox dynamic checkout configuration and exact
  per-cart amount still must be created and linked to the intent.
- The Whop checkout should carry the intent ID and Shopify line snapshot;
  these need to be verified independently on the payment webhook.
- Shipping/contact data must be securely retained or safely re-fetched for
  order creation (the current intent deliberately stores no PII).
- Before OrderCreate, compare exact customer, item variants/quantities,
  shipping/tax/discount and total to the re-fetched Whop payment.
- Compare-and-set on the Shopify shop metafield can guard one logical checkout
  record. It is **not** a cross-system transaction with Whop; ambiguous order
  writes require manual review and no automatic retry.
- Do not mark Shopify cart paid from an unrelated plan or infer payment amount
  from net proceeds after Whop fees.

Production payments and automatic Shopify order synchronization must remain off.
