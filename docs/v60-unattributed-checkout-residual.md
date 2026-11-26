# V60 — Shopify final quote residual does not identify tax and discount

V59 observes independently priced Storefront CartLine cost fields and discount allocation amounts. V60 adds a separate diagnostic arithmetic step: Shopify cart total cents minus line total cents minus selected shipping cents.

Positive, zero and negative residuals all remain unattributed. A nonzero result may include cart-level discounts, tax, duties, shipping adjustments, pricing rules and rounding. Even a zero residual is NOT a proof of Shopify Admin OrderCreate financial equivalence.

No additional Shopify requests, mutations, customer records, Whop payment, or D1/KV/new database. This is staged in GitHub and not deployed to production. The checkout quote continues with tax_amount_verified:false, discount_amount_verified:false and order creation disabled.
