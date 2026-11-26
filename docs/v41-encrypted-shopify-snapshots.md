# V41: encrypted checkout snapshots stored in Shopify itself, no D1

**Stage status: NOT CONNECTED TO LIVE ROUTES, NO PERSISTENT RECORDS CREATED.**

Shopify Admin GraphQL metafieldsSet supports compareDigest:null to create a shop-owned metafield only if absent. V41 adds a reusable encrypted snapshot module:
- encrypts buyer address, email, phone, cart lines, delivery selection and verified quote payload with AES-256-GCM, using a domain-separated key derived from the optional CHECKOUT_CORRELATION_SECRET;
- stores only ciphertext, random nonce and a version in Shop.whop_checkout.c_<SHA256(checkoutId)> as multi_line_text_field;
- uses Shopify CAS compareDigest:null on first creation so repeated checkout snapshot writes cannot silently overwrite the same key;
- supports authenticated decryption, 15-minute expiry checks, and explicit metafieldsDelete cleanup.

Reading an existing snapshot needs valid Admin API credentials; neither frontend nor Whop receives plaintext from this module. No extra Cloudflare database, D1 or KV.

**Important limitations before production activation:** This is an uncalled library module. Actual Shopify access permissions, full delivery snapshot fidelity, refund/order reconciliation and privacy cleanup must still be tested. Expiration rejects fulfillment but does not itself delete the encrypted Shopify record; a bounded retention/purge flow is mandatory. Future route integration must also prove its contents cryptographically match the V38 signed quote, guard concurrent updates, and avoid exposing customer PII. Automatic Shopify order creation stays disabled.

Official docs:
- https://shopify.dev/docs/api/admin-graphql/latest/mutations/metafieldsSet
- https://shopify.dev/docs/api/admin-graphql/latest/mutations/metafieldsDelete
