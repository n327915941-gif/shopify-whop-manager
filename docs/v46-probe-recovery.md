# V46 — Shopify probe cleanup and repair

A real V45 test created and read a no-PII Shop-level Metafield successfully, but the cleanup returned `shopify_probe_cleanup_unavailable`. The deletion GraphQL query incorrectly requested `userErrors{code message}` instead of Admin API generic `UserError{field message}`—the Shopify 2026-10 Admin API docs demonstrate the latter.

This patch fixes the deletion query in both the independent Worker and the V44 helper. It adds a safe V46 isolated-worker recovery UI:
- **查找历史临时测试记录（只读）** queries only `Shop.whop_checkout_probe` records, and lists keys only when they match a random V44 format AND their stored value exactly matches the V44 test marker.
- **仅清理指定历史测试记录** requires the existing admin token, `SHOPIFY_TEST_ALLOW_WRITE=true`, the exact confirmation phrase `SHOPIFY_METAFIELD_TEST_WRITE`, and an exact key returned by the read-only scan. It deletes only that one verified marker. It never creates a new record.
- Pagination or unexpected marker/value mismatch fails closed. Deletion errors produce reason codes and call for manual review.

## Manual user checkpoint

1. Replace the complete code of the **existing isolated** `shopify-storage-check` Worker with `sandbox/shopify-storage-probe-worker.js` from this branch and deploy. Do not touch production `whop-to-shopify` or `wild-cake-990a`.
2. Keep existing four Shopify test variables and `SHOPIFY_TEST_ALLOW_WRITE=true`. Check `/health` build `v46-shopify-storage-cleanup`.
3. Open `/panel`, enter the existing admin token, and click **查找历史临时测试记录（只读）**. Copy the returned test-only `p_...` key if found.
4. If exactly one confirmed V44 key is found, check the box, enter `SHOPIFY_METAFIELD_TEST_WRITE`, paste the exact key, and press **仅清理指定历史测试记录**.
5. Confirm `deleted:true`, then run the read-only list again. `leftover_count:0` is expected if one record existed. If missing, do not create new probe: report the JSON and stop.
6. Once cleaned, disable `SHOPIFY_TEST_ALLOW_WRITE` again.

No customer PII, Whop credentials, new database, D1 or Shopify orders involved. Never repeat the temporary-write test while old markers remain. Shopify docs: https://shopify.dev/docs/api/admin-graphql/2026-10/mutations/metafieldsDelete
