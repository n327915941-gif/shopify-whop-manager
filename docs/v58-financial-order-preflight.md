# V58: why verified Shopify quote and encrypted address do not yet make a safe OrderCreate

The V54 isolated live experiment proved Shopify-native encrypted contact/address Metafield CAS save, read, decrypt and delete (with synthetic test only). V55–V57 add read-only order identity verification and CAS finalization safeguards. This V58 staging-only preflight enumerates additional financial correctness blockers.

The existing V26 Storefront cart quote returns USD subtotal, full total, shipping options and selected handles, but explicitly sets tax_amount_verified:false and discount_amount_verified:false. It does not independently verify each variant's line-item amount, discount and tax allocation for Shopify Admin orderCreate. Do NOT fabricate order line prices by spreading the gross total across cart items. The preflight reports blocked financial evidence and exact total only, never raw buyer name/address/email.

The returned status ALWAYS has order_creation_allowed:false and automatic_retry_allowed:false, even if all other fields are true. This means the helper cannot silently enable live orders. No D1/KV/database, no live checkout, no real Whop payment, no Shopify orderCreate. The next development problem is how to preserve price, shipping, discounts, tax and line-level consistency with Shopify APIs, plus atomic error recovery.
