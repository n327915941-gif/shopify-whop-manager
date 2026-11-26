# V79: Check Shopify orders even when the Shopify payment lock is absent

The prior V78 read-only staging candidate gate checked the V51 Shopify CAS payment reservation but did not search Shopify orders if the lock was absent. This could display a candidate even when an older abandoned import created an order with whop_sync.payment_id.

V79 requires the V75 bounded read-only order search BEFORE creating a no-lock staging candidate. The search is fixed to tag:whop_external and checks exact payment_id/checkout_id order metafields and paid USD total. Existing order, conflicting checkout marker, duplicate order, malformed pagination, GraphQL failure, and timeout all produce ORDER_MAY_EXIST with order_creation_allowed:false.

If no matching order appears in the bounded sample, it still cannot prove nonexistence: the result is only a STAGING_CANDIDATE for human review, with search_exhaustive:false, automatic_retry_allowed:false, and order_creation_allowed:false. No real Shopify OrderCreate path exists. No production deployments, D1/KV, extra database, Whop charges, customer data exposure or UI changes.
