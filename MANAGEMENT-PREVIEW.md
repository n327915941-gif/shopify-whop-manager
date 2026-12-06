# Independent management status preview

This is a status-only preview, not a merchant administration console.

The dedicated Wrangler configuration targets whop-management-preview, a separate script name. It does not use worker.js, the order queue, live credentials, service bindings or merchant configuration. Existing Workers are unaffected.

Offline checks (Python 3.11+ and Node 22):

```sh
python scripts/check-management-preview.py
node --test tests/management-preview.mjs
```

Keep the existing repository Actions disabled and PORTABLE_DEPLOY_READY unset. No deployment is initiated by these commands.

Before publishing even the status-only preview, independently verify the destination Cloudflare account and review the exact manifest. Do not use the original account or the transaction Worker configuration.

Full authenticated merchant account administration, Shopify application authorization, provider-approved payment integration, and order synchronization are outside the scope of this preview. Never treat a successful preview health check as evidence of transaction readiness.

Local validation on 2026-11-29: the 21 existing route isolation tests passed against the exact committed source; manifest validation passed; nine negative manifest mutations were rejected. No Cloudflare deployment or remote authentication test was performed.
