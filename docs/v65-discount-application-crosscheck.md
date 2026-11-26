# V65 — Shopify Storefront discount application cross-check

Shopify Storefront API 2026-10 Cart.discountApplications[].totalAllocatedAmount reports the amount allocated across entitled items for each discount application. The application also exposes targetType LINE_ITEM or SHIPPING_LINE. This permits an independent consistency check against V59 line allocations and V61 shipping allocations.

V65 sums totals by target using integer USD cents and verifies:
- sum of LINE_ITEM application totalAllocatedAmount == V59 line_totals.allocated_discount_cents
- sum of SHIPPING_LINE application totalAllocatedAmount == V61 shipping_discount_cents.
- currency and fractional-cents invalidity fail closed; malformed or unrecognized target types fail closed.
- V64 quote gate now blocks the existing Whop metadata trial and signed proof issuance on any mismatch.

A matching total only verifies Shopify's current Storefront cart allocation consistency. It does NOT prove final tax, duties, OrderCreate amount integrity, or atomic deduplication. No payments, Shopify orders, additional database D1/KV, or production deployment.

Official documentation: https://shopify.dev/docs/api/storefront/2026-10/interfaces/BaseCartDiscountApplication and https://shopify.dev/changelog/posts/new-discount-fields-in-the-storefront-cart-graphql-api.
