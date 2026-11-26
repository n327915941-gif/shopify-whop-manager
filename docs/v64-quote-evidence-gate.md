# V64: strict Shopify checkout quote evidence gate

Completes the missing connection between V59–V63 non-authoritative financial observations and the existing Whop Elements opt-in metadata trial. Previously V26 return.ready was based only on shipping selected, an applicable promo, and totalAmountEstimated:false; V59–V63 failures were returned as JSON only. V64 keeps existing quote diagnostic output but forces ready:false whenever one of these components is unverified: exact variant and line costs, complete Cart.lines pagination / aggregate quantities, delivery discount allocations, and net-shipping arithmetic.

Worker already requires result.ready===true to test Whop Elements Plan; a failed gate therefore prevents issuance of a new signed Shopify proof and prevents opt-in persistence to Shopify. This is NOT authorization for live payment, automatic Shopify order creation or a final tax determination. A residual value of zero is NOT sufficient for order creation.

This source remains unmerged and undeployed. It requires no new Cloudflare env vars, D1/KV/database or manual test. Production Worker is unchanged.
