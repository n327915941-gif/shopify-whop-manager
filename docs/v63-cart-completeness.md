# V63 Shopify cart pagination and line-discount integrity (read-only)

Storefront API Cart.lines(first:25) may return a truncated set. Shopify provides PageInfo.hasNextPage on BaseCartLineConnection, and Cart.totalQuantity. The new V63 evidence checker rejects an incomplete response, a missing pageInfo, or any disagreement between requested item quantity, observed line quantity and Cart.totalQuantity.

It also checks each CartLine.discountAllocations item's targetType is LINE_ITEM, its discountedAmount is valid USD cents and allocations do not exceed the line subtotal-to-total reduction. Any remainder stays unclassified; a zero remainder does not establish tax/discount completeness or authority for Shopify Admin OrderCreate.

Shopify sources:
- https://shopify.dev/docs/api/storefront/2026-10/objects/Cart
- https://shopify.dev/docs/api/storefront/2026-10/objects/CartLineCost
- https://shopify.dev/docs/api/storefront/2026-10/interfaces/CartDiscountAllocation

This module is additive to V26 Storefront quote and preserves existing outputs, only adding cart_completeness_evidence. It is NOT a checkout/payment/order write path, never permits order creation or retries, and uses no D1, KV or other DB. Real Shopify API behavior remains to be validated in an isolated, explicitly authorized test.
