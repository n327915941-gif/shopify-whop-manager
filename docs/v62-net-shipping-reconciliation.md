# V62 — Shopify net shipping cart total reconciliation

The net shipping amount is derived from selected Shopify delivery-group estimatedCost minus allocation amounts targeting SHIPPING_LINE (V61). V62 computes a strictly arithmetic residual: Shopify CartCost.totalAmount - V59 product line after-discount totals - V61 shipping net. It also verifies the gross selected shipping price equals the earlier V26 quote shipping_cents so discounts cannot be silently counted twice.

A zero residual is NOT tax or duty verification. A positive or negative residual is NOT automatically tax or another discount. The V26 legacy cart_total_residual stays available separately. V62 is additive and never permits orderCreate, payment capture, or automatic retries.

The Storefront API is an estimate until the checkout financial details are final. Real-store tax and shipping-discount behavior still require testing. No D1, KV, additional DB, Shopify orders or live payment.
