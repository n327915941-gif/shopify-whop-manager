import assert from 'node:assert/strict';
import {validateExpressSession} from '../production-express-session-preflight.js';
const hash='a'.repeat(64),intentId='ci_'+hash.slice(0,56);
const profile={sandbox:false,enabled:true,account_id:'biz_ABC',product_id:'prod_ABC'};
const store={enabled:true,whop_profile:'profile1'};
const record={environment:'production',store:'store1',profile:'profile1',account_id:profile.account_id,product_id:profile.product_id,quote_hash:hash,state:'variant_created',expires_at:2000,variant_id:'plan_ABC',currency:'USD',total_cents:1720,variant_amount_cents:1720,subtotal_cents:1500,shipping_cents:200,tax_cents:20,discount_cents:0};
const args={record,intentId,storeId:'store1',store,profile,now:1000};
assert.deepEqual(validateExpressSession(args),{ok:true,intent_id:intentId,plan_id:'plan_ABC',amount_cents:1720,currency:'USD'});
for(const [patch,reason] of [
  [{environment:'sandbox'},'EXPRESS_BINDING_INVALID'],
  [{account_id:'biz_OTHER'},'EXPRESS_BINDING_INVALID'],
  [{product_id:'prod_OTHER'},'EXPRESS_BINDING_INVALID'],
  [{quote_hash:'b'.repeat(64)},'EXPRESS_QUOTE_INVALID'],
  [{state:'payment_confirmation_submitted'},'EXPRESS_INTENT_UNAVAILABLE'],
  [{state:'order_created'},'EXPRESS_INTENT_UNAVAILABLE'],
  [{expires_at:1000},'EXPRESS_INTENT_UNAVAILABLE'],
  [{variant_amount_cents:1},'EXPRESS_AMOUNT_INVALID'],
  [{currency:'EUR'},'EXPRESS_AMOUNT_INVALID'],
  [{shipping_cents:0},'EXPRESS_AMOUNT_MISMATCH'],
  [{discount_cents:-1},'EXPRESS_AMOUNT_MISMATCH']
])assert.deepEqual(validateExpressSession({...args,record:{...record,...patch}}),{ok:false,reason});
assert.equal(validateExpressSession({...args,profile:{...profile,enabled:false}}).ok,false);
assert.equal(validateExpressSession({...args,store:{...store,enabled:false}}).ok,false);
console.log('Express session preflight checks passed');

import {expressClaimRecord,verifyExpressPlan} from '../production-express-session.js';
const claimed=expressClaimRecord(record,1000);
assert.equal(claimed.state,'express_checkout_claimed');
assert.equal(claimed.payment_channel,'whop_express');
assert.equal(expressClaimRecord(claimed,1001),null);
assert.equal(expressClaimRecord({...record,state:'payment_confirmation_preparing'},1000),null);
assert.equal(validateExpressSession({...args,record:claimed}).ok,false);
const plan={id:record.variant_id,account:{id:profile.account_id},product:{id:profile.product_id},
 currency:'usd',billing_type:'one_time',initial_price:'17.20',release_method:'buy_now',visibility:'hidden',unlimited_stock:false,stock:1,allow_multiple_quantity:false,
 metadata:{shopify_checkout_environment:'production',shopify_intent_id:intentId,shopify_store_id:'store1',
 shopify_quote_digest:hash,shopify_total_cents:'1720',shopify_currency:'USD'}};
assert.equal(verifyExpressPlan(plan,record,intentId,'store1',profile),true);
for(const patch of [{stock:2},{unlimited_stock:true},{allow_multiple_quantity:true},{visibility:'visible'},{initial_price:'1.00'},{sandbox:true},{account:{id:'biz_OTHER'}},{metadata:{}}])
 assert.equal(verifyExpressPlan({...plan,...patch},record,intentId,'store1',profile),false);
console.log('Express claim transition and provider plan evidence checks passed');

