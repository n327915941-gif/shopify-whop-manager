# V68 staging release guard, current checkpoint

Full staged GitHub branch (V37–V67) now has one CI workflow that verifies the syntax of the production Worker and every versioned module and runs the complete Node test suite (tests/*.test.js).

Verified on real Shopify:
- The isolated V54 synthetic encrypted Metafield test: OAuth, CAS write, authenticated read/decrypt, delete, and post-delete absence all true. User turned the temporary write flag OFF.

Only mock/CI verified:
- Whop Sandbox signed paid payment identity proof.
- V59–V65 Storefront product, shipping and discount allocations.
- V64 gating of Shopify quote and Whop opt-in Elements trial.
- V66 opt-in no-save Admin draftOrderCalculate preview and V67 strict tax-zero order input assembly.
- Shopify payment lock CAS and exact order verification / uncertain-outcome triage.

NOT verified or released:
- Real Shopify Storefront tax/discount calculation with V59–V65 query. API scopes, discount eligibility and exact currency behavior still need a real read-only shop test.
- draftOrderCalculate Admin preview needs write_draft_orders scope and explicit approval, despite Shopify documenting that this mutation does NOT save a draft order.
- No Shopify automatic OrderCreate and no real customer payment authorization has been granted.
- No complete multi-discount mapping (Shopify orderCreate cannot reproduce multiple line and automatic discounts by default).
- Shopify payment CAS and orderCreate are NOT an atomic transaction. Unknown result must remain locked for manual reconciliation, never blindly retried.
- Production Worker remains the separately deployed older working version, with original login + dual debug/simple UI unchanged.

No D1, KV or other database. Do not merge this PR into the deployed branch or enable payment/order flags before explicit testing and authorization.

Official references:
- https://shopify.dev/docs/api/admin-graphql/2026-10/mutations/draftOrderCalculate
- https://shopify.dev/docs/api/admin-graphql/2026-10/mutations/orderCreate
