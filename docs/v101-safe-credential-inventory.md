# Dashboard credential inventory V101

The user has multiple Cloudflare Workers; only the original `whop-to-shopify` Worker is the unified merchant dashboard and Shopify app proxy. `shopify-whop-schema-readonly-v95` was used for schema read-only tests, `shopify-whop-v26-preview` is a UI preview; legacy or experimental Workers should not be deleted until their routes, secrets, webhook endpoints, payment records and test outcomes have been audited. An earlier successful Whop payment test does not alone establish Shopify PAID order synchronization.

This release adds a new **admin-authenticated** `GET /admin/credentials/inventory` on the existing primary Worker. It lists Shopify stores and Whop accounts and field configuration states. Actual secret strings, including suffixes, are never returned. Each sensitive field instead receives a stable 10-hex-character HMAC fingerprint keyed with the existing admin secret and scoped to account+field; a merchant can tell whether a credential has changed without revealing the credential. Non-sensitive configuration fields like store domain, Whop association, plan id and sandbox toggle are shown normally, and mapping is shown as a count.

The existing `/dashboard` displays a selector of configured accounts and per-field '已配置 / 未配置' state plus '更新此字段'. The button fills the ACCOUNT and FIELD but never pre-fills the secret. Existing protected Cloudflare secret storage flow remains the only write mechanism. When write permission is unavailable the interface is read-only and should say so.

An admin who has lost an original API key must rotate or regenerate it in the provider console. A hash fingerprint cannot be used to reconstruct it. Don't expose actual keys, even to admin sessions, in browser HTML or API responses.
