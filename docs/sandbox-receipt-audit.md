# Sandbox payment receipt audit

Deploy ONLY the standalone `sandbox/sandbox-worker.js` into the existing `wild-cake-990a` Cloudflare Worker. Do not deploy this into the production `whop-to-shopify` Worker.

After a **Whop Sandbox-only** simulated checkout is completed by the user, obtain the `pay_...` payment ID from the Whop Sandbox Payments dashboard. Use the preexisting `SANDBOX_CHECK_TOKEN` in header `X-Sandbox-Check-Token` to request `GET /receipt-check?payment_id=pay_...`.

The endpoint calls `GET https://sandbox-api.whop.com/api/v1/payments/{id}` using the already-configured Sandbox key and only reports sanitized ID, account check, status/substatus, currency, amount, Plan ID, product ID, metadata **key names only**, and whether this exactly matches the independently verified Sandbox $1.00 Plan. Raw payment API responses, customer details and metadata values are never sent to browser. `order_creation_allowed:false` on every path.

The returned response is **not** evidence of payment-to-Shopify order metadata correlation; the current isolated demo uses `metadata.sandbox_test` rather than a Shopify signed reference. Do not claim production automatic order synchronization is ready.

Manual flow after this PR's automated tests pass:
1. Deploy updated standalone Sandbox Worker code into `wild-cake-990a`.
2. Open `/embed`, verify the official Whop Elements component displays, using sandbox only.
3. Use the **official Whop Sandbox success card** `4242 4242 4242 4242`, future expiry, and any 3-digit CVC, with test billing information; confirm domain is the sandbox Worker and test plan is USD 1.00. No real cards.
4. Get payment ID from Sandbox Payments and use the authenticated read-only receipt checker (PowerShell or a future panel button).
5. Never perform a live payment or Shopify order write from this diagnostic.

Whop sandbox test card source:
https://whop.com/blog/whop-sandbox/

No D1, KV, database, charge API, Shopify order creation or automatic payment sync.
