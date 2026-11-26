# V102 — primary checkout page polish

This updates the **same** `whop-to-shopify` Worker and signed Shopify cart checkout; it does not create another Worker, release a new Shopify Theme App Extension, or alter saved store/Whop secrets.

- Compact responsive two-column layout; right summary remains visible as a mobile top section and adapts to narrower screens.
- Consistent controls, input focus outlines, clearer shipping and coupon states, cleaner Whop payment placeholder.
- A live status region with `aria-live` describes missing shipping address, quote verification, locked payment, or Whop Sandbox availability.
- Clicking calculate with incomplete contact/address focuses the first empty field. During requests, calculate indicates progress and becomes temporarily disabled. Empty coupon cannot be submitted.
- The actual Whop official embed still loads ONLY on a matching, verified Sandbox checkout after a known final Shopify quote and plan match. Nothing here changes payment permissions.
- Existing order auto-sync is unverified for nonzero shipping/tax/discount; checkout is not production-ready based on a visual refresh alone.

The `/checkout-preview` page is static and remains intentionally incapable of payment. The real checkout is accessed via Shopify's cart Checkout and signed app proxy.
