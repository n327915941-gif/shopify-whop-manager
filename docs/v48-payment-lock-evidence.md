# V48: Independent Whop payment evidence versus Shopify lock evidence

V39 already reads Whop API and Shopify payment lock, but had only one combined payment_quote_checks_passed flag that became false if a Shopify lock or existing order was observed. This misclassified a **verified paid payment with a pending/committed Shopify lock** as an unverified payment.

V48 adds the redacted field payment_identity_verified, based only on independently fetched Whop status/account/product/Plan/USD amount and exact signed metadata. This flag is strictly independent of whether a Shopify lock/order exists.

V47 state classifier now distinguishes:
- PAYMENT_UNVERIFIED if Whop status/amount/account/Plan/metadata fail
- LOCK_PRESENT after a valid payment when a Shopify CAS payment lock exists
- ORDER_OBSERVED after a valid payment when a recent tagged order is visible
- SNAPSHOT_UNVERIFIED for a valid paid payment when encrypted checkout snapshot is missing
- AWAITING_ATOMIC_COMMIT_DESIGN for all proofs with no lock

The legacy combined flag remains for V43 snapshot audit until full recovery beyond an existing lock is designed.

All responses remain read-only, no order creation/automatic retry, no D1 or new database. No production deployment. The temporary Shopify storage write test was disabled by the user after cleanup of the earlier no-PII marker.
