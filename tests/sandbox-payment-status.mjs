import assert from 'node:assert/strict';
import {readSandboxPaymentStatus} from '../sandbox-payment-status.js';
import {issueSandboxBuyerQuoteProof} from '../sandbox-buyer-quote-proof.js';
const now=1795780045,storeId='store_01',quote_hash='a'.repeat(64),intentId='ci_'+quote_hash.slice(0,56);
const env={ADMIN_TOKEN:'sandbox-test-admin-proof-secret-long'};
const store={enabled:true,whop_embed_test_enabled:true,whop_profile:'sandbox',domain:'test.myshopify.com',client_id:'test',client_secret:'test'};
const profile={enabled:true,sandbox:true};
const quoteProof=await issueSandboxBuyerQuoteProof(env,storeId,quote_hash,now);
const args={env,storeId,store,profile,intentId,quoteProof};
const record={v:2,store:storeId,profile:'sandbox',quote_hash,currency:'USD',total_cents:6499,
  state:'order_created',payment_id:'pay_Test',variant_id:'plan_Test',payment_variant_id:'plan_Test',
  payment_amount_cents:6499,shopify_order_id:'gid://shopify/Order/7140437721159',
  items:[{variantId:'12345',quantity:2}],sealed_customer:{ciphertext:'never-expose'}};
let calls=0;
const provider=r=>async(url,opts)=>{
  calls++;
  assert.equal(opts.method,'POST');
  if(url.endsWith('/admin/oauth/access_token'))return Response.json({access_token:'test'});
  assert.match(url,/\/admin\/api\/2026-10\/graphql.json$/);
  const body=JSON.parse(opts.body);assert.match(body.query,/^query/);assert.equal(body.variables.key,intentId);
  return Response.json({data:{shop:{metafield:{value:JSON.stringify(r)}}}});
};
const detailedProvider=async(url,opts)=>{
  if(url.includes('sandbox-api.whop.com')){
    assert.equal(opts.method,'GET');
    return Response.json({id:record.payment_id,company:{id:'biz_Test'},status:'paid',substatus:'succeeded',
      payment_instrument:{card:{brand:'visa',last4:'4242',number:'never-expose-pan',cvc:'never-expose-cvc'}}});
  }
  const body=JSON.parse(opts.body);
  if(body.variables?.id===record.shopify_order_id){
    const money=amount=>({shopMoney:{amount,currencyCode:'USD'}});
    return Response.json({data:{order:{id:record.shopify_order_id,name:'#1001',email:'buyer@example.com',
      shippingAddress:{name:'Test Buyer',address1:'123 Test Street',city:'Test City',province:'California',zip:'90001',country:'United States'},
      billingAddress:null,subtotalPriceSet:money('49.99'),totalShippingPriceSet:money('15.00'),totalTaxSet:money('0.00'),
      totalDiscountsSet:money('0.00'),totalPriceSet:money('64.99'),
      shippingLines:{nodes:[{title:'Express'}],pageInfo:{hasNextPage:false}},
      lineItems:{nodes:[{title:'Test product',variantTitle:'Blue',quantity:1,discountedTotalSet:money('49.99'),image:{url:'https://cdn.shopify.com/test.png'}}],pageInfo:{hasNextPage:false}}}}});
  }
  return provider(record)(url,opts);
};
const details=await readSandboxPaymentStatus({...args,profile:{...profile,account_id:'biz_Test',api_key:'secret-test'}},detailedProvider,now);
assert.equal(details.receipt?.order_name,'#1001');
assert.equal(details.receipt?.items[0]?.quantity,1);
assert.equal(details.receipt?.shipping_address?.zip,'90001');
assert.deepEqual(details.receipt?.card,{brand:'visa',last4:'4242'});
assert.equal(JSON.stringify(details).includes('never-expose-pan'),false);
assert.equal(JSON.stringify(details).includes('never-expose-cvc'),false);
assert.equal(JSON.stringify(details).includes('secret-test'),false);
const actual=await readSandboxPaymentStatus(args,provider(record),now);
assert.equal(actual.ok,true);assert.equal(actual.payment_verified,true);
assert.equal(actual.shopify_order_created,true);
assert.deepEqual(actual.purchased_items,[{variant_id:'12345',quantity:2}]);assert.equal(actual.order_reference,'7140437721159');
assert.equal(JSON.stringify(actual).includes('never-expose'),false);
for(const state of ['payment_confirmation_preparing','payment_confirmation_submitted','variant_payment_verified','order_create_preparing']){
  const out=await readSandboxPaymentStatus(args,provider({...record,state}),now);
  assert.equal(out.ok,true);assert.equal(out.shopify_order_created,false);
  assert.equal(out.payment_verified,['variant_payment_verified','order_create_preparing'].includes(state));
  assert.equal(out.order_reference,undefined);assert.equal(out.purchased_items,undefined);
}
const badAmount=await readSandboxPaymentStatus(args,provider({...record,payment_amount_cents:6498}),now);
assert.equal(badAmount.payment_verified,false);assert.equal(badAmount.shopify_order_created,false);
const rejected=await readSandboxPaymentStatus(args,provider({...record,state:'payment_confirmation_preparing',payment_failure_reason:'WHOP_PAYMENT_CREATE_REQUEST_REJECTED'}),now);
assert.equal(rejected.state,'review_required');
for(const [input,time] of [[{...args,quoteProof:'bad'},now],[args,now+301],[{...args,storeId:'other'},now]]){
  const out=await readSandboxPaymentStatus(input,provider(record),time);
  assert.equal(out.ok,false);assert.equal(out.status,401);
}
const before=calls;
assert.equal((await readSandboxPaymentStatus({...args,profile:{enabled:true,sandbox:false}},provider(record),now)).ok,false);
assert.equal(calls,before);
console.log('PASS read-only buyer payment confirmation: exact proof, exact payment, verified order and no sensitive fields');

