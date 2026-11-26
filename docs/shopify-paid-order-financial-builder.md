# Shopify external paid-order builder — real money breakdown

Unlike the existing V25 importer, this **pure preview builder** models nonzero shipping, item-level fixed discount code, tax lines with an actual tax rate, exact Shopify variant IDs, customer shipping address, Whop external sale transaction, and exact integer-cent reconciliation.

Shopify Admin API 2026-10 fields: `OrderCreateOrderInput.lineItems`, `shippingLines`, `taxLines`, `discountCode.itemFixedDiscountCode`, `transactions`, `financialStatus`, `shippingAddress`, and `metafields`. The builder's output is always **read-only** and `order_creation_allowed:false`. It is not wired into the live webhook/OrderCreate code.

## Why live auto-order still needs evidence

A static Whop Plan does not include an immutable Shopify cart, chosen delivery option, full tax rate, all applied discounts, or the complete variant mapping for every cart purchase. This builder accepts a *trusted normalized receipt and signed persisted checkout snapshot*, and rejects all incomplete/mismatched evidence. The main Worker does not yet produce that persisted snapshot/metadata binding, so activating real order writes from this code would create wrong orders.

Shopify's `orderCreate` supports one discount-code type per order, not arbitrarily many combined discounts. Unsupported multiple automatic discounts, duty allocation, missing shipping/tax rates, mixed checkout prices and missing customer address deliberately remain blocked. Reconcile Shopify's created order and provider payment in the dedicated test store before releasing a paid order. This preview does not initiate Whop payments, call Shopify OrderCreate, or enable order retries.

Next step: connect the exact bound Whop checkout metadata and Shopify cart snapshot to the existing importer, with durable checkout state and queue, and validate one test order including nonzero shipping and tax. Don't claim production readiness from a mock-only builder.
