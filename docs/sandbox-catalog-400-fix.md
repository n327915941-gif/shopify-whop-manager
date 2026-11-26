# Sandbox catalog HTTP 400 diagnostic fix

The reported `/catalog` run returned HTTP 400 for **both** products and plans, whereas the same sandbox API key successfully fetched payments. This is a request-validation failure until proven otherwise; do not change API-key permissions or replace the secret based only on this evidence.

The original catalog request sent `company_id` **and** an extra `account_id` for products. The current official Whop List Products and List Plans documentation documents `company_id` as the company filter. V19 removes the unnecessary `account_id` and distinguishes `invalid_query_or_api_version` (400) from `insufficient_permissions` (403).

If 400 still occurs, collect only sanitized HTTP status and the endpoint's documented parameter errors. Never paste raw API errors containing keys, customer details, or other secrets into chat.

Manual deployment: replace the code in the separate `wild-cake-990a` Worker with the file from this branch. Leave `WHOP_SANDBOX_API_KEY`, `WHOP_SANDBOX_COMPANY_ID`, `SANDBOX_CHECK_TOKEN` untouched. Run the same PowerShell `/catalog` request. Do not change production `whop-to-shopify`.

No new storage, D1, active payments, or Shopify order writes.

Docs:
- https://docs.whop.com/api-reference/products/list-products
- https://docs.whop.com/api-reference/plans/list-plans
