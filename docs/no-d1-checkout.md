# No-D1 Shopify ↔ Whop checkout architecture

The merchant has explicitly opted out of Cloudflare D1. **Do not introduce D1, KV,
Durable Objects or a new database as a prerequisite without permission.**

## Implemented and safe to test

- Shopify Storefront and Admin quote the real cart, shipping, tax and discount.
- The existing signed Shopify App Proxy protects checkout quote and prepare requests.
- `prepare_intent:true` requests always recompute the quote on the server and
  require a fully reconciled USD total and zero duty.
- A shop-scoped `whop_checkout` JSON metafield records verified item variants,
  quantities, chosen delivery amounts, total and an encrypted customer delivery
  envelope. No name, email, postal address or card details are stored in plaintext.
  The intent fingerprint is HMAC-bound to buyer fields to prevent cross-customer reuse.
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
- Shipping/contact data is now AES-GCM encrypted in the Shopify shop metafield;
  future order code must decrypt it only server-side after independently verifying
  the exact Whop checkout/payment/quote identifiers.
  Rotating ADMIN_TOKEN before completing or reconciling pending orders makes
  existing encrypted envelopes unreadable, so rotate only after reconciliation.
- Before OrderCreate, compare exact customer, item variants/quantities,
  shipping/tax/discount and total to the re-fetched Whop payment.
- Compare-and-set on the Shopify shop metafield can guard one logical checkout
  record. It is **not** a cross-system transaction with Whop; ambiguous order
  writes require manual review and no automatic retry.
- Do not mark Shopify cart paid from an unrelated plan or infer payment amount
  from net proceeds after Whop fees.

Production payments and automatic Shopify order synchronization must remain off.

## Current development additions (not yet charging)

- `whop-dynamic-checkout.js` builds a Sandbox inline-plan checkout configuration
  from trusted Shopify totals and metadata; it validates the response's checkout
  ID, plan ID, exact price and intent metadata. It is not yet invoked to charge.
- `POST /admin/dynamic-checkout-preflight` is an authenticated read-only endpoint
  for a preexisting `ci_...` intent and Shopify store ID; it validates the
  persisted record and returns a safe Whop request preview without a payment.
- A successful earlier $1 Sandbox test does not authorize creating a paid
  Shopify order for a different amount or customer.

## Professional-only diagnostics and Sandbox checkout configuration

- `/dashboard` retains the three-column account, secrets, and store-binding workspace.
- `/manager` retains all connection tests, Webhook/Whop payment diagnostics, Shopify preflight and JSON tools. Nothing is deleted.
- After a successful read-only checkout-intent preflight, `/manager` enables **创建 Whop Sandbox 动态收银配置（不付款）**.
- This creates a Whop Sandbox checkout configuration from Shopify-verified USD cents with one-time billing and intent metadata; it does NOT charge a card.
- The server requires authorized admin, Sandbox-only profile, store opt-in, unexpired checkout intent, and an explicit confirmation.
- The Shopify metafield is claimed via compareDigest before the Whop API call. An idempotency key binds retries. Ambiguous outcomes remain locked for manual reconciliation.
- The $1 Sandbox demo plan is never reused or repriced for a Shopify cart.
- No customer checkout is activated and no paid Shopify order is automatically created by this stage.
- Checkout intents expire after 15 minutes; prepare a fresh intent if a previous one has expired.

## Per-cart Whop Elements Sandbox checkout (next testing stage)

- In the professional `/manager` page, run preflight for a newly verified Shopify `ci_...` and create the matching Sandbox checkout configuration (`ch_...`) with exact USD total. Creation does not charge.
- Return to the *same* signed Shopify App Proxy checkout (same cart and buyer details), click **Verify Shopify checkout intent (no payment)** again. Only if its Shopify metafield state is `checkout_created` and the exact quote matches does the response expose the already-stored Sandbox variant ID and checkout amount.
- An opt-in **Load $X Sandbox payment (test only)** button becomes available. A second explicit confirmation is required before loading Whop Elements; use only Sandbox payment methods. The old fixed $1 test is replaced in the visible embed area after opting in.
- `onComplete` sends the `ci_...` and returned `pay_...` to the signed App Proxy POST `/proxy/dynamic-sandbox-receipt`. Worker fetches the Whop Sandbox receipt and verifies paid/succeeded, account, checkout configuration, plan variant, exact total/currency, no refund, intent ID and digest metadata, and stores verified status by Shopify metafield compare-and-set.
- **Never create or mark a Shopify paid order on the basis of this test alone.** The Shopify TEST-order creation, shipping/tax allocation and live fulfillment remain disabled and require a separate carefully audited stage. A receipt rejected due to missing Whop metadata/checkout linkage must be reviewed, not silently accepted.
- If the shipping address, shipping method, discount or cart quote changes, the currently displayed dynamic payment component is invalidated and removed; reverify the final quote and intent. Do not retry payment automatically after an uncertain result.
