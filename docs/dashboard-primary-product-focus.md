# Product focus: dashboard, merchant associations, Whop embed and Shopify orders

## Existing product (main branch)
- `/dashboard` (simplified), `/manager` (debug); login form is hidden after a successful admin session.
- `SHOPIFY_STORES` and `WHOP_ACCOUNTS` hold multiple account mappings. Shopify profiles use `whop_profile`.
- `/admin/config` returns **non-secret** store associations. `/admin/credentials/upsert` is already supported, gated on a separate Cloudflare management API credential. Saving is **not** usable until that credential is correctly configured.
- Theme App Extension handles cart/drawer checkout button and signed Shopify app proxy routes. The current V26 routing is **checkout preview**, not proof of a successful Whop charge or Shopify PAID order synchronization. Installing and enabling the extension on each Shopify theme requires Shopify app/theme authorization; GitHub alone cannot silently inject code into every merchant checkout.
- The `whop-checkout-embed` official checkout integration exists but is gated by exact Shopify shipping/discount total and a matching Whop plan. Automatic PAID sync remains unverified.

## This PR
Enhances the existing dashboard to **list Shopify → Whop associations and select a different Whop account with dropdown controls**, pre-filling the existing secure single-field edit. No secret reads or plaintext keys are introduced. Merchant confirms and saves using the already existing protected API. This PR does not deploy or enable payment.

## Next implementation gates
1. Verify dashboard secret persistence on the selected primary Worker with isolated Cloudflare management credentials; do not expose tokens through frontend or GitHub.
2. Verify Shopify Theme App Extension is installed/enabled on intended storefront and that cart-to-Worker redirect is correct. Distinguish pre-checkout redirect from changing Shopify Payments' native provider.
3. Validate Whop payment creation in an isolated sandbox using official API, store routing/price and webhook signatures, and immutable payment marker.
4. Test paid Whop provider evidence -> Shopify matching paid order on an authorized dedicated store, including exact readback and deduplication/ambiguous retry handling. Neither a native Shopify Payments test payment nor a preview validates this outcome.

The separate `shopify-whop-schema-readonly-v95` Worker is not the merchant management surface. Leave it unused; primary product development targets `whop-to-shopify`.
