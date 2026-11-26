# V38: Signed Shopify Storefront quote (no payment enablement)

The production Worker already verifies Shopify App Proxy HMAC signatures on `POST /proxy/checkout`, parses the Shopify cart and obtains a final Storefront delivery/discount quote. This change adds `v38IssueQuoteProof` to that route **only when**:
- Shopify App Proxy signature and store binding were verified;
- Shopify returned a real final non-estimated USD quote including shipping and applicable discounts;
- Whop's bound *one-time* Plan was independently checked for account, product and exact USD price;
- optional Cloudflare Secret `CHECKOUT_CORRELATION_SECRET` is configured (at least 32 characters).

If any step fails, the normal quote result still works; `checkout_reference` remains null with an explicit unavailable reason. The quote proof is an HMAC-SHA256 signed, 15-minute-lived identifier carrying store/profile/account/plan, exact total cents, normalized-cart hash and checkout-delivery hash **without buyer email, raw address, promo code or phone**.

The response fields `checkout_reference`, `checkout_id`, `checkout_reference_expires_at` and `checkout_reference_status` are informational and never authorize payment or Shopify order creation. Production payment and auto-orders remain disabled.

Caution: The signed hashes are not durable recovery records; they alone cannot reconstruct the buyer's shipping address or line items after a webhook. Stateless signatures also do not supply one-time replay protection. The next step must persist a secure checkout snapshot using existing Shopify native primitives and safely reconcile shop/payment locks before enabling order writes.

This is a staged branch stacked on V37. No D1, KV, database, secret exposure, or new deployed worker. No manual user action required until a later integration test requires Cloudflare deployment or Shopify credentials.
