# V59 — Shopify Storefront cart line cost evidence

Shopify Storefront 2026-10 provides CartLine.cost.amountPerQuantity, subtotalAmount, totalAmount, plus CartLine.discountAllocations(lineLevelOnly:false). The 2026-07 discount changes require keeping cart-level discounts and shipping discounts distinct.

V59 extends the staged server-side V26 Storefront fragment with line prices and discount allocations. A conservative pure parser returns line_cost_evidence with exact integer USD cents or a fail-closed reason.

It never asserts an Admin OrderCreate can use these fields as-is. Tax, cart-level discounts, shipping discounts, final payment amount allocation and unknown Shopify Functions remain unresolved. Existing tax_amount_verified and discount_amount_verified stay false. Existing deployment and UI are untouched.

Docs: https://shopify.dev/docs/api/storefront/2026-10/objects/CartLineCost and https://shopify.dev/changelog/posts/new-discount-fields-in-the-storefront-cart-graphql-api

No Shopify order writes, real Whop charges, or D1/KV/database.