import {inspectCheckoutVariantPayment} from '../checkout-variant-payment-evidence.js';
const expressPayment={id:'pay_WALLET',account_id:profile.account_id,product_id:profile.product_id,
 variant_id:record.variant_id,status:'paid',substatus:'succeeded',paid_at:'1970-01-01T00:17:00Z',
 presentment_total:{amount:'17.20',currency:'USD'},presentment_refunded_amount:{amount:'0.00',currency:'USD'}};
const evidenceArgs={environment:'production',variant:plan,payment:expressPayment,record:claimed,profile,intentId,storeId:'store1',paymentId:expressPayment.id};
assert.equal(inspectCheckoutVariantPayment(evidenceArgs).ok,true);
for(const patch of [{paid_at:'1970-01-01T00:10:00Z'},{status:'open'},{variant_id:'plan_OTHER'},{account_id:'biz_OTHER'}])
 assert.equal(inspectCheckoutVariantPayment({...evidenceArgs,payment:{...expressPayment,...patch}}).ok,false);
assert.equal(inspectCheckoutVariantPayment({...evidenceArgs,record:{...claimed,payment_channel:'card'}}).ok,false);
assert.equal(inspectCheckoutVariantPayment({...evidenceArgs,variant:{...plan,stock:2}}).ok,false);
console.log('Express receipt correlation checks passed');

import {selectedExpressMethods} from '../production-express-policy.js';
const policy=(enabled,disabled=[],defaults=false)=>({enabled,disabled,include_platform_defaults:defaults});
assert.deepEqual(selectedExpressMethods(policy(['card','apple_pay','google_pay'])),['google_pay']);
assert.deepEqual(selectedExpressMethods(policy(['google_pay'])),['google_pay']);
assert.deepEqual(selectedExpressMethods(policy(['apple_pay'])),[]);
assert.deepEqual(selectedExpressMethods(policy(['card'],[],true)),[]);
assert.deepEqual(selectedExpressMethods(policy(['apple_pay','google_pay'],['apple_pay'])),['google_pay']);
assert.deepEqual(selectedExpressMethods(null),[]);
assert.deepEqual(selectedExpressMethods({enabled:['apple_pay']}),[]);
console.log('Explicit template wallet opt-in checks passed');

