# V32 — signed webhook, independent Whop payment lookup (no database)

This change adds a **read-only** optional second verification step after the existing Whop HMAC webhook signature check.

### Default behavior
If `WHOP_VERIFY_WEBHOOK_PAYMENTS` is absent or not exactly `true`, behavior remains the current diagnostic mode. No live outbound payment API request is made.

### Opt-in behavior
If this Worker environment variable is exactly `true`, a correctly signed `payment.succeeded` event with `event.data.id = pay_...` causes a server-side `GET https://api.whop.com/api/v1/payments/{id}` using the bound Whop profile's API key. The response must agree on payment ID, account ID, status `paid` and substatus `succeeded`.

Any missing field, failed request, account mismatch or non-successful payment leaves `verified:false`.

**Never interpret verified=true as complete fulfillment approval.** This only verifies a payment state and account. It does not verify amounts, shipping, tax, discount, item mapping, checkout session correlation, refund / dispute state, or global uniqueness. No Whop payment is created, no Shopify order is written, no D1/KV/new database is added, and automatic sync stays disabled. On a signed webhook this is diagnostic-only; an unsuccessful lookup does not automatically invoke order retry or creation.

### Follow-up required for the two acceptance criteria
- Verify the Whop embed actually displays in a browser under the configured test domain (V31).
- Establish a trusted signed checkout/session correlation and exact charged amount / product / shipping verification.
- Build safe Shopify-only compare-and-set locking and crash recovery before enabling order creation. A separate live payment test is still required.
