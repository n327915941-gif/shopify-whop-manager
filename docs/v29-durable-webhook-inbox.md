# V29 durable Whop webhook inbox (safe staged rollout)

This pull request adds metadata-only storage for **signature-verified** Whop webhook receipts.

## What this does
- Uses D1 `EVENT_INBOX` only if present. Without a binding, existing diagnostic behavior is preserved.
- Deduplicates a webhook by composite key `(profile,event_id)`; a conflicting payload for the same ID is rejected.
- Stores event type, SHA-256 body digest, receipt timestamp and processing status, **not** raw webhook bodies, customer personal information, addresses, or payment credentials.
- If D1 write/read fails, returns HTTP 503. The upstream webhook provider must be configured to retry failed deliveries; this integration does not assume retries are guaranteed.
- Does not perform payment settlement verification, send emails, create orders, or fulfill shipments. The standalone payment claim helper is not called by live handlers.

## Before enabling the binding
1. Create a Cloudflare D1 database from the Cloudflare dashboard or Wrangler. Back up existing Worker bindings and settings.
2. Apply `migrations/0001_event_inbox.sql` against that database. Verify the schema and assess retention/deletion requirements.
3. Configure the D1 binding named `EVENT_INBOX` for the `whop-to-shopify` Worker using the real D1 database ID, without placing identifiers or secrets in GitHub.
4. Test a synthetic webhook that has a **valid test signature**; then deliver the same event twice and confirm the second response has `duplicate: true`.
5. Simulate a database failure and confirm HTTP 503, followed by successful retry when healthy.
6. Monitor delivery receipts before considering any downstream automation.

**Do not enable payment or automatic Shopify order creation.** Existing V25 manual external import has a separate guarded flow and is untouched by this PR. Persistent event receipt is **not** proof that Whop has settled payment, or that Shopify and Whop charged totals match.

## Production work not completed
Durable checkout/session quotes, authenticated payment lookup, complete charged-total reconciliation, a reliable payment-to-Shopify order correlation, atomic claim + order state transitions, operational recovery, and fulfillment checks remain prerequisites.
