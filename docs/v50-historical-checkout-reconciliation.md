# V50 — historical paid Shopify checkout audit (strictly read-only)

Previous V38/V43 verification rejected a genuinely paid order if the administrator reviewed it after the 15-minute checkout expiration. V49 time-window helper existed but was not integrated. V50 wires it into the existing admin-authorized POST /admin/reconciliation-preview via optional JSON boolean historical_audit: true.

Security behavior:
- Cryptographically verify the signed V38 reference with a dedicated historical_audit purpose. This does not renew or reauthorize checkout or payment; bounded audit allowed only within 30 days of expiry.
- Independently GET the Whop Payment by ID; require created_at and paid_at timestamps both fall within the original 15-minute quote window, allowing a one-minute clock skew for the start. Fail closed if missing or late.
- Verify payment account/product/plan/paid/succeeded/exact USD amount and metadata echo; read existing Shopify lock and inspect the AES-GCM encrypted Shopify snapshot via the shop's Admin API.
- For recovered ciphertext, still validate shop ownership, crypto integrity, cart, amount, delivery details and original HMAC reference. No customer email, address, token or ciphertext is returned to the caller.
- Always disable order_creation_allowed, automatic_order_sync and automatic retry. The ordinary checkout path continues to reject an expired quote.

This is a staged GitHub branch; not merged or deployed. Actual historical payment data must be tested later against an authorized Shopify store. Do not enable real payments or order writes. No D1, KV or new database. The user already disabled the separate Shopify storage test write flag.
