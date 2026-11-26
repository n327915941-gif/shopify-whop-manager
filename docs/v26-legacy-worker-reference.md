# V26 — Legacy V10 reference and checkout boundaries

## Confirmed from uploaded original Worker (V10)
- GET App Proxy requests were authenticated with Shopify's HMAC signature and timestamp.
- Cart data came from the `data` URL query parameter (base64-encoded JSON), containing items, variant identifiers, prices and a stated subtotal.
- `verifyCartPrices()` fetched Shopify Admin API prices/status and compared them against client-provided values.
- `createWhopPlan()` called the historical Whop `/variants` and `/checkout_configurations` endpoints, checked one-time terms and created a hosted checkout URL.
- `renderCheckout()` produced the two-column contact/delivery/payment/order-summary page. It did **not** actually embed an active Whop card-entry component; it displayed diagnostic state.
- Original webhook endpoint only verified signatures and wrote diagnostic records to D1; it did not sync orders automatically.
- V10 used a D1 `checkout_sessions` and `order_sync` table, which is **not** part of the V25 setup.

## V26 architecture decision
1. Preserve the entire V25 code, management UI and multi-store credentials.
2. Keep `/checkout-preview` explicitly disabled; example totals are illustrative only.
3. For a live *offsite* checkout, reuse the **concept** of signed shop identification, Shopify-authoritative cart verification and a custom two-column checkout layout.
4. Do not trust base64-encoded cart prices, totals, discounts, tax, shipping or customer claims as server-side truth. Do not treat Admin variant prices as the full final checkout total.
5. Check current Whop SDK/API capabilities and tax/shipping treatment before creating checkout sessions. Whop's prefill/embed documentation does not verify support for two independently controlled express and card-entry slots.
6. Never build a custom payment-card form, or present a fake button/field as the Whop UI.
7. Require a durable reconciliation design before enabling payment and Shopify order creation. No database/ledger was approved; duplicate event and concurrent processing protection must be proven with a supported persistent alternative.
8. An App Proxy + Theme App Extension does **not** replace Shopify's native checkout payment methods. Shopify Checkout UI Extension payment targets are read-only; native payment-app integration requires separate supported capabilities/approval.

## Deployment
- Development branch: `v26-checkout`
- Production `main`: unchanged by this work
- Deploy workflow is `workflow_dispatch`; do not trigger production for a design preview.
- No theme script interception or `/checkout` native replacement.

## References
- https://shopify.dev/docs/api/checkout-ui-extensions/latest/targets/checkout/payment
- https://shopify.dev/docs/apps/build/payments/requirements
- https://docs.whop.com/third-party-integrations/embedded-checkouts/prefill-embedded-checkouts
