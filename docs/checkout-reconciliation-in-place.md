# Checkout pricing and variant-mapping improvements

This change builds on the **existing** Shopify Theme App Extension, Whop official embed in the main Worker, and the existing signed Shopify App Proxy. No new Worker or Cloudflare Access setup.

- Fetches Shopify Cart Storefront API 2026-10 shipping selections, `cost.totalTaxAmount` (deprecated, available for now), `cost.totalDutyAmount`, product line `discountAllocations(lineLevelOnly:false)`, and delivery group `discountAllocations`.
- Handles coupon and automatic-discount allocations in **integer cents**; exposes `tax_cents`, `duty_cents`, `discount_cents`, and `payment_reconciliation_ready`, with equation check subtotal + shipping + tax + duties - allocations = total. If amounts are estimated/missing/inconsistent, explicit reconciliation readiness is false. Legacy `ready` remains separate, so the existing payment test gate does NOT falsely claim the entire order is safe to import.
- The existing V26 checkout UI shows a tax amount **only if verified** and a combined discount line only when allocations exist.
- Enables `variant_mapping` edits through the existing secure Shopify credential form on `/dashboard`. Format `{\"plan_XXXX\":\"12345678901234\"}` (Whop plan/variant key -> numeric Shopify ProductVariant ID). Invalid mappings are rejected; account API credentials remain server-side and never echoed.

**Important remaining production blockers:** Existing conservative V25 importer still denies mapped-product order writes, nonzero shipping/tax and discounts; the PR intentionally does not remove those guards. The Shopify Cart Storefront amount alone is NOT a Whop completed payment receipt. Matching the Whop actual charged amount, tax treatment and exact store/checkout metadata still must be proven, and Whop embedded checkout price may be based on a fixed plan. Do not flip the automatic-order-sync switches until one genuine Whop Sandbox success and Shopify test OrderCreate is reconciled end-to-end. Whop payment may include additional tax not in the Shopify quote. A single Shopify Payments native test order does not prove the Whop flow.

The separate `shopify-whop-schema-readonly-v95` Worker was created for schema diagnostics only and is **not** a Whop payment test endpoint. The payment embed test is part of `preview-worker.js` and the main signed App Proxy. No need to create another Worker.

Official Storefront API notes: as of 2026-07 use line `discountAllocations(lineLevelOnly:false)` and delivery group `discountAllocations`; `CartCost.totalTaxAmount` is deprecated. Plan a replacement if the field is removed in a future API version.