import {refreshUnusedProductionVariantPolicy} from '../sandbox-variant-create.js';
const refreshRecord={...record,v:2,items:[{variantId:'123',quantity:1}],expires_at:Math.floor(Date.now()/1000)+900};
const refreshProfile={...profile,api_key:'mock-key',template_product_id:'prod_Template',template_plan_id:'plan_Template'};
const refreshStore={...store,domain:'example.myshopify.com',client_id:'mock',client_secret:'mock'};
const newPolicy=policy(['card','google_pay']),oldPolicy=policy(['card']);
async function simulateRefresh(mode){
  let current=mode==='unchanged'?newPolicy:oldPolicy;
  let patches=0,writes=[],digest='initial';
  const input={storeId:'store1',store:refreshStore,profile:refreshProfile,intentId,
    record:mode==='claimed'?{...refreshRecord,state:'express_checkout_claimed'}:refreshRecord,
    ownerId:'gid://shopify/Shop/1',digest};
  const mock=async(url,opts)=>{
    if(url.endsWith('/variants/plan_Template'))return Response.json({...plan,id:'plan_Template',
      product:{id:'prod_Template'},payment_method_configuration:newPolicy});
    if(url.endsWith('/variants/'+record.variant_id)){
      if(opts.method==='PATCH'){
        patches++;
        assert.equal(writes.at(-1),'variant_policy_refreshing');
        assert.deepEqual(JSON.parse(opts.body),{payment_method_configuration:newPolicy});
        if(mode==='provider_rejected')return new Response('',{status:403});
        if(mode!=='readback_mismatch')current=newPolicy;
        return Response.json({id:record.variant_id});
      }
      return Response.json({...plan,initial_price_due:{amount:'17.20'},renewal_price:0,
        payment_method_configuration:current});
    }
    if(url.endsWith('/admin/oauth/access_token'))return Response.json({access_token:'mock'});
    if(url.endsWith('/graphql.json')){
      const m=JSON.parse(opts.body).variables.m[0];
      assert.equal(m.compareDigest,digest);
      const next=JSON.parse(m.value);
      assert.equal(next.variant_id,record.variant_id);
      assert.equal(next.total_cents,record.total_cents);
      if(mode==='concurrent')return Response.json({data:{metafieldsSet:{userErrors:[{code:'STALE_OBJECT'}]}}});
      writes.push(next.state);digest='digest'+writes.length;
      return Response.json({data:{metafieldsSet:{metafields:[{id:'gid://shopify/Metafield/1',compareDigest:mode==='final_digest_missing'&&next.state==='variant_created'?null:digest}],userErrors:[]}}});
    }
    throw Error('Unexpected request');
  };
  const outcome=await refreshUnusedProductionVariantPolicy(input,mock);
  return {outcome,patches,writes};
}
const refreshed=await simulateRefresh('changed');
assert.equal(refreshed.outcome.ok,true);
assert.equal(refreshed.outcome.refreshed,true);
assert.equal(refreshed.patches,1);
assert.deepEqual(refreshed.writes,['variant_policy_refreshing','variant_created']);
for(const mode of ['unchanged','claimed','concurrent','provider_rejected','readback_mismatch']){
  const x=await simulateRefresh(mode);
  assert.equal(x.outcome.ok,mode==='unchanged',mode);
  assert.equal(x.patches,['provider_rejected','readback_mismatch'].includes(mode)?1:0,mode);
  if(['provider_rejected','readback_mismatch'].includes(mode)){
    assert.equal(x.outcome.locked_for_review,true);
    assert.deepEqual(x.writes,['variant_policy_refreshing']);
  }else assert.deepEqual(x.writes,[]);
}
const uncertainRestore=await simulateRefresh('final_digest_missing');
assert.equal(uncertainRestore.outcome.ok,false);
assert.equal(uncertainRestore.outcome.reason,'PRODUCTION_TEMPLATE_REFRESH_FINAL_LOCK_UNKNOWN');
assert.equal(uncertainRestore.outcome.locked_for_review,true);
assert.equal(uncertainRestore.patches,1);
console.log('Template refresh: same plan, CAS exclusion, verified readback and fail-closed outcomes passed');

import {officialExpressWalletOptions} from '../payment-element-ui/express-wallet-options.js';
assert.deepEqual(officialExpressWalletOptions(['apple_pay','google_pay']),{applePay:'auto',googlePay:'auto',payPal:'never'});
assert.deepEqual(officialExpressWalletOptions(['google_pay']),{applePay:'never',googlePay:'auto',payPal:'never'});
assert.deepEqual(officialExpressWalletOptions(['apple_pay']),{applePay:'auto',googlePay:'never',payPal:'never'});
for(const invalid of [[],null,undefined,['card'],['paypal_express'],['google_pay','google_pay'],['apple_pay','card']])
  assert.equal(officialExpressWalletOptions(invalid),null);
console.log('Official express SDK wallet filters match template selections');

import {prepareWalletTokenRequest} from '../payment-element-ui/wallet-token-request.js';
let opened=0,resolveWallet;
const walletArgs={accountId:'biz_Test',amountCents:1720,intentId:'ci_'+'a'.repeat(56),methods:['apple_pay','google_pay'],
 create:options=>{
   assert.equal(options.amount,1720);
   assert.deepEqual(options.paymentMethodConfiguration,{enabled:['card','apple_pay','google_pay'],disabled:[],include_platform_defaults:false});
   return {canMakePayment:async({types})=>{assert.deepEqual(types,['apple_pay','google_pay']);return {applePay:false,googlePay:true};},
     show:(type)=>{opened++;assert.equal(type,'google_pay');return new Promise(resolve=>{resolveWallet=resolve;});}};
 }};
