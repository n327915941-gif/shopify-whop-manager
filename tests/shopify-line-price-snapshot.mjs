import assert from 'node:assert/strict';
import {snapshotShopifyCartLinePrices as snapshot} from '../shopify-line-price-snapshot.js';
const requested=[{variantId:'123',quantity:2},{variantId:'456',quantity:1}];
const cart={lines:{edges:[
 {node:{quantity:2,merchandise:{id:'gid://shopify/ProductVariant/123'},
   cost:{amountPerQuantity:{amount:'20.00',currencyCode:'USD'},
     subtotalAmount:{amount:'40.00',currencyCode:'USD'}}}},
 {node:{quantity:1,merchandise:{id:'gid://shopify/ProductVariant/456'},
   cost:{amountPerQuantity:{amount:'16.99',currencyCode:'USD'},
     subtotalAmount:{amount:'16.99',currencyCode:'USD'}}}}
]}};
const result=snapshot(cart,requested,5699);
assert.ok(result);
assert.equal(result.items.length,2);
assert.equal(result.items[0].unit_price_cents,2000);
assert.equal(result.items[1].unit_price_cents,1699);
assert.equal(result.subtotal_cents,5699);
assert.equal(snapshot(cart,requested,5700),null);
assert.equal(snapshot(cart,[{variantId:'123',quantity:1},requested[1]],5699),null);
assert.equal(snapshot(cart,requested,-1),null);
const different=structuredClone(cart);
different.lines.edges[0].node.cost.subtotalAmount.amount='39.99';
assert.equal(snapshot(different,requested,5699),null);
const missing=structuredClone(cart);delete missing.lines.edges[0].node.cost;
assert.equal(snapshot(missing,requested,5699),null);
const currency=structuredClone(cart);
currency.lines.edges[1].node.cost.amountPerQuantity.currencyCode='CAD';
assert.equal(snapshot(currency,requested,5699),null);
const duplicated=structuredClone(cart);
duplicated.lines.edges[1].node.merchandise.id='gid://shopify/ProductVariant/123';
assert.equal(snapshot(duplicated,requested,5699),null);
console.log('PASS per-line Shopify unit price evidence checks IDs, quantity, currency, subtotal and duplicates');
