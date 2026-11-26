# V52: verified Shopify checkout privacy cleanup (not wired to production)

Encrypted Shopify Shop metafield snapshots contain protected buyer delivery/contact data. A successful checkout should eventually clean these records, but deleting them before the matching order is durably verified would prevent recovering payment/order mismatches.

V52 adds a staging-only cleanup helper. It requires:
1. An existing Shopify-native CAS payment lock in committed state, with exact payment ID, checkout ID and a Shopify Order GID.
2. A fresh Shopify Admin GraphQL lookup of that exact Order ID showing PAID and exact whop_sync.payment_id plus whop_sync.checkout_id metafields.
3. The encrypted shop-owned checkout snapshot is authenticated and decryptable for that checkout ID, including when expired.
4. A Shopify metafieldsDelete response confirms exact namespace whop_checkout, key and Shop owner ID. Missing deletion confirmation does NOT count as success.

No automatic cleanup route or scheduled purge has been enabled, and no real customer records were read or removed. The existing order creation flow does not yet write whop_sync.checkout_id, so this cleanup deliberately refuses to delete older records. A future retention policy and explicit reconciliation review are still needed.

No D1/KV/new database, no Whop payment initiation, no Shopify orderCreate.
