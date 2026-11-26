-- Durable checkout/payment reconciliation. Apply to a dedicated Sandbox D1 database.
-- Do not store customer address, email, full tokens or card details in this table.
CREATE TABLE IF NOT EXISTS checkout_intents (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  whop_profile_id TEXT NOT NULL,
  shop_domain TEXT NOT NULL,
  cart_digest TEXT NOT NULL,
  quote_digest TEXT NOT NULL,
  currency TEXT NOT NULL CHECK (currency = 'USD'),
  subtotal_cents INTEGER NOT NULL CHECK (subtotal_cents >= 0),
  shipping_cents INTEGER NOT NULL CHECK (shipping_cents >= 0),
  tax_cents INTEGER NOT NULL CHECK (tax_cents >= 0),
  discount_cents INTEGER NOT NULL CHECK (discount_cents >= 0),
  total_cents INTEGER NOT NULL CHECK (total_cents > 0),
  state TEXT NOT NULL DEFAULT 'quoted' CHECK
    (state IN ('quoted','checkout_created','payment_verified','order_creating','order_created','manual_review','expired')),
  whop_checkout_id TEXT UNIQUE,
  whop_payment_id TEXT UNIQUE,
  shopify_order_id TEXT UNIQUE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  CHECK (total_cents = subtotal_cents + shipping_cents + tax_cents - discount_cents)
);
CREATE INDEX IF NOT EXISTS idx_checkout_intents_store_state
  ON checkout_intents(store_id,state,created_at);
CREATE INDEX IF NOT EXISTS idx_checkout_intents_expires
  ON checkout_intents(expires_at);
