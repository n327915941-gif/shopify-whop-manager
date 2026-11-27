# PaymentElement → Shopify order integration: verified status and release gates

Status as of 2026-11-27: **experimental, not enabled on the live checkout**.

## Verified by GitHub Actions
- Official `@whop/elements-react` and `@whop/elements` can install and bundle in a standalone React module.
- `PaymentElement` renders with a Whop `Payments` provider and mandatory `BrandingElement`; this source does not collect card-number, expiry or CVC values.
- `ctok_` admission planning rejects invalid accounts, stores, amount changes, missing fresh quote proof, already paid/locked/unknown-intent states.
- All tests are read-only: **no token submission or payment request**.

## Unverified and must remain disabled
1. Whether a `Payments` context with an initial **estimated Shopify subtotal** can render editable secure fields and then update to the fully verified total without losing the card state, including the real Sandbox environment.
2. Exact browser `createConfirmationToken()` method signatures and provider-required buyer fields; only trust the confirmed SDK and its types, not assumptions.
3. Whop `POST /payments` with `confirmation_token` and verified Shopify total/Plan, permission requirements, 3DS continuation, error and unknown-outcome handling.
4. One immutable Shopify CAS claim **before** every server payment-create request; never retry an uncertain payment automatically. Tokens must not be logged or persisted in Shopify metafields.
5. Fresh Whop `pay_` readback, signed Webhook fallback, amount/account/variant/buyer reconciliation.
6. Shopify Admin API paid-order creation with exact verified line-item, tax, shipping and discount fields, compareDigest order-creation claim, readback and deduplication.
7. Browser Sandbox payment and Shopify TEST order end-to-end validation.

## Production invariants
- Existing checkout is unchanged until the pilot passes integration and browser tests.
- No simulated or static card form presented as a real payment form.
- No payment before a final authoritative Shopify quote; entering a card must not imply a charge.
- No automatic Shopify paid order until verified `pay_`, customer/financial evidence and order deduplication checks pass.