const wallet=await prepareWalletTokenRequest(walletArgs);
assert.deepEqual(wallet.available,['google_pay']);
await assert.rejects(wallet.tokenize('apple_pay'),/WALLET_NOT_AVAILABLE/);
const pendingWallet=wallet.tokenize('google_pay');
assert.equal(opened,1,'wallet must open synchronously on activation');
await assert.rejects(wallet.tokenize('google_pay'),/WALLET_NOT_AVAILABLE/);
resolveWallet({type:'google_pay',ctok:'ctok_Test'});
assert.deepEqual(await pendingWallet,{intent_id:walletArgs.intentId,amount_cents:1720,confirmation_token:'ctok_Test'});
await assert.rejects(wallet.tokenize('google_pay'),/WALLET_NOT_AVAILABLE/);
const staleWallet=await prepareWalletTokenRequest(walletArgs);
const stalePending=staleWallet.tokenize('google_pay');
staleWallet.invalidate();resolveWallet({type:'google_pay',ctok:'ctok_Test'});
await assert.rejects(stalePending,/WALLET_TOKEN_INVALID_OR_STALE/);
console.log('Token-only wallet: availability, activation, stale quote and one-time handoff checks passed');

 // Exercise the actual parent-side token admission and request code, without network.
import {V26_CLIENT_SCRIPT as walletParentScript} from '../v26-client.js';
import {runInNewContext as runWalletParent} from 'node:vm';
const handlerStart=walletParentScript.indexOf("    const submitVerifiedToken=(plan,token,walletSource)=>{");
const handlerEnd=walletParentScript.indexOf("\n  }\n\n  function showShipping",handlerStart);
assert.ok(handlerStart>=0&&handlerEnd>handlerStart,'wallet parent bridge must exist');
const handlerSource=walletParentScript.slice(handlerStart,handlerEnd);
async function testParentWalletAdmission(){
  const walletWindow={},cardWindow={},foreignWindow={},origin='https://component.example.invalid';
  const listeners=[],posts=[],notices=[];
  const intent='ci_'+'a'.repeat(56),proof='2000000000.'+'b'.repeat(64);
  const scope={window:{addEventListener:(type,fn)=>{assert.equal(type,'message');listeners.push(fn);}},
    walletFrame:{contentWindow:walletWindow},whopFrame:{contentWindow:cardWindow},whopFrameOrigin:origin,
    productionToken:true,walletRevision:7,verifiedTokenPlan:{intent,proof,amount:1720,walletPolicy:{express_methods:['google_pay']}},
    tokenAttempted:false,tokenInFlight:false,paymentAttemptLocked:false,regionalPreparing:false,
    hideWallets(){scope.walletRevision++;},messageFrame(){},captureCart:()=>null,cartBeforePayment:null,
    clearTimeout(){},preparationTimer:null,showProgress(){},freezeBuyerFields(){},showPaymentOutcome(){},
    pollSettlement(plan){notices.push(plan.intent);},location:{href:'https://shop.example.invalid/a/checkouts'},
    URL,AbortSignal,fetch:async(url,opts)=>{posts.push({url,body:JSON.parse(opts.body)});return Response.json({ok:true,payment_id:'pay_Mock'});}};
  runWalletParent(handlerSource,scope);
  assert.equal(listeners.length,1);
  const token={kind:'shopify-whop-confirmation-token-v1',intent_id:intent,revision:7,amount_cents:1720,confirmation_token:'ctok_Mock'};
  const emit=(data=token,source=walletWindow,eventOrigin=origin)=>listeners[0]({data,source,origin:eventOrigin});
  emit(token,foreignWindow);emit(token,walletWindow,'https://wrong.example.invalid');
  emit({...token,revision:6});emit({...token,amount_cents:1719});emit({...token,intent_id:'ci_'+'c'.repeat(56)});
  assert.equal(posts.length,0,'foreign or stale wallet message must never submit');
  scope.walletRevision=8;emit();assert.equal(posts.length,0,'reset must revoke old wallet revision immediately');
  emit({...token,revision:8});emit({...token,revision:9});emit(token,cardWindow);
  assert.equal(posts.length,1,'wallet and card must share the same submit guard');
  assert.equal(posts[0].url,'/a/checkouts/proxy/production-payment-token');
  assert.deepEqual(posts[0].body,{intent_id:intent,quote_proof:proof,confirmation_token:'ctok_Mock'});
  assert.equal(scope.paymentAttemptLocked,true);
  await new Promise(resolve=>setTimeout(resolve,0));
  assert.deepEqual(notices,[intent]);
}
await testParentWalletAdmission();
console.log('Actual checkout parent wallet bridge: origin, quote revision, exact amount and shared submission guard passed');

