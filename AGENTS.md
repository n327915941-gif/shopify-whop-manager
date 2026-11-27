# Development workflow

- Continue authorized implementation, code commits, automated tests, failure fixes, deployment and verification without waiting for confirmation at each intermediate step.
- Do not stop after a commit or successful CI run if another authorized development step can be completed.
- Report only genuine blockers requiring merchant action, a ready sandbox payment test, or final acceptance; distinguish mocked tests from actual provider verification.
- Keep checkout UI and existing functions intact unless changes are requested. Use sandbox-only test gates; never initiate a real buyer charge, enable production payment/order switches, or release fulfillment without the appropriate authorization.
- Never expose credentials or invent financial evidence. Preserve CAS idempotency, exact amounts and provider readback.
