# V93 — Readback GraphQL field arguments

V92 introspected the names of the `Order.transactions` and `Order.metafield` fields, but V91's actual exact-order query also depends on the arguments `transactions(first:10)` and `metafield(namespace:"whop_sync",key:"payment_id")`.

V93 extends the isolated V89 readback metadata query to select `fields{name args{name}}`, then fails closed unless `transactions.first`, `metafield.namespace`, and `metafield.key` exist. Missing fields or arguments set `all_readback_fields_verified:false` and `manual_review_required:true`.

This is still **read-only Shopify Admin GraphQL schema introspection**, not a live exact-order query or permission to create orders. Tokens stay server-side, and responses do not contain customer records. The isolated V89+ code is not yet deployed; CI uses deterministic mock GraphQL responses only.
