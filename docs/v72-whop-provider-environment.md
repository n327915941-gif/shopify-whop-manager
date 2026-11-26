# V72 — authenticated Whop environment from server-side API host

Whop production API is https://api.whop.com/api/v1 and Sandbox API is https://sandbox-api.whop.com/api/v1 (official https://whop.com/blog/whop-sandbox/). These are separate credentials and payments.

V39 server-side read-only Whop Payment audit now accepts optional whop profile api_environment: sandbox|live. Existing configurations missing this property continue to use production API for backward compatibility, as they already did.

On successfully reading a Whop payment, V39 reports provider_environment and provider_environment_verified: true. The environment corresponds to the authenticated Whop API endpoint actually used, not a browser checkbox. Unknown environment values are rejected before network access. Any sandbox profile MUST have its own Sandbox API key, not a production key.

This metadata supports V71 private external transaction preview's test:true versus test:false decision. However V71 is still a staging-only module and is not wired to production. Neither setting implies payment has succeeded without verifying Whop paid status, amount, metadata, merchant and refund/dispute state.

No new backend database, no Cloudflare variables, no OAuth change, no production Worker merge/deployment, no Whop payment capture or Shopify orderCreate.
