import test from 'node:test';
import assert from 'node:assert/strict';
import {v38IssueQuoteProof} from '../v38-shopify-quote-proof.js';
import {v42PersistVerifiedCheckout} from '../v42-persist-checkout.js';
import {V26_CLIENT_SCRIPT} from '../v26-client.js';
const secret='v42-snapshot-signature-test-secret-12345678901234';
const now=1800000000000;
const shopId='gid://shopify/Shop/123456';
async function fixture(){
 const fields={
  secret,now,storeId:'store_01',whopProfileId:'whop_01',
  whopAccountId:'biz_ukZR6ReoaEcKAE',
  whopProductId:'prod_MLz3uYzYkWZ3w',
  planId:'plan_qPTerllrdvJsJ',
  cart:{items:[{variantId:'123',quantity:2}]},
  form:{email:'private-user@example.com',firstName:'Test',lastName:'Buyer',
   address1:'Private Road 99',city:'San Francisco',provinceCode:'CA',zip:'94110',
   discountCode:'CARTSALE',shippingHandles:['ship-one']},
  quote:{ready:true,total_estimated:false,shipping_complete:true,
   currency:'USD',total_cents:100,discount:{status:'applied'},
   shipping_groups:[{group_index:0,selected_handle:'ship-one'}]}
 };
 const proof=await v38IssueQuoteProof(fields);
 return {
  signingSecret:secret,proof,storeId:fields.storeId,
  store:{enabled:true,domain:'test-example.myshopify.com',
   client_id:'test-client',client_secret:'test-client-secret'},
  whopProfileId:fields.whopProfileId,whopAccountId:fields.whopAccountId,
  whopProductId:fields.whopProductId,planId:fields.planId,
  cart:fields.cart,form:fields.form,quote:fields.quote,now
 };
}
function mockShopify({rejectWrite=false}={}){
 const calls=[], requestFetch=async (url,request)=>{
  const body=JSON.parse(request.body||'{}');
  calls.push({url,body,method:request.method});
  if(url.endsWith('/admin/oauth/access_token')){
    assert.equal(body.grant_type,'client_credentials');
    return {ok:true,json:async()=>({access_token:'mock-shopify-admin-token'})};
  }
  if(body.query?.includes('query { shop { id } }'))
    return {ok:true,json:async()=>({data:{shop:{id:shopId}}})};
  if(body.query?.includes('metafieldsSet')){
    assert.equal(body.variables.m[0].compareDigest,null);
    const value=body.variables.m[0].value;
    for(const pii of ['private-user@example.com','Private Road 99','CARTSALE'])
      assert.equal(value.includes(pii),false);
    return {ok:true,json:async()=>({data:{metafieldsSet:{
      metafields:rejectWrite?[]:[{compareDigest:'new-digest'}],
      userErrors:rejectWrite?[{code:'STALE_OBJECT',message:'Exists'}]:[]
    }}})};
  }
  throw Error('Unexpected request');
 };
 return {requestFetch,calls};
}
test('matching signed quote and final address are encrypted before Shopify CAS save',async()=>{
 const x=await fixture(),mock=mockShopify();
 const r=await v42PersistVerifiedCheckout({...x,requestFetch:mock.requestFetch});
 assert.equal(r.persisted,true);
 assert.equal(r.encrypted_pii_only,true);
 assert.equal(r.order_creation_allowed,false);
 assert.equal(r.automatic_order_sync,false);
 assert.equal(mock.calls.length,3);
});
for(const [name,change] of [
 ['shipping address',x=>x.form.address1='Wrong new address'],
 ['cart quantity',x=>x.cart.items[0].quantity=3],
 ['shipping selection',x=>x.form.shippingHandles=['other-shipping']],
 ['checkout amount',x=>x.quote.total_cents=999],
 ['discount',x=>x.form.discountCode='OTHER'],
 ['plan',x=>x.planId='plan_other'],
 ['merchant',x=>x.whopAccountId='biz_wrong'],
 ['checkout ID',x=>x.proof.checkout_id='00000000-0000-4000-8000-000000000000']
]){
 test('rejects changed '+name+' before any Shopify write',async()=>{
  const x=await fixture();change(x);
  let calls=0;
  const r=await v42PersistVerifiedCheckout({...x,requestFetch:async()=>{calls++;}});
  assert.equal(r.persisted,false);
  assert.equal(calls,0);
  assert.equal(r.order_creation_allowed,false);
 });
}
test('missing signing configuration fails before Shopify network',async()=>{
 const x=await fixture();x.signingSecret='short';let calls=0;
 const r=await v42PersistVerifiedCheckout({...x,requestFetch:async()=>{calls++;}});
 assert.equal(r.persisted,false);
 assert.equal(calls,0);
});
test('Shopify CAS conflict prevents checkout from being enabled',async()=>{
 const x=await fixture(),mock=mockShopify({rejectWrite:true});
 const r=await v42PersistVerifiedCheckout({...x,requestFetch:mock.requestFetch});
 assert.equal(r.persisted,false);
 assert.equal(r.reason,'shopify_compare_digest_create_rejected');
});
test('expired quote proof cannot persist',async()=>{
 const x=await fixture();x.now=now+900001;
 let calls=0;
 const r=await v42PersistVerifiedCheckout({...x,requestFetch:async()=>{calls++}});
 assert.equal(r.persisted,false);
 assert.equal(calls,0);
});
test('client requires requested+verified Elements trial and never falls back if proof absent',()=>{
 const js=V26_CLIENT_SCRIPT;
 assert.match(js,/if\(elementsRequested && !elementsTrial\)/);
 assert.match(js,/signed Shopify quote unavailable or invalid/);
 assert.match(js,/metadata:\{shopify_checkout_reference:reference\}/);
});