const {inspectSandboxRefundAlignment}=await import('../sandbox-payment-audit.js');
const refundRecord={state:'order_created',currency:'USD',total_cents:10000,payment_id:'pay_Fixture',variant_id:'plan_Fixture',shopify_order_id:'gid://shopify/Order/1'};
const refundProfile={sandbox:true,account_id:'biz_Fixture'};
const payment={id:'pay_Fixture',account_id:'biz_Fixture',variant_id:'plan_Fixture',status:'paid',substatus:'succeeded',presentment_total:{amount:'100.00',currency:'usd'},presentment_refunded_amount:{amount:'0.00',currency:'usd'},refunded_at:null,auto_refunded:false};
const order={id:'gid://shopify/Order/1',test:true,metafield:{value:'pay_Fixture'},cancelledAt:null,displayFinancialStatus:'PAID',totalRefundedSet:{presentmentMoney:{amount:'0.00',currencyCode:'USD'}}};
const refundCheck=(p=payment,o=order)=>inspectSandboxRefundAlignment({record:refundRecord,profile:refundProfile,payment:p,order:o});
assert.equal(refundCheck().state,'paid_unrefunded');
assert.equal(refundCheck({...payment,presentment_refunded_amount:null}).verified,false);
const partial={...payment,presentment_refunded_amount:{amount:'25.00',currency:'usd'}};
const partialOrder={...order,displayFinancialStatus:'PARTIALLY_REFUNDED',totalRefundedSet:{presentmentMoney:{amount:'25.00',currencyCode:'USD'}}};
assert.equal(refundCheck(partial,partialOrder).state,'partially_refunded');
assert.equal(refundCheck(partial,order).state,'review_required');
assert.equal(refundCheck(payment,{...order,cancelledAt:'2026-11-27T00:00:00Z'}).state,'cancelled_review');
assert.equal(refundCheck({...payment,presentment_refunded_amount:{amount:'100.00',currency:'usd'}},{...order,displayFinancialStatus:'REFUNDED',totalRefundedSet:{presentmentMoney:{amount:'100.00',currencyCode:'USD'}}}).state,'fully_refunded');
assert.equal(refundCheck(payment,{...order,test:false}).verified,false);
assert.equal(refundCheck().automatic_refund,false);
console.log('PASS read-only refund reconciliation: matching, partial/full refunds, missing evidence, cancellation, identity mismatch');


// Exact provider failure readback: no writes, no automatic retry, and
// unexpected/mismatched/paid responses must never be classified as failures.
const failureProfile={...profile,account_id:'biz_Test',product_id:'prod_Test',api_key:'fixture-secret'};
const submitted={...record,state:'payment_confirmation_submitted',shopify_order_id:undefined};
const failedPayment={id:'pay_Test',account_id:'biz_Test',product_id:'prod_Test',variant_id:'plan_Test',
 status:'open',substatus:'failed',paid_at:null,presentment_total:{amount:'64.99',currency:'usd'},error_message:'never-expose-provider-message'};
