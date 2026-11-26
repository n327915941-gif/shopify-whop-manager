# V55 read-only exact Shopify Order reconciliation after uncertain orderCreate

The customer has independently verified real Shopify Shop Metafield CAS snapshot encryption, readback, deletion, and absence in V54 (synthetic buyer only). The temporary write flag is now off. This milestone extends the non-production design without enabling automatic Shopify order writes.

The new v55-order-reconciliation.js accepts a specific Shopify Order GID and independently queries Order.displayFinancialStatus, currencyCode, currentTotalPriceSet.shopMoney, and exact whop_sync.payment_id / whop_sync.checkout_id metafields. A paid order is classified VERIFIED only if all exact identifiers and USD cents match. No browser-supplied boolean alone is sufficient.

A Shopify payment reservation can be ABSENT, RESERVED, COMMITTED or UNKNOWN. ABSENT is not proof an earlier orderCreate did not happen; RESERVED and errors never authorize automatic retry. COMMITTED must be confirmed by reading the exact Order GID. Search of first N orders never proves absence.

This module is read-only, standalone staging code and is **not wired into production**. It does not issue a Shopify OrderCreate. Only a truly known Order GID can be positively verified. In the unknown-after-orderCreate window, the CAS lock must remain reserved until a trusted order marker or manual reconciliation supplies the exact order. Shopify Metafield CAS is atomic for its own value, but Shopify OrderCreate and Metafield mutations are not one atomic transaction. No D1/KV/database.
