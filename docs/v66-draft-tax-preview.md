# V66 — Shopify Admin draftOrderCalculate preview (NOT deployed)

Official Shopify Admin API 2026-10 draftOrderCalculate is a GraphQL mutation that calculates draft order totals, shipping and tax WITHOUT SAVING a draft order; it requires the write_draft_orders permission. Source: https://shopify.dev/docs/api/admin-graphql/2026-10/mutations/draftOrderCalculate .

The V66 module:
- Is NEVER invoked by any live Worker route and defaults to allowCalculation:false.
- Accepts only Shopify-signed, fully populated, single-shipping-group, no-discount USD/US checkout snapshots whose V59–V65 evidence is already present.
- Builds DraftOrderInput with variant GIDs/quantities, selected shipping rate as a custom shipping line and private shipping address.
- On explicit internal opt-in only, calls draftOrderCalculate with DraftOrderInput; reports only total/tax/discount cent amounts.
- Compares Shopify calculated total and tax to Storefront signed total and still-unclassified net-shipping residual. Mismatches fail closed, and even exact agreement does not prove safe OrderCreate.
- Never returns buyer email, address, GraphQL Shopify credentials, or draft input; never calls draftOrderCreate or orderCreate.
- Never permits auto retries, charging cards or creating Shopify orders.

Actual Shopify testing will require the app to have write_draft_orders scope and the user's explicit approval. DO NOT modify production app permissions until requested as a later grouped manual checkpoint. No D1/KV/database.