for(const environment of ['sandbox','production']){
 const production=environment==='production';
 const read=production?(await import('../sandbox-payment-status.js')).readProductionPaymentStatus:readSandboxPaymentStatus;
 const p={...failureProfile,sandbox:!production};
 const r={...submitted,...(production?{environment:'production',account_id:p.account_id,product_id:p.product_id}:{})};
 let providerReads=0;
 const run=async patch=>read({...args,profile:p},async(url,opts)=>{
   if(url.includes('whop.com')){
     assert.equal(opts.method,'GET');assert.ok(url.endsWith('/payments/pay_Test'));providerReads++;
     return Response.json({...failedPayment,...patch});
   }
   return provider(r)(url,opts);
 },now);
 const f=await run({});
 assert.equal(f.state,'payment_failed');assert.equal(f.payment_verified,false);assert.equal(f.shopify_order_created,false);
 assert.equal(f.automatic_retry_allowed,false);
 const insufficient=await run({decline_code:'insufficient_funds',failure_message:'never-expose-provider-message'});
 assert.equal(insufficient.failure.decline_code,'insufficient_funds');
 assert.equal(JSON.stringify(insufficient).includes('never-expose-provider-message'),false);
 for(const code of ['suspected_fraud','stolen_card','never-expose-provider-message'])assert.equal((await run({decline_code:code})).failure.decline_code,null);
 assert.equal(f.failure.terminal_uncollected,false);
 assert.equal(JSON.stringify(f).includes('never-expose-provider-message'),false);
 const terminal=await run({status:'void',substatus:'canceled'});
 assert.equal(terminal.state,'payment_failed');assert.equal(terminal.failure.terminal_uncollected,true);
 for(const patch of [{account_id:'biz_Other'},{variant_id:'plan_Other'},{product_id:'prod_Other'},{presentment_total:{amount:'1.00',currency:'usd'}},{status:'pending',substatus:'pending'},{status:'paid',substatus:'failed'},{paid_at:'2026-11-28T00:00:00Z'}]){
   const out=await run(patch);assert.equal(out.state,'pending');assert.equal(out.failure,undefined);
 }
 const paid=await run({status:'paid',substatus:'succeeded',paid_at:'2026-11-28T00:00:00Z'});
 assert.equal(paid.state,'payment_verified');assert.equal(paid.payment_verified,true);assert.equal(paid.shopify_order_created,false);assert.equal(paid.failure,undefined);
 if(production)assert.equal((await run({sandbox:true})).state,'pending');
 assert.ok(providerReads>=9);
}
console.log('PASS both environments: verified failure status, cancellation, identity mismatches, pending and no writes or retry');


// Exercise the actual parent outcome renderer and field-freeze code in isolation.
const {V26_CLIENT_SCRIPT}=await import('../v26-client.js');
const extract=(a,b)=>{const i=V26_CLIENT_SCRIPT.indexOf(a),j=V26_CLIENT_SCRIPT.indexOf(b,i);assert.ok(i>=0&&j>i);return V26_CLIENT_SCRIPT.slice(i,j);};
const freeze=extract('    const frozenFields=new Set();','    // Reconcile only purchased storefront lines');
const outcome=extract('    const showPaymentOutcome=(state,failure,retryAllowed=false)=>{','    // Status polling is read-only');
const el=(disabled=false)=>({disabled,isConnected:true});
const fields=[el(),el(),el(true)];
let banner=null,progressHidden=0,focused=0;
const documentFixture={querySelectorAll:()=>fields,createElement:()=>({
 style:{},isConnected:false,setAttribute(){},replaceChildren(...children){this.children=children;},append(...children){this.children.push(...children);},
 focus(){focused++;},scrollIntoView(){}})};
const query=s=>s==='#checkout-payment-outcome'?banner:s==='#whop-card-brands'?{before(node){banner=node;node.isConnected=true;}}:null;
const run=new Function('document','q','hideProgress','setStatus','setPaymentHint',
 'let paymentOutcomeVisible=false;'+freeze+outcome+';return {freezeBuyerFields,showPaymentOutcome};');
