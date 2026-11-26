# V86 — Isolated test-order compatibility plan

V80 live read-only schema inspection is confirmed and archived under docs/v84-live-schema-evidence.md. The administrator has indicated that Shopify test orders are possible. That does not by itself establish the store is isolated, that a particular product is safe to order, or that writing a test order is approved.

V86 is a pure offline preflight for a **future** isolated test of Shopify OrderCreate. Its strict synthetic preview requires a dedicated test shop, one item of quantity one, `test: true`, `financialStatus: PENDING`, and an empty transactions array. No actual payment or customer addresses are included. **This module never calls Shopify and never authorizes any write**; readiness is not acceptance by the real API.

Follow-up after confirmation of a dedicated test shop and safe test variant: make a separately reviewed, explicitly gated single Shopify test order request, independently read back its status, and stop on any unknown response. Never retry automatically. Only after that should a separate Whop Sandbox paid -> Shopify paid-order compatibility test be designed, with explicit test environment and payment safety checks. Do not use a real charge to test Shopify integration.

Run `node --test tests/v86-test-order-plan.test.js`.

No production Worker deployments, Whop payments, OrderCreate mutations, databases, secrets or real PII are needed for V86.

## Clarification: native Shopify Payments test orders

The merchant clarified that they can complete **Shopify Payments' own test-mode checkout** and receive a Shopify order marked paid. That is a native Shopify Payments reference transaction, NOT a Whop payment.

Use such a test order ONLY as a read-only reference for Shopify's financial status, test flags, transaction amount, and relevant order fields. Do not reuse its Shopify transaction ID, gateway, financial status, or customer data as evidence of any Whop payment.

The future external payment test must independently verify a genuine Whop Sandbox paid/succeeded provider record and signed checkout correlation, then separately test whether Shopify accepts a matching externally settled transaction and marks the resulting order PAID. The V86 PENDING synthetic plan remains a separate compatibility preflight; native test payment success does not skip it or authorize writing Shopify orders.
