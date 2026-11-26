import test from 'node:test';
import assert from 'node:assert/strict';
import {assessCreatedOrder,assessFinalLock} from '../v33-import-safety.js';

const order=(amount='20.00',currency='USD')=>({
  id:'gid://shopify/Order/12345',name:'#1001',
  totalPriceSet:{shopMoney:{amount,currencyCode:currency}}
});
test('confirmed order and exactly matching total qualify for final CAS only',()=>{
  const r=assessCreatedOrder(order(),'20.00','USD');
  assert.equal(r.confirmed,true);
  assert.equal(r.amount_match,true);
  assert.equal(r.manual_reconciliation_required,false);
  assert.equal(r.order_id,'gid://shopify/Order/12345');
});
for(const [label,o] of [
  ['wrong total',order('19.99')],
  ['wrong currency',order('20.00','EUR')],
  ['missing amount',{id:'gid://shopify/Order/12345'}],
  ['malformed amount',order('NaN')],
  ['missing order',null],
  ['non-order GID',{...order(),id:'gid://shopify/DraftOrder/12345'}]
]){
  test('ambiguous post-create '+label+' requires manual reconciliation',()=>{
    const r=assessCreatedOrder(o,'20.00','USD');
    assert.equal(r.manual_reconciliation_required,true);
    assert.equal(r.amount_match,false);
  });
}
test('JPY amounts compared in zero-decimal minor units',()=>{
  assert.equal(assessCreatedOrder(order('500','JPY'),'500','JPY').amount_match,true);
  assert.equal(assessCreatedOrder(order('500.00','JPY'),'500','JPY').amount_match,false);
});
test('lock only finalized with exactly one matching stored order ID and no userErrors',()=>{
  const success={metafieldsSet:{
    metafields:[{id:'gid://shopify/Metafield/1',value:'gid://shopify/Order/12345'}],
    userErrors:[]
  }};
  const r=assessFinalLock(success,'gid://shopify/Order/12345');
  assert.equal(r.lock_finalized,true);
  assert.equal(r.manual_reconciliation_required,false);
  assert.equal(r.retry_automatically,false);
});
for(const [label,m] of [
  ['no response',null],
  ['GraphQL user error',{metafieldsSet:{metafields:[],userErrors:[{code:'STALE_OBJECT'}]}}],
  ['wrong value',{metafieldsSet:{metafields:[{value:'gid://shopify/Order/999'}],userErrors:[]}}],
  ['missing error array',{metafieldsSet:{metafields:[{value:'gid://shopify/Order/12345'}]}}],
  ['multiple fields',{metafieldsSet:{metafields:[{value:'gid://shopify/Order/12345'},{value:'gid://shopify/Order/12345'}],userErrors:[]}}]
]){
  test('lock finalize '+label+' cannot report safe completion',()=>{
    const r=assessFinalLock(m,'gid://shopify/Order/12345');
    assert.equal(r.lock_finalized,false);
    assert.equal(r.manual_reconciliation_required,true);
    assert.equal(r.retry_automatically,false);
  });
}
