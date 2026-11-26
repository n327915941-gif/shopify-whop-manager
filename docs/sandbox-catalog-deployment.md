# Independent Whop Sandbox readiness — catalog / plans

The live `whop-to-shopify` Worker must not be changed. This standalone Worker runs only in the user's existing `wild-cake-990a` Cloudflare Worker and uses the **existing** three variables:

- Secret `WHOP_SANDBOX_API_KEY` (read-only Whop Sandbox API key).
- Text `WHOP_SANDBOX_COMPANY_ID` (the sandbox business identifier).
- Secret `SANDBOX_CHECK_TOKEN` (separate authorization token).

## Safe endpoints

- Public `GET /health`: reports only booleans indicating whether secrets/ID exist.
- `GET /api-check` with header `X-Sandbox-Check-Token`: existing read-only payment-list connection check.
- **New** `GET /catalog` with the same authorization header: requests 10 products and 10 plans from `https://sandbox-api.whop.com/api/v1` using the configured business ID. It returns only safe product/plan identifiers and summary fields, never raw payments/customer objects, tokens or response bodies. Returned resources from the wrong business are rejected.

Plan endpoint requires `plan:basic:read` in the Whop API docs. If a sandbox API key only has read payments/read products, a 403 result is expected and displayed as `insufficient_permissions`. Never recommend full access to resolve a 403; inspect the Whop developer permissions and add **read plans** if necessary, then retest.

**This does not create a product, plan, checkout, payment or Shopify order**, does not expose the Whop API secret, and requires no D1, KV, R2 or other database.

## Browser-side manual task / deployment

A separate Cloudflare connector is not available to this development session, so update `wild-cake-990a` through its edit-code UI with the full `sandbox/sandbox-worker.js` content from this branch and deploy. DO NOT edit `whop-to-shopify`.

Then run from Windows PowerShell (without echoing your token):

```powershell
$secure = Read-Host "SANDBOX_CHECK_TOKEN" -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
  $token = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
  Invoke-RestMethod -Uri "https://wild-cake-990a.n327915941.workers.dev/catalog" -Headers @{"X-Sandbox-Check-Token"=$token} | ConvertTo-Json -Depth 8
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
  Remove-Variable token,secure -ErrorAction SilentlyContinue
}
```

Report only the sanitized returned JSON, never the API key or check token. If no one-time USD plan exists, it must be created in Whop Sandbox before the next embed test. Do not initiate real payments.

Official docs:
- https://docs.whop.com/api-reference/products/list-products
- https://docs.whop.com/api-reference/plans/list-plans
