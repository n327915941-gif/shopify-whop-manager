# Whop Sandbox embed version diagnostic: no new payment yet

The user has confirmed two paid/succeeded, USD $1.00 Sandbox payments through Whop GET Payment API: `pay_HwfUxxjAZ4Mpyx` and `pay_uLt1Cgp3mjJrBK`. Both payment records contain only the metadata key `sandbox_test`, not the new signed `sandbox_checkout_reference` key. This strongly suggests the newer checkout code was not used for those payments, but it does **not** prove where the mismatch occurred.

A new **public read-only** endpoint `GET /build-check` gives the precise Worker version and configured metadata key (no secrets or customer data). The `/embed` page prints this version visibly, and refuses to mount the SDK if a price-verified `/embed-check` response comes from a different version. Nothing creates payments or Shopify orders server side.

### Manual checkpoint — do not pay again

1. Deploy the full `sandbox/sandbox-worker.js` from this branch to isolated `wild-cake-990a` only.
2. Visit `https://wild-cake-990a.n327915941.workers.dev/build-check` and confirm `build` equals `v26-signed-metadata-diagnostics` and `checkout_metadata_key` equals `sandbox_checkout_reference`.
3. Visit `https://wild-cake-990a.n327915941.workers.dev/embed` in a new private window and confirm the visible page version matches. Do **not** enter card data, do **not** click Pay.
4. Send the non-sensitive build-check JSON or a screenshot of the version label.

If both versions align, then we can investigate Whop Elements metadata propagation with a new sandbox-only test payment only after explicit user coordination. Never infer final Shopify order association merely from same email or Plan. Production Worker unchanged and D1 remains unused.