import {v26WalletRegionalQuote} from '../v26-shopify-quote.js';
const region={country:'US',city:'Boston',state:'MA',postal_code:'02108'};
const regionalCart={items:[{variantId:'123',quantity:1}]};
const usd=n=>({amount:n,currencyCode:'USD'});
async function regionalFixture(mode,selection){
  let calls=0;
  const options=[{handle:'standard',title:'Standard',estimatedCost:usd('2.00')},{handle:'express',title:'Express',estimatedCost:usd('5.00')}];
  const cartResult=(selected='standard')=>({
    id:'gid://shopify/Cart/test',cost:{totalAmount:usd(selected==='express'?'22.00':'19.00')},
    lines:{edges:[{node:{quantity:mode==='cart_changed'?2:1,merchandise:{id:'gid://shopify/ProductVariant/123'}}}]},
    deliveryGroups:{edges:Array.from({length:mode==='multi_group'?2:1},()=>({node:{
      id:'gid://shopify/CartDeliveryGroup/1',deliveryOptions:options,selectedDeliveryOption:{handle:selected}
    }}))}
  });
  const fetcher=async(url,init)=>{
    calls++;
    const {variables}=JSON.parse(init.body);
    if(variables.input){
      assert.deepEqual(variables.input.delivery.addresses[0].address.deliveryAddress,{city:'Boston',provinceCode:'MA',zip:'02108',countryCode:'US'});
      assert.deepEqual(variables.input.buyerIdentity,{countryCode:'US'});
      return Response.json({data:{cartCreate:{cart:cartResult(),userErrors:[]}}});
    }
    assert.equal(variables.selectedDeliveryOptions[0].deliveryOptionHandle,'express');
    return Response.json({data:{cartSelectedDeliveryOptionsUpdate:{cart:cartResult('express'),userErrors:[]}}});
  };
  return {run:()=>v26WalletRegionalQuote({domain:'example.myshopify.com'},regionalCart,{...region,shipping_option:selection},fetcher),calls:()=>calls};
}
const defaultRegion=await regionalFixture('normal');
const estimated=await defaultRegion.run();
assert.equal(estimated.total_cents,1900);
assert.equal(estimated.selected_shipping_option,'standard');
assert.equal(estimated.total_estimated,true);
assert.equal(estimated.payment_reconciliation_ready,false);
assert.equal(estimated.payment_enabled,false);
const expressRegion=await regionalFixture('normal','express');
assert.equal((await expressRegion.run()).total_cents,2200);
assert.equal(expressRegion.calls(),2);
for(const mode of ['cart_changed','multi_group']){
  const x=await regionalFixture(mode);
  await assert.rejects(x.run());
}
const unknownOption=await regionalFixture('normal','unknown');
await assert.rejects(unknownOption.run(),/WALLET_SHIPPING_OPTION_UNAVAILABLE/);
await assert.rejects(v26WalletRegionalQuote({},regionalCart,{...region,postal_code:''},()=>{throw Error('must not fetch');}),/WALLET_REGION_INCOMPLETE/);
console.log('Regional wallet quote: real redacted fields, shipping option selection, no payable intent, invalid region and cart rejection');

