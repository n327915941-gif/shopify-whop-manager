import test from 'node:test';
import assert from 'node:assert/strict';
import {v38IssueQuoteProof,v38VerifyQuoteProof} from '../v38-shopify-quote-proof.js';
import {v41SealSnapshot,v41UnsealSnapshot} from '../v41-shopify-snapshot.js';
import {v39PaymentAudit} from '../v39-payment-audit.js';
import {v43PaymentSnapshotAudit} from '../v43-payment-snapshot-audit.js';
const now=Date.parse('2026-11-26T15:00:00.000Z');
const issued=now-2*3600000,secret='v50-historical-test-secret-12345678901234567890';
const shopId='gid://shopify/Shop/123',checkout='6e6b0e79-6b11-4716-9d81-fccde30ab7a9';
async function fixture(){
 const params={
   secret,now:issued,id:checkout,storeId:'store_01',whopProfileId:'whop_01',
   whopAccountId:'biz_ukZR6ReoaEcKAE',whopProductId:'prod_MLz3uYzYkWZ3w',
   planId:'plan_qPTerllrdvJsJ',
   cart:{items:[{variantId:'1001',quantity:1}]},
   form:{email:'private@example.com',lastName:'Buyer',
     address1:'123 Secret Street',city:'Los Angeles',provinceCode:'CA',zip:'90001'},
   quote:{ready:true,total_estimated:false,shipping_complete:true,currency:'USD',
     total_cents:100,discount:{status:'none'},shipping_groups:[]}
 };
 const proof=await v38IssueQuoteProof(params);
 const snapshot={checkout_id:proof.checkout_id,store_id:params.storeId,
   reference:proof.reference,cart:params.cart,form:params.form,quote:params.quote,
   issued_at:issued,expires_at:issued+900000};
 const sealed=await v41SealSnapshot({secret,shopId,snapshot,now:issued});
 const payment={
   id:'pay_V50test',account_id:params.whopAccountId,
   variant_id:params.planId,product_id:params.whopProductId,
   status:'paid',substatus:'succeeded',total:{amount:'1.00',currency:'usd'},
   created_at:new Date(issued+60000).toISOString(),
   paid_at:new Date(issued+120000).toISOString(),
   metadata:{shopify_checkout_reference:proof.reference}
 };
 const requestFetch=async(url,opts)=>{
   if(url.includes('api.whop.com'))return {ok:true,json:async()=>payment};
   if(url.endsWith('/admin/oauth/access_token'))
     return {ok:true,json:async()=>({access_token:'mock-admin-token'})};
   if(url.endsWith('/graphql.json')){
     const data=JSON.parse(opts.body);
     if(data.query.includes('whop_sync'))return {ok:true,json:async()=>({data:{
       shop:{id:shopId,currencyCode:'USD',metafield:null},orders:{nodes:[]}
     }})};
     if(data.query.includes('query{shop{id}}'))return {ok:true,json:async()=>({data:{shop:{id:shopId}}})};
     if(data.query.includes('whop_checkout'))return {ok:true,json:async()=>({data:{
       shop:{id:shopId,metafield:{value:sealed.value,compareDigest:'digest'}}
     }})};
   }
   throw Error('Unexpected upstream '+url);
 };
 const args={secret,reference:proof.reference,paymentId:payment.id,
   now,requestFetch,
   stores:{store_01:{enabled:true,whop_profile:'whop_01',
     domain:'test.myshopify.com',client_id:'id',client_secret:'secret'}},
   whops:{whop_01:{enabled:true,api_key:'whop-test-key',
     account_id:params.whopAccountId,product_id:params.whopProductId}}
 };
 return {args,proof,sealed,payment};
}
test('old quote is denied for checkout but verified for bounded historical audit',async()=>{
 const f=await fixture();
 assert.equal((await v38VerifyQuoteProof({secret,reference:f.proof.reference,now})).verified,false);
 const historical=await v38VerifyQuoteProof({secret,reference:f.proof.reference,now,
   purpose:'historical_audit'});
 assert.equal(historical.verified,true);
 assert.equal(historical.issued_at,issued);
 assert.equal(historical.new_checkout_allowed,false);
 assert.equal(historical.order_creation_allowed,false);
});
test('historical paid receipt may recover expired encrypted Shopify snapshot privately',async()=>{
 const f=await fixture();
 const r=await v43PaymentSnapshotAudit({...f.args,historicalAudit:true});
 assert.equal(r.payment_identity_verified,true);
 assert.equal(r.payment_time_window_verified,true);
 assert.equal(r.checkout_snapshot_verified,true);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.automatic_order_sync,false);
 assert.equal(JSON.stringify(r).includes('private@example.com'),false);
 assert.equal(JSON.stringify(r).includes('123 Secret Street'),false);
 assert.deepEqual(r.blockers,['safe_order_recovery_not_implemented']);
});
test('default non-historical audit still rejects expired reference',async()=>{
 const f=await fixture();
 const r=await v43PaymentSnapshotAudit(f.args);
 assert.equal(r.checkout_snapshot_verified,false);
 assert.ok(r.blockers.includes('signed_shopify_quote_invalid'));
});
test('historical audit blocks payment beyond original 15-minute window',async()=>{
 const f=await fixture();
 f.payment.paid_at=new Date(issued+960000).toISOString();
 const r=await v39PaymentAudit({...f.args,historicalAudit:true});
 assert.equal(r.payment_identity_verified,false);
 assert.ok(r.blockers.includes('whop_payment_time_window_invalid'));
 assert.equal(r.order_creation_allowed,false);
});
test('historical audit blocks missing Whop paid_at',async()=>{
 const f=await fixture();
 delete f.payment.paid_at;
 const r=await v43PaymentSnapshotAudit({...f.args,historicalAudit:true});
 assert.equal(r.checkout_snapshot_verified,false);
 assert.ok(r.blockers.includes('whop_payment_time_window_invalid'));
});
test('expired ciphertext still rejects tampering and wrong owner',async()=>{
 const f=await fixture();
 assert.equal((await v41UnsealSnapshot({secret,shopId,checkoutId:checkout,
   record:f.sealed.value,now,allowExpired:true})).ok,true);
 assert.equal((await v41UnsealSnapshot({secret,shopId:'gid://shopify/Shop/55',checkoutId:checkout,
   record:f.sealed.value,now,allowExpired:true})).ok,false);
 const broken=JSON.parse(f.sealed.value);
 broken.ciphertext=broken.ciphertext.slice(0,-1)+(broken.ciphertext.endsWith('A')?'B':'A');
 assert.equal((await v41UnsealSnapshot({secret,shopId,checkoutId:checkout,
   record:JSON.stringify(broken),now,allowExpired:true})).ok,false);
});
