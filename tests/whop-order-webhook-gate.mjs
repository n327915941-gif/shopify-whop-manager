import assert from 'node:assert/strict';
import {routeWhopPaymentEvent,processWhopPaymentEvent} from '../whop-order-webhook-gate.js';
const payment='pay_SandboxDemo123',profile='whop_01';
const whops={whop_01:{enabled:true,account_id:'biz_TestOne'}};
const stores={store_01:{enabled:true,whop_profile:profile,
 enable_webhook_order_sync:true,enable_order_import:true}};
const config={whops,stores};
const event={type:'payment.succeeded',account_id:'biz_TestOne',data:{id:payment}};
const env={WHOP_AUTO_ORDER_SYNC_ENABLED:'true'};
let r=routeWhopPaymentEvent(event,profile,config,{});
assert.equal(r.eligible,false);assert.equal(r.reason,'webhook_order_sync_disabled');
for(const ev of [{type:'payment.failed',data:{id:payment}},
 {type:'payment.succeeded',data:{id:'invalid'}},
 {type:'payment.succeeded',data:{}}]){
 r=routeWhopPaymentEvent(ev,profile,config,env);
 assert.equal(r.eligible,false);
}
r=routeWhopPaymentEvent(event,profile,{...config,stores:{
 ...stores,store_02:{enabled:true,whop_profile:profile,
 enable_webhook_order_sync:true,enable_order_import:true}}},env);
assert.equal(r.reason,'ambiguous_shopify_store_association');
let count=0;
r=await processWhopPaymentEvent(event,profile,config,{},async()=>{count++;});
assert.equal(count,0);assert.equal(r.order_created,false);
const calls=[];
r=await processWhopPaymentEvent(event,profile,config,env,async payload=>{
 calls.push(payload);
 if(payload.action==='preview')return {order_import_ready:true,
  order_created:false,blockers:[]};
 return {order_created:true,lock_finalized:true,order_id:'gid://shopify/Order/12345'};
});
assert.equal(r.order_created,true);assert.equal(calls.length,2);
assert.deepEqual(calls[0],{id:'store_01',payment_id:payment,action:'preview'});
assert.deepEqual(calls[1],{id:'store_01',payment_id:payment,
 action:'create',confirm:payment});
assert.equal(r.automatic_retry_allowed,false);
const blocked=await processWhopPaymentEvent(event,profile,config,env,
 async()=>({order_import_ready:false,order_created:false,
 blockers:['shipping_amount_unverified']}));
assert.equal(blocked.order_created,false);
assert.equal(blocked.reason,'import_preflight_blocked');
let stage=0;
const ambiguous=await processWhopPaymentEvent(event,profile,config,env,
 async()=>{stage++;return stage===1?
  {order_import_ready:true,order_created:false,blockers:[]}:
  {order_created:false,error:'order outcome unknown'};});
assert.equal(ambiguous.manual_reconciliation_required,true);
assert.equal(ambiguous.automatic_retry_allowed,false);
const leak=JSON.stringify(ambiguous);
assert.equal(leak.includes(payment),false);
const sandboxConfig={
  whops:{...whops,[profile]:{...whops[profile],sandbox:true}},
  stores
};
const sandboxRoute=routeWhopPaymentEvent(event,profile,sandboxConfig,env);
assert.equal(sandboxRoute.eligible,false);
assert.equal(sandboxRoute.reason,'sandbox_variant_order_sync_not_enabled');
assert.equal(sandboxRoute.order_creation_allowed,false);
let sandboxImporterCalls=0;
const sandboxProcessed=await processWhopPaymentEvent(
  event,profile,sandboxConfig,env,async()=>{sandboxImporterCalls++;});
assert.equal(sandboxImporterCalls,0);
assert.equal(sandboxProcessed.order_created,false);
assert.equal(sandboxProcessed.automatic_retry_allowed,false);

console.log('PASS: verified event routing and opt-in gates, unknown writes require manual reconciliation');

const notFinal=await processWhopPaymentEvent(event,profile,config,env,
 async payload=>payload.action==='preview'?
  {order_import_ready:true,order_created:false,blockers:[]}:
  {order_created:true,lock_finalized:false,
   order_id:'gid://shopify/Order/9876'});
assert.equal(notFinal.order_created,true);
assert.equal(notFinal.manual_reconciliation_required,true);
assert.equal(notFinal.reason,'created_lock_not_finalized');
assert.equal(notFinal.automatic_retry_allowed,false);

assert.equal(routeWhopPaymentEvent({...event,account_id:'biz_Wrong'},profile,config,env).reason,'whop_event_account_mismatch');
