# V49: separate signed checkout lifetime from recovery audit time

Whop's official GET Retrieve Payment schema includes created_at and paid_at ISO timestamps (https://docs.whop.com/api-reference/payments/retrieve-payment). Shopify checkout proof is valid for 15 minutes at payment initiation. A legitimate payment might be reconciled hours or days later, so enforcing the current 15-minute expiry when auditing historical receipts would otherwise fail closed and strand orders.

V49 is currently a pure read-only helper **not wired to any live payment path**. It validates that both payment creation and paid_at occurred within the original signed Shopify checkout window, permits only bounded 30-day retrospective audit, and rejects invalid/missing timestamps. It NEVER permits a fresh charge with the historical reference and NEVER authorizes Shopify order creation.

The next integration milestone must (1) independently fetch Whop payment; (2) verify HMAC authenticity even after expiration for strictly read-only audit; (3) verify paid_at is inside original quote validity using V49; (4) read encrypted Shopify snapshot with the same bounded retention; and (5) maintain per-payment Shopify-native CAS locking and recovery before adding order write paths. No D1, KV or database.
