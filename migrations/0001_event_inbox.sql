-- V29 durable webhook receipt metadata. Apply manually before enabling EVENT_INBOX.
-- No customer PII, raw payload, or credentials are stored.
CREATE TABLE IF NOT EXISTS webhook_inbox (
  profile TEXT NOT NULL,
  event_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  body_sha256 TEXT NOT NULL,
  first_seen_ms INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'received'
    CHECK (status IN ('received','manual_review','rejected','reconciled')),
  PRIMARY KEY (profile, event_id)
);
CREATE INDEX IF NOT EXISTS idx_webhook_inbox_first_seen ON webhook_inbox(first_seen_ms);
CREATE TABLE IF NOT EXISTS payment_claims (
  profile TEXT NOT NULL,
  payment_id TEXT NOT NULL,
  source_event_id TEXT NOT NULL,
  first_seen_ms INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_review'
    CHECK (status IN ('pending_review','rejected','reconciled','manual_reconciliation')),
  PRIMARY KEY (profile, payment_id),
  FOREIGN KEY (profile, source_event_id) REFERENCES webhook_inbox(profile, event_id)
);