import {prepareRegionalWalletRequest} from '../payment-element-ui/regional-wallet-request.js';
async function regionalWalletFixture(quoteRegion,timeoutMs=20000){
  let addressHandler,optionHandler,finish;
  const wallet=await prepareRegionalWalletRequest({accountId:'biz_Test',initialAmount:1700,
    methods:['google_pay'],timeoutMs,quoteRegion,create:options=>{
      assert.equal(options.requestShipping,true);
      assert.equal(options.requestPayerEmail,true);
      assert.deepEqual(options.paymentMethodConfiguration,{enabled:['card','google_pay'],disabled:[],include_platform_defaults:false});
       return {canMakePayment:async({types})=>{assert.deepEqual(types,['google_pay']);return {googlePay:true};},
        onShippingAddressChange(fn){addressHandler=fn;return ()=>{};},
        onShippingOptionChange(fn){optionHandler=fn;return ()=>{};},
        show(type){assert.equal(type,'google_pay');return new Promise(r=>{finish=r;});}};
    }});
  const event=async(fn,values)=>{
    const replies=[];await fn({...values,updateWith:v=>replies.push(v)});
    assert.equal(replies.length,1);return replies[0];
  };
  return {wallet,address:a=>event(addressHandler,{address:a}),option:id=>event(optionHandler,{option:{id}}),
    finish:(overrides={})=>finish({type:'google_pay',ctok:'ctok_RegionalMock',
      payer:{email:'buyer@example.invalid'},shipping:{address:{...region,line1:'1 Test Street'},option:{id:'express'}},...overrides})};
}
const walletEstimate=(selection='standard')=>({ok:true,currency:'USD',total_estimated:true,
  payment_reconciliation_ready:false,payment_enabled:false,total_cents:selection==='express'?2200:1900,
  shipping_options:[{id:'standard',label:'Standard',amount:200},{id:'express',label:'Express',amount:500}],
  selected_shipping_option:selection});
const rw=await regionalWalletFixture(async a=>{
  assert.equal(a.city,'Boston');assert.equal(a.line1,undefined);return walletEstimate(a.shipping_option||'standard');
});
const candidatePending=rw.wallet.collect('google_pay');
assert.equal((await rw.address({...region,line1:'must not be transmitted'})).amount,1900);
assert.equal((await rw.option('express')).amount,2200);
rw.finish();
const candidate=await candidatePending;
assert.equal(candidate.requires_final_quote,true);
assert.equal(candidate.authorized_estimate_cents,2200);
assert.equal(candidate.shipping_option,'express');
assert.equal(candidate.confirmation_token,'ctok_RegionalMock');
assert.equal(candidate.intent_id,undefined,'regional candidate must not enter signed payment handler');
const rwNoQuote=await regionalWalletFixture(async()=>walletEstimate());
const noQuote=rwNoQuote.wallet.collect('google_pay');rwNoQuote.finish();
await assert.rejects(noQuote,/WALLET_CANDIDATE_UNVERIFIED/);
const rwTimeout=await regionalWalletFixture(()=>new Promise(()=>{}),5);
const timeoutPending=rwTimeout.wallet.collect('google_pay');
assert.equal((await rwTimeout.address(region)).errors[0].code,'shipping_address_unserviceable');
rwTimeout.finish();await assert.rejects(timeoutPending,/WALLET_CANDIDATE_UNVERIFIED/);
const rwInvalid=await regionalWalletFixture(async()=>walletEstimate());
const invalidPending=rwInvalid.wallet.collect('google_pay');
await rwInvalid.address(region);
assert.equal((await rwInvalid.address({...region,postal_code:''})).errors[0].code,'shipping_address_unserviceable');
assert.equal((await rwInvalid.option('standard')).errors[0].code,'shipping_option_invalid');
rwInvalid.finish();await assert.rejects(invalidPending,/WALLET_CANDIDATE_UNVERIFIED/);
const rwMismatch=await regionalWalletFixture(async a=>walletEstimate(a.shipping_option||'standard'));
const mismatchPending=rwMismatch.wallet.collect('google_pay');
await rwMismatch.address(region);await rwMismatch.option('express');
rwMismatch.finish({shipping:{address:{...region,postal_code:'02109',line1:'1 Test Street'},option:{id:'express'}}});
await assert.rejects(mismatchPending,/WALLET_FINAL_ADDRESS_CHANGED/);
console.log('Regional wallet callbacks: amount updates, single reply, rejected timeout/invalid address, full-address match and no payable intent passed');

