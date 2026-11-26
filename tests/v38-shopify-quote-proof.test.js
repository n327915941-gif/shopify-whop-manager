import test from 'node:test';
import assert from 'node:assert/strict';
import {v38IssueQuoteProof,v38VerifyQuoteProof} from '../v38-shopify-quote-proof.js';
const secret='v38-test-only-signing-key-12345678901234567890';
const now=1800000000000;
const input=()=>({
 secret,now,storeId:'store_01',whopProfileId:'whop_01',
 whopAccountId:'biz_ukZR6ReoaEcKAE',
 whopProductId:'prod_MLz3uYzYkWZ3w',
 planId:'plan_qPTerllrdvJsJ',
 cart:{items:[{variantId:'123',quantity:2},{variantId:'111',quantity:1}]},
 form:{email:'private-user@example.com',firstName:'Test',
  lastName:'Buyer',address1:'Secret Address 123',address2:'',
  city:'San Francisco',provinceCode:'CA',zip:'94110',
  phone:'555-0100',discountCode:'TEST',shippingHandles:['ship-one']},
 quote:{ready:true,shipping_complete:true,total_estimated:false,
  currency:'USD',total_cents:100,discount:{status:'applied'},
  shipping_groups:[{group_index:0,selected_handle:'ship-one'}]}
});
test('signed Shopify quote verifies and exposes no PII',async()=>{
 const p=await v38IssueQuoteProof(input());
 assert.equal(p.order_creation_allowed,false);
 assert.equal(p.automatic_order_sync,false);
 assert.equal(p.database_required,false);
 const check=await v38VerifyQuoteProof({secret,reference:p.reference,now,storeId:'store_01',expectedCents:100});
 assert.equal(check.verified,true);
 assert.equal(check.order_creation_allowed,false);
 assert.equal(check.total_cents,100);
 for(const word of ['private-user@example.com','Secret Address 123','555-0100','TEST']){
   assert.equal(p.reference.includes(word),false);
   assert.equal(Buffer.from(p.reference.split('.')[0],'base64url').toString().includes(word),false);
   assert.equal(JSON.stringify(check).includes(word),false);
 }
});
test('distinct checkouts do not reuse reference IDs',async()=>{
 const a=await v38IssueQuoteProof(input()),b=await v38IssueQuoteProof(input());
 assert.notEqual(a.reference,b.reference);
 assert.notEqual(a.checkout_id,b.checkout_id);
});
test('cart order permutations hash to the same cart, address changes do not alter cart hash',async()=>{
 const a=await v38IssueQuoteProof(input());
 const x=input();x.cart.items.reverse();x.form.address1='Different Address';
 const b=await v38IssueQuoteProof(x);
 assert.equal(a.cart_digest,b.cart_digest);
 assert.notEqual(a.details_digest,b.details_digest);
});
test('quote amount and shipping changes alter the delivery proof digest',async()=>{
 const a=await v38IssueQuoteProof(input());
 const x=input();x.quote.total_cents=200;
 const b=await v38IssueQuoteProof(x);
 assert.notEqual(a.details_digest,b.details_digest);
});
for(const [name,mutate] of [
 ['estimated quote',x=>x.quote.total_estimated=true],
 ['incomplete shipping',x=>x.quote.shipping_complete=false],
 ['invalid discount',x=>x.quote.discount.status='invalid_or_inapplicable'],
 ['zero total',x=>x.quote.total_cents=0],
 ['wrong currency',x=>x.quote.currency='EUR'],
 ['wrong plan format',x=>x.planId='bad'],
 ['missing email',x=>x.form.email=''],
 ['missing delivery line',x=>x.form.address1=''],
 ['invalid variant',x=>x.cart.items[0].variantId='evil'],
 ['too many units',x=>x.cart.items[0].quantity=100],
]){
 test('never signs '+name,async()=>{
  const x=input();mutate(x);
  await assert.rejects(v38IssueQuoteProof(x));
 });
}
test('tampering, wrong secret/store/plan/amount and expiry all fail',async()=>{
 const p=await v38IssueQuoteProof(input());
 const [body,sig]=p.reference.split('.');
 const claims=JSON.parse(Buffer.from(body,'base64url').toString());
 claims.total_cents=999;
 const forged=Buffer.from(JSON.stringify(claims)).toString('base64url')+'.'+sig;
 const failures=[
  {secret,reference:forged,now},
  {secret:'wrong-secret-123456789012345678901234',reference:p.reference,now},
  {secret,reference:p.reference,now,storeId:'another_store'},
  {secret,reference:p.reference,now,planId:'plan_wrong'},
  {secret,reference:p.reference,now,expectedCents:101},
  {secret,reference:p.reference,now:now+900001},
  {secret,reference:'malformed',now}
 ];
 for(const args of failures)
  assert.equal((await v38VerifyQuoteProof(args)).verified,false);
});
