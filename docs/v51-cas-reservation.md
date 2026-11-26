# V51 Shopify-native payment reservation protocol — staging only

Adds pure protocol helpers for a shop-owned payment-keyed Metafield namespace whop_sync, key p_<SHA256(payment_id)>, with optimistic CAS compareDigest to avoid duplicate reservation. The reservation is a short JSON value with the payment ID and checkout ID but no customer email, address, phone or payment card data.

A reservation requires explicit independent evidence flags for verified Whop paid record, signed Shopify quote and encrypted Shopify checkout snapshot. The helper is not wired to production and does not call orderCreate. CAS compareDigest:null allows only the first reservation to be created. A second concurrent attempt receives a conflict and must reconcile rather than create another order.

Finalization accepts a known verified Shopify Order GID and original compareDigest. It will not change the lock unless the caller has separately verified the Shopify order/payment/checkout identity; finalization CAS failure leaves the reservation in manual-review state. Any unknown network result forbids automatic retry. Existing older-format pending locks are treated as unknown and never auto-overwritten.

These helpers DO NOT implement or authorize the atomic orderCreate transition. Order creation may return an unknown outcome after a write; Shopify metafield CAS and orderCreate are not one transaction. Future implementation must explicitly inspect the Shopify order by exact payment marker and resolve uncertainty before permitting any write. No D1, KV or new database. No live deploy or customer payment performed.
