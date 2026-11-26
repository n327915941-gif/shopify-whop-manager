# V47: no-DB, read-only order reconciliation states

Shopify shop-level metafield CAS create/read/delete was independently tested with a real Shopify store. The V45 probe's original delete request failed because the requested GraphQL UserError field did not exist; V46 fixed it and the user confirmed a cleanup returned deleted:true, then disabled the temporary write flag.

V47 keeps all production order mutations disabled. It adds a deterministic state classifier to the existing ADMIN-only POST /admin/reconciliation-preview audit response:
- PAYMENT_UNVERIFIED when signed quote/metadata/payment audit cannot be proven
- SHOPIFY_STATE_UNKNOWN when existing lock/order evidence cannot be read
- LOCK_PRESENT when a Shopify-native lock exists (could indicate pending or committed)
- ORDER_OBSERVED when a matching recent order appears
- SNAPSHOT_UNVERIFIED when encrypted shipping/cart record is missing or invalid
- OTHER_BLOCKERS for any unaccounted risk
- AWAITING_ATOMIC_COMMIT_DESIGN when the Whop payment, Shopify quote, encrypted snapshot, and Shopify lock read all succeed but the atomic order creation and recovery design is still missing

Every state returns order_creation_allowed:false and automatic_retry_allowed:false. A missing Shopify lock in one read is not safe evidence for order creation, especially under concurrent requests. No automated Shopify orderWrite path, live charges, D1/KV, or new database is introduced. The production Worker remains unmerged and undeployed.

Next: design one-way idempotency reservation and recovery by Shopify CAS, including how to handle uncertain orderCreate responses without duplicate charging/ordering, along with retention of private snapshots.
