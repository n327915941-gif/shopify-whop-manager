import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {v38IssueQuoteProof} from '../v38-shopify-quote-proof.js';
import {v76AdminDiscoverOrder} from '../v76-admin-order-discovery.js';
const now=1800000000000,secret='v76-admin-order-audit-secret-12345678901234567890';
const checkoutId='6e6b0e79-6b11-4716-9d81-fccde30ab7a9';
const paymentId='pay_V76Admin';
const orderId='gid://shopify/Order/7001';
async function fixture(){
 const p=await v38IssueQuoteProof({
  secret,now,id:checkoutId,storeId:'store_01',whopProfileId:'whop_01',
  whopAccountId:'biz_V76',whopProductId:'prod_V76',planId:'plan_V76',
  cart:{items:[{variantId:'123',quantity:1}]},
  form:{email:'hidden@example.invalid',lastName:'Buyer',address1:'Hidden Road',
   city:'Seattle',provinceCode:'WA',zip:'98101'},
  quote:{ready:true,total_estimated:false,shipping_complete:true,
   total_cents:1250,currency:'USD',discount:{status:'none'},shipping_groups:[]}
 });
 const calls=[];
 const requestFetch=async(url,opts)=>{
  calls.push({url,opts});
  if(url.endsWith('/admin/oauth/access_token'))
   return {ok:true,json:async()=>({access_token:'private_token'})};
  const q=JSON.parse(opts.body).query;
  if(q.includes('orders(first:'))
   return {ok:true,json:async()=>({data:{
    orders:{pageInfo:{hasNextPage:false,endCursor:null},
     nodes:[{id:orderId,payment:{value:paymentId},checkout:{value:checkoutId}}]}
   }})};
  if(q.includes('node(id:$id)'))
   return {ok:true,json:async()=>({data:{node:{
    id:orderId,displayFinancialStatus:'PAID',currencyCode:'USD',
    currentTotalPriceSet:{shopMoney:{amount:'12.50',currencyCode:'USD'}},
    payment:{value:paymentId},checkout:{value:checkoutId}
   }}})};
  throw Error('unexpected Shopify request');
 };
 return {secret,reference:p.reference,paymentId,now:now+30000,
  audit:{payment_identity_verified:true,quote_signature_verified:true,
   metadata_reference_matched:true,payment_id:paymentId,
   quoted_cents:1250,store_id:'store_01'},
  stores:{store_01:{enabled:true,domain:'test.myshopify.com',
   client_id:'id',client_secret:'secret'}},
  requestFetch,calls};
}
test('admin can discover and independently verify existing Shopify order without writes',async()=>{
 const f=await fixture(),r=await v76AdminDiscoverOrder(f);
 assert.equal(r.verified,true);
 assert.equal(r.state,'MATCHED_ORDER');
 assert.equal(r.matched_order_id,orderId);
 assert.equal(r.automatic_retry_allowed,false);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.manual_review_required,true);
 assert.equal(f.calls.length,3);
 assert.equal(f.calls.some(x=>x.opts.body?.includes('mutation(')),false);
 assert.equal(JSON.stringify(r).includes('private_token'),false);
});
test('unverified Whop payment or tampered signed reference blocks Shopify access',async()=>{
 const f=await fixture();f.audit.payment_identity_verified=false;
 const out=await v76AdminDiscoverOrder(f);
 assert.equal(out.verified,false);assert.equal(f.calls.length,0);
 const g=await fixture();g.reference+='tampered';
 const blocked=await v76AdminDiscoverOrder(g);
 assert.equal(blocked.verified,false);assert.equal(g.calls.length,0);
});
test('optional discovery is only triggered by admin opt-in',()=>{
 const s=fs.readFileSync(new URL('../worker.js',import.meta.url),'utf8');
 assert.ok(s.includes('body.discover_shopify_order===true'));
 assert.ok(s.includes('shopify_order_discovery:discovered'));
 assert.ok(s.includes("if(!await authorized(req,env))return reply({error:'Unauthorized'},401)"));
});
