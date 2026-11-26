# Sandbox payment schema compatibility fix

User's real sandbox API result reported one successfully fetched payment (checked=1, details_failed=0) but no matching receipts. This is **not proof of payment failure**.

The old verifier expected `payment.amount` and `payment.plan.id` while the current official API documents the merchant's `total: {amount,currency}`, the buyer-facing `amount_charged: {amount,currency}`, `variant_id: plan_...`, `product_id`, and `account_id`.

This change:
- Verifies Whop `paid/succeeded`, optional `paid_at` when present, merchant account, exact one-time USD 1.00 `total`, product and variant IDs, refund/dispute flags.
- Shows separately the customer charge (which may include a buyer surcharge) for **read-only diagnostics**, never assuming it must equal the merchant-side `total`.
- Does not echo buyer details, card data, metadata values, API credentials or raw response JSON.
- Adds a sanitized `candidates` array for recent **same-merchant** payments that do not match, with an explicit reason. `matches` contains only fully matching sandbox receipts. If no match appears, that is inconclusive.
- Retains limited support for synthetic legacy amount/plan fixture forms to prevent accidental regression.
- Every outcome still has `automatic_order_sync: false` and does not create a Shopify order.

## Manual checkpoint

After CI passes, replace code **only in** `wild-cake-990a` with the branch's `sandbox/sandbox-worker.js`, open `https://wild-cake-990a.n327915941.workers.dev/panel`, enter existing `SANDBOX_CHECK_TOKEN`, click `查找最近 Sandbox 测试付款`, and send the sanitized JSON. Do not run another payment.

Relevant official API documentation:
- https://docs.whop.com/api-reference/payments/retrieve-payment
- https://docs.whop.com/api-reference/payments/list-payments

Production `whop-to-shopify` is untouched, no D1, KV or other database, no live charges or automatic orders.
