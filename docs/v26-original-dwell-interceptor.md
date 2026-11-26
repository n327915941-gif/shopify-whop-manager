# Original Dwell theme checkout interception — reference only

## Source
User-provided original `theme.liquid` end-of-body code (November 26, 2026). This is a historical reference, **not** a deployable production patch.

### Observed flow
1. CSS hides `.shopify-payment-button` and `.additional-checkout-buttons` in the storefront theme.
2. A capturing `click` listener selects `button`, `input[type="submit"]` or `a` and matches button text `checkout`/`check out` or `name="checkout"`.
3. A capturing `submit` listener detects a checkout submitter or an action containing `/checkout`.
4. `redirectToCustomCheckout` fetches `/cart.js`; transforms cart data including variant_id, product_id, product_title, variant_title, quantity, final_price, image, sku, currency and total_price.
5. Payload is JSON → UTF-8 base64 → URL-encoded `/a/checkouts?data=...`. Shopify App Proxy then sends it to the Worker.
6. `isRedirecting` prevents repeat clicks during fetch. The code does not include a visible user-facing error recovery if network request fails.

## Integration interpretation
- The historical code intercepts selected **theme/storefront** buttons; it does not modify Shopify's native Checkout page or replace payment methods within that page.
- It also hides accelerated checkout buttons, including Shopify-managed wallets in storefront contexts.
- This interception is fragile across theme changes, alternative checkout links, app buttons, form structures and internationalized labels.
- The payload is supplied by the client and must be validated against Shopify API server-side; even verified Admin variant prices are not enough to confirm taxes, discounts and shipping.
- For a new version, prefer a first-party theme app extension or explicit supported cart checkout entry point, **not** a pasted global theme.liquid capture handler.
- Do not activate storefront interception until the offsite checkout, Whop supported embed, authoritative amount, order reconciliation, customer address and return/abandonment behavior have been fully verified.
- Existing V25 paymentEnabled=false and native checkout must remain unchanged in production.

## Proposed flow
Storefront cart → supported checkout entry point → Shopify App Proxy validates signed shop → Worker validates cart against Shopify → Whop official supported offsite checkout → verified webhook reconciled to Shopify order (when safe).

## Open technical blockers
- Whop hosted checkout/embed capabilities and current create-checkout API semantics require verification.
- Durable server-side session/transaction correlation and idempotency without a separate DB have not been implemented.
- Correct shipping and tax authority and billing-to-shipping customer confirmation.
- Shopify platform compliance for any checkout diversion.