const ui=run(documentFixture,query,()=>progressHidden++,()=>{},()=>{});
ui.freezeBuyerFields();assert.ok(fields.every(x=>x.disabled));
ui.showPaymentOutcome('payment_verified');assert.ok(fields.every(x=>x.disabled));
assert.equal(banner.children[0].textContent,'Payment successful');assert.match(banner.style.cssText,/#15803d/);
ui.showPaymentOutcome('pending_timeout');assert.equal(fields[0].disabled,false);assert.equal(fields[1].disabled,false);assert.equal(fields[2].disabled,true);
ui.freezeBuyerFields();ui.showPaymentOutcome('review_required');assert.equal(fields[0].disabled,false);assert.equal(fields[1].disabled,false);assert.equal(fields[2].disabled,true);
ui.freezeBuyerFields();
ui.showPaymentOutcome('payment_failed');assert.equal(fields[0].disabled,false);assert.equal(fields[1].disabled,false);assert.equal(fields[2].disabled,true);
assert.equal(banner.children[0].textContent,'Payment unsuccessful');assert.equal(progressHidden,4);assert.equal(focused,4);
ui.showPaymentOutcome('payment_failed',{decline_code:'insufficient_funds'});
assert.equal(banner.children[0].textContent,'Insufficient funds');
assert.match(banner.children[1].textContent,/sufficient funds/);
assert.match(banner.children[2].textContent,/insufficient_funds/);
ui.showPaymentOutcome('payment_failed',{decline_code:'suspected_fraud'});
assert.equal(banner.children[0].textContent,'Payment unsuccessful');
ui.showPaymentOutcome('payment_failed',{terminal_uncollected:true},true);
assert.match(banner.children[1].textContent,/not collected/);
assert.match(V26_CLIENT_SCRIPT,/if\(\s*quoteOnly\s*\|\|\s*paymentAttemptLocked\s*\|\|\s*prepare\.disabled\s*\|\|\s*!lastQuote\?\.payment_reconciliation_ready\s*\)\s*return;/);
assert.match(V26_CLIENT_SCRIPT,/tokenAttempted\|\|tokenInFlight/);
console.log('PASS failed-payment form restoration, single accessible outcome and retained payment lock; unknown outcomes restore editable fields but retain payment lock');


// Follow-up polling must remain read-only and use the original intent/proof.
// Simulate time passing without real delays or network calls.
const pollSource=extract('    const pollSettlement=async (plan,{express=false}={})=>{','    const messageFrame=data=>');
for(const express of [false,true])for(const terminal of [true,false]){
  let clock=0, reads=0, quotes=0, unlocked=false;
  const outcomes=[], frames=[];
  const plan={intent:'ci_fixture',proof:'original-proof',amount:888};
  const runPoll=new Function('Date','fetch','setTimeout','location','URL','AbortSignal','showPaymentOutcome','messageFrame','sendWhopBilling','invalidateQuote','quote','hideProgress',
    'const productionToken=true;let tokenAttempted=true,tokenInFlight=false,paymentAttemptLocked=true,verifiedTokenPlan=null,lastAutoPreparedQuoteKey=null;'+pollSource+';return async (plan,express)=>{await pollSettlement(plan,{express});return paymentAttemptLocked;};');
  const locked=await runPoll({now:()=>clock},async(url,opts)=>{
    reads++;assert.match(url,/production-payment-status/);
    assert.deepEqual(JSON.parse(opts.body),{intent_id:plan.intent,quote_proof:plan.proof});
    return {ok:true,json:async()=>({ok:true,intent_id:plan.intent,amount_cents:888,state:terminal&&clock>=150000?'payment_failed':'pending',payment_verified:false,shopify_order_created:false,failure:{terminal_uncollected:terminal}})};
  },(resolve,delay)=>{clock+=delay;resolve();},{href:'https://example.test/checkout'},URL,AbortSignal,
  (state,failure,retry)=>outcomes.push({state,retry}),data=>{frames.push(data);if(data.payment_locked===false)unlocked=true;},()=>{},()=>{},()=>{quotes++;},()=>{})(plan,express);
  assert.equal(outcomes.filter(x=>x.state==='pending_timeout').length,1);
  assert.ok(reads>40);
  const retry=terminal&&!express;
  assert.equal(locked,!retry);assert.equal(unlocked,retry);assert.equal(quotes,retry?1:0);
  if(terminal)assert.equal(outcomes.at(-1).retry,retry);
}
console.log('PASS bounded follow-up: late verified non-collection unlocks; unresolved payment remains locked');
