import test from 'node:test';
import assert from 'node:assert/strict';
import {v91VerifyExactPaidTransaction as verify,V91_EXACT_PAID_ORDER_QUERY} from '../sandbox/v91-exact-paid-transaction-readback.js';
const orderId='gid://shopify/Order/123';
const paymentId='pay_TestSandbox123';
const checkoutId='6e6b0e79-6b11-4716-9d81-fccde30ab7a9';
const money=amount=>({shopMoney:{amount,currencyCode:'USD'}});
const sample={id:orderId,test:true,displayFinancialStatus:'PAID',
 currencyCode:'USD',currentTotalPriceSet:money('12.50'),
 payment:{value:paymentId},checkout:{value:checkoutId},
 transactionsCount:{count:1},
 transactions:[{id:'gid://shopify/OrderTransaction/44',kind:'SALE',
 status:'SUCCESS',gateway:'Whop',test:true,amountSet:money('12.50')}]};
const args={orderId,paymentId,checkoutId,expectedCents:1250,
 environment:'sandbox',providerVerified:true};
const run=(order=sample,patch={})=>verify({...args,...patch,graphql:async(q,v)=>{
 assert.equal(q,V91_EXACT_PAID_ORDER_QUERY);
 assert.equal(q.includes('mutation'),false);
 assert.deepEqual(v,{id:orderId});
 return {node:order};
}});
test('V91 exact verified sandbox order remains manual-only',async()=>{
 const r=await run();
 assert.equal(r.state,'EXACT_TEST_ORDER_TRANSACTION_MATCH');
 assert.equal(r.verified,true);
 assert.equal(r.requires_manual_review,true);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.automatic_retry_allowed,false);
});
test('V91 mismatched status, test, payment, checkout and amount fail closed',async()=>{
 const patches=[
  {displayFinancialStatus:'PENDING'},{test:false},
  {payment:{value:'pay_Wrong123'}},{checkout:{value:'wrong'}},
  {currentTotalPriceSet:money('12.51')},{transactionsCount:{count:3}},
  {transactions:[]},{transactions:[{...sample.transactions[0],gateway:'Shopify Payments'}]},
  {transactions:[{...sample.transactions[0],kind:'CAPTURE'}]},
  {transactions:[{...sample.transactions[0],status:'FAILURE'}]},
  {transactions:[{...sample.transactions[0],test:false}]},
  {transactions:[{...sample.transactions[0],amountSet:money('12.49')}]}
 ];
 for(const patch of patches){
  const r=await run({...sample,...patch});
  assert.equal(r.verified,false);
  assert.equal(r.order_creation_allowed,false);
 }
});
test('V91 missing independent Whop sandbox verification fails before Shopify request',async()=>{
 let called=false;
 const r=await verify({...args,providerVerified:false,graphql:async()=>{called=true;}});
 assert.equal(r.state,'EVIDENCE_MISSING');assert.equal(called,false);
});
test('V91 Shopify error and missing order never authorize a retry',async()=>{
 const err=await verify({...args,graphql:async()=>{throw Error('timeout');}});
 assert.equal(err.verified,false);assert.equal(err.automatic_retry_allowed,false);
 assert.equal((await run(null)).state,'ORDER_UNKNOWN');
});
test('V91 responses never leak payment identifier or buyer data',async()=>{
 const r=await run({...sample,email:'private@example.invalid'});
 assert.equal(JSON.stringify(r).includes(paymentId),false);
 assert.equal(JSON.stringify(r).includes('private@example.invalid'),false);
});
