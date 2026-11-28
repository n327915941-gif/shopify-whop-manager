// Multi-store Whop payment webhook routing. The event is considered ONLY after
// the caller has verified the raw webhook signature. Re-verify payment at Whop
// inside the existing v25Import flow; never trust event amount or customer fields.
export function routeWhopPaymentEvent(event,profileId,config,env={}){
 const deny=(reason,details={})=>({
  eligible:false,reason,order_creation_allowed:false,
  automatic_retry_allowed:false,...details
 });
 if(event?.type!=='payment.succeeded')
  return deny('event_not_payment_succeeded');
 const payment=event?.data?.id;
 if(typeof payment!=='string'||!/^pay_[A-Za-z0-9]{1,100}$/.test(payment))
  return deny('payment_id_missing_or_invalid');
 if(!config?.whops?.[profileId]?.enabled)
  return deny('whop_account_not_enabled');
 // Sandbox plan-per-cart receipts must not enter the historical v25 import
 // queue. That importer is unrelated to the ci_/plan_ ledger and cannot
 // prove checkout ownership or idempotency for dynamic Sandbox orders.
 if(config.whops[profileId].sandbox===true)
  return deny('sandbox_variant_order_sync_not_enabled');
 // Whop v1 envelopes use account_id (or company_id on older pinned dates).
 // Reject account-ambiguous paid events before they can enter the queue.
 const owner=event.account_id??event.company_id;
 if(owner!==config.whops[profileId].account_id)
  return deny('whop_event_account_mismatch');
 const candidates=Object.entries(config.stores||{}).filter(([,s])=>
  s?.enabled===true&&s.whop_profile===profileId);
 if(candidates.length!==1)
  return deny('ambiguous_shopify_store_association',{candidate_count:candidates.length});
 const [storeId,store]=candidates[0];
 // Different API keys do not establish payment ownership. A legacy fixed
 // plan can be imported into at most one store across shared-account profiles.
 const profile=config.whops[profileId];
 const plan=String(store.whop_embed_test_plan_id||profile.embed_test_plan_id||'');
 const conflicting=Object.entries(config.stores||{}).some(([id,s])=>{
  const p=config.whops[s?.whop_profile];
  return id!==storeId&&s?.enabled===true&&p?.enabled===true&&
   p.sandbox===profile.sandbox&&p.account_id===profile.account_id&&
   p.product_id===profile.product_id&&
   String(s.whop_embed_test_plan_id||p.embed_test_plan_id||'')===plan;
 });
 if(conflicting)return deny('ambiguous_shared_account_plan',{store_id:storeId});
 // No writes without independent global and exact-store opt-ins.
 const ready=env.WHOP_AUTO_ORDER_SYNC_ENABLED==='true'&&
  store.enable_webhook_order_sync===true&&store.enable_order_import===true;
 if(!ready)return deny('webhook_order_sync_disabled',{store_id:storeId});
 return {eligible:true,reason:'import_preview_required',storeId,payment,
  order_creation_allowed:false,automatic_retry_allowed:false};
}
export async function processWhopPaymentEvent(event,profileId,config,env,importer){
 const route=routeWhopPaymentEvent(event,profileId,config,env);
 if(!route.eligible)return {version:'whop-order-sync-gated',...route,
  manual_reconciliation_required:false,order_created:false};
 if(typeof importer!=='function')return {version:'whop-order-sync-gated',
  reason:'importer_unavailable',order_created:false,
  order_creation_allowed:false,automatic_retry_allowed:false};
 const payload={id:route.storeId,payment_id:route.payment};
 let pre;
 try {pre=await importer({...payload,action:'preview'});}
 catch {return {version:'whop-order-sync-gated',reason:'preflight_unavailable',
  manual_reconciliation_required:true,order_created:false,
  automatic_retry_allowed:false};}
 if(!pre||pre.order_import_ready!==true||pre.order_created!==false||
   !Array.isArray(pre.blockers)||pre.blockers.length!==0)
  return {version:'whop-order-sync-gated',reason:'import_preflight_blocked',
   manual_reconciliation_required:false,order_created:false,
   automatic_retry_allowed:false};
 // Existing v25Import rereads Whop's actual payment and Shopify's lock before
 // attempting OrderCreate. Ambiguous writes must not be retried automatically.
 try {
  const outcome=await importer({...payload,action:'create',confirm:route.payment});
  const created=outcome?.order_created===true;
  const finalized=outcome?.lock_finalized===true;
  return {version:'whop-order-sync-gated',
   reason:created?(finalized?'order_created':'created_lock_not_finalized'):
    'manual_reconciliation_required',
   order_created:created,
   manual_reconciliation_required:!created||!finalized,
   automatic_retry_allowed:false,
   store_id:route.storeId,
   order_id:outcome?.order_created===true?outcome.order_id:undefined};
 }catch {
  return {version:'whop-order-sync-gated',reason:'write_outcome_unknown',
   order_created:false,manual_reconciliation_required:true,
   automatic_retry_allowed:false};
 }
}
