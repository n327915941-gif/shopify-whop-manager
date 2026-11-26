# V87 — Offline Whop Sandbox paid / Shopify PAID order reconciliation

The end goal is Whop Sandbox paid/succeeded -> Shopify Admin externally settled PAID test order -> independent readback. Native Shopify Payments test checkout is a separate flow and **cannot** substitute for Whop provider evidence.

This stage provides an offline evidence comparator that requires a verified sandbox provider response, no refund or dispute, matching USD integer cents and exact payment and checkout identifiers, and a Shopify PAID test order with matching identity and monetary total.

**This is mock validation only**: no real Whop charge, no Shopify `orderCreate`, no mutation, no production import, no deployment, and no customer PII. A matching offline comparison is not evidence that Shopify accepted the proposed external Whop SALE gateway in a real API mutation. It never grants automatic order creation or retries. Ambiguous existing orders must remain blocked pending human reconciliation.

The next live test needs a dedicated Shopify test shop, authenticated Whop Sandbox payment evidence, a single explicitly reviewed test-order write plan, and an independently verified order readback. Do not create a paid record based solely on a successful native Shopify Payments test order.

Run: `node --test tests/v87-sandbox-paid-reconciliation.test.js`.