import {validateRegionalWalletFinalQuote} from '../production-express-policy.js';
const finalWalletQuote={currency:'USD',ready:true,payment_reconciliation_ready:true,total_estimated:false,
  quote_blockers:[],total_cents:2200,shipping_groups:[{selected_handle:'express'}]};
const finalWalletForm={wallet_type:'google_pay',wallet_amount_cents:2200,shippingHandles:['express']};
const finalWalletArgs={quote:finalWalletQuote,form:finalWalletForm,methods:['google_pay']};
assert.deepEqual(validateRegionalWalletFinalQuote(finalWalletArgs),{ok:true,amount_cents:2200});
for(const [patch,reason] of [
  [{total_estimated:true},'WALLET_FINAL_QUOTE_UNVERIFIED'],
  [{quote_blockers:['TAX_UNVERIFIED']},'WALLET_FINAL_QUOTE_UNVERIFIED'],
  [{total_cents:2201},'WALLET_FINAL_AMOUNT_CHANGED'],
  [{shipping_groups:[{selected_handle:'standard'}]},'WALLET_FINAL_SHIPPING_CHANGED']
])assert.equal(validateRegionalWalletFinalQuote({...finalWalletArgs,quote:{...finalWalletQuote,...patch}}).reason,reason);
assert.equal(validateRegionalWalletFinalQuote({...finalWalletArgs,methods:[]}).reason,'WALLET_METHOD_NO_LONGER_SELECTED');
assert.equal(validateRegionalWalletFinalQuote({...finalWalletArgs,form:{...finalWalletForm,wallet_type:'apple_pay'},methods:['apple_pay','google_pay']}).reason,'WALLET_METHOD_NO_LONGER_SELECTED');
console.log('Regional final quote rejects changed tax, shipping, amount and template');

import {walletCandidateForm} from '../payment-element-ui/regional-wallet-form.js';
const walletContact={name:'Example Buyer',line1:'1 Test Street',line2:'',city:'Boston',state:'MA',postal_code:'02108',country:'US'};
const mappedCandidate={requires_final_quote:true,confirmation_token:'ctok_Mock',wallet_type:'google_pay',
  authorized_estimate_cents:2200,shipping_option:'express',shipping:walletContact,
  billing:{address:walletContact},payer:{email:'BUYER@example.invalid'}};
const mapped=walletCandidateForm(mappedCandidate);
assert.equal(mapped.email,'buyer@example.invalid');
assert.equal(mapped.firstName,'Example');assert.equal(mapped.lastName,'Buyer');
assert.equal(mapped.billingSameAsShipping,true);
assert.deepEqual(mapped.shippingHandles,['express']);
assert.equal(mapped.wallet_amount_cents,2200);
assert.equal(mapped.confirmation_token,undefined);
const differentBilling=walletCandidateForm({...mappedCandidate,billing:{address:{...walletContact,line1:'2 Test Street'}}});
assert.equal(differentBilling.billingSameAsShipping,false);
assert.equal(differentBilling.billingAddress1,'2 Test Street');
assert.throws(()=>walletCandidateForm({...mappedCandidate,billing:null}));
assert.throws(()=>walletCandidateForm({...mappedCandidate,shipping:{...walletContact,country:'CA'}}));
console.log('Wallet contact mapping preserves independently supplied billing and shipping data');
