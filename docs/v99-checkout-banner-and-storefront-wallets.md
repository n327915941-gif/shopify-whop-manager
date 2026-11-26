# V99 Merchant checkout UI follow-up

The screenshots show (a) a full-width, unstyled banner on the signed Shopify cart checkout and (b) a Dwell-style product page with **Buy with Shop** and a cart drawer that still has a Shop Pay installment notice.

- The main Worker signed checkout banner now uses compact global `.live-status` styles; previous selector `.shell .live-status` failed because the banner is **outside** the shell.
- Existing cart and cart-drawer express-wallet/Shop-Pay installment concealment is preserved.
- On product pages, suppress **Buy with Shop** accelerated payment button and installment notice while leaving normal Add to cart, variants and the cart drawer intact.
- No modifications to Shopify native hosted payment provider or Whop credentials.
- **A Worker GitHub deploy alone is insufficient for Shopify storefront app-extension assets.** After merge, run the existing `Shopify Extension Cloud Deploy` workflow with `deploy-release`, and verify the Storefront Manager app embed is enabled on the *published theme* with checkout redirect toggled on. Refresh storefront without cache after release.
- The first screenshot shows the static Whop slot because final quote is unavailable (no email/address/shipping). This isn't a restored live Whop payment. Actual embedded plan will mount only after Shopify checkout quote, tax and Whop plan amount reconcile.
- Live Whop payment → Shopify paid order remains unverified; do not ask customers to pay until end-to-end test succeeds.
