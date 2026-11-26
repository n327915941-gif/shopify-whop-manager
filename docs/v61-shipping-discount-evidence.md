# V61 — read-only Shopify shipping discount evidence

Shopify Storefront API 2026-10 CartDeliveryGroup exposes discountAllocations, and CartDiscountAllocation supports discountedAmount and targetType. DiscountApplicationTargetType for shipping is SHIPPING_LINE. See https://shopify.dev/docs/api/storefront/2026-10/objects/CartDeliveryGroup and https://shopify.dev/docs/api/storefront/2026-10/interfaces/CartDiscountAllocation .

The Shopify Storefront quote now requests selectedDeliveryOption.estimatedCost and each group's discountAllocations {discountedAmount{amount currencyCode} targetType}. The V61 validator checks chosen handle matches an offered delivery option, discount target is SHIPPING_LINE, USD decimal precision is exact, and discount cannot exceed selected shipping gross. Returns gross, discount and net shipping per group and totals in integer cents.

It does NOT reclassify the V60 cart total residual as tax or discount, change legacy shipping_cents, enable payment, authorize Admin OrderCreate, or claim the breakdown is a final tax determination. It remains read-only development work on a separate unmerged branch, with production Worker untouched, no D1/KV/database and no real Shopify order creation.
