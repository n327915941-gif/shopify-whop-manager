// Explicit test-only activation following real signed Shopify/Whop readiness.
 // This script never calls a payment endpoint or creates an order.
const fail=reason=>{console.error('sandbox_activation_blocked:',reason);process.exit(1);};
const base='https://api.cloudflare.com/client/v4/accounts/'+process.env.CF_ACCOUNT+
  '/workers/scripts/whop-to-shopify/settings';
const headers={Authorization:'Bearer '+process.env.CF_API_TOKEN};
const read=async()=>{
  const res=await fetch(base,{headers,redirect:'manual',signal:AbortSignal.timeout(20000)});
  if(!res.ok)fail('CLOUDFLARE_SETTINGS_HTTP_'+res.status);
  const json=await res.json();
  if(json.success!==true||!Array.isArray(json.result?.bindings))fail('CLOUDFLARE_SETTINGS_UNVERIFIED');
  return json.result.bindings;
};
try{
  const bindings=await read();
  if(new Set(bindings.map(x=>x.name)).size!==bindings.length)fail('DUPLICATE_BINDINGS');
  const map=new Map(bindings.map(x=>[x.name,x]));
  const prod=map.get('WHOP_AUTO_ORDER_SYNC_ENABLED');
  if(prod&&(prod.type!=='plain_text'||prod.text==='true'))fail('PRODUCTION_ORDER_SYNC_ARMED_OR_UNKNOWN');
  const queue=map.get('WHOP_ORDER_QUEUE');
  if(queue?.type!=='queue'||queue.queue_name!=='whop-to-shopify-orders')fail('DEDICATED_QUEUE_NOT_BOUND');
  const storesBinding=map.get('SHOPIFY_STORES');
  if(storesBinding?.type!=='plain_text')fail('STORE_CONFIG_NOT_PLAIN_TEXT');
  const stores=JSON.parse(storesBinding.text);
  const candidates=Object.entries(stores).filter(([,s])=>s.enabled===true&&s.whop_embed_test_enabled===true);
  if(candidates.length!==1)fail('EXACTLY_ONE_SANDBOX_TEST_STORE_REQUIRED');
  const [id,store]=candidates[0];
  if(Object.values(stores).some(s=>s.enabled===true&&
    (s.enable_order_import===true||s.enable_webhook_order_sync===true)))
    fail('EXISTING_PRODUCTION_ORDER_FLAGS_PRESENT');
  if(Object.entries(stores).some(([k,s])=>k!==id&&
    (s.whop_token_payment_enabled===true||s.whop_sandbox_order_write_enabled===true)))
    fail('OTHER_SANDBOX_STORE_ALREADY_ARMED');
  const flags=['WHOP_SANDBOX_ORDER_WRITE_ENABLED','WHOP_SANDBOX_TOKEN_PAYMENTS_ENABLED'];
  if(flags.some(name=>map.has(name)&&map.get(name).type!=='plain_text'))
    fail('EXISTING_SANDBOX_GLOBAL_FLAG_TYPE_UNEXPECTED');
  // No production flag or other store is modified. Existing runtime endpoints
  // also independently require profile.sandbox===true before any side effect.
  const updated={...stores,[id]:{...store,
    whop_sandbox_order_write_enabled:true,whop_token_payment_enabled:true}};
  if(store.whop_sandbox_order_write_enabled!==true||store.whop_token_payment_enabled!==true||
     flags.some(name=>map.get(name)?.text!=='true')){
    const replacements=new Map([
      ['SHOPIFY_STORES',{name:'SHOPIFY_STORES',type:'plain_text',text:JSON.stringify(updated)}],
      ...flags.map(name=>[name,{name,type:'plain_text',text:'true'}])]);
    const next=bindings.map(x=>replacements.get(x.name)||{name:x.name,type:'inherit'});
    for(const [name,binding] of replacements)if(!map.has(name))next.push(binding);
    // Reject concurrent config changes before mutation, preserving all secrets.
    const latest=await read();
    const relevant=latest.find(x=>x.name==='SHOPIFY_STORES');
    if(relevant?.text!==storesBinding.text||
       JSON.stringify(latest.map(x=>[x.name,x.type]).sort())!==
       JSON.stringify(bindings.map(x=>[x.name,x.type]).sort()))
      fail('CONFIG_CHANGED_DURING_ACTIVATION');
    const form=new FormData();
    form.append('settings',new Blob([JSON.stringify({bindings:next})],{type:'application/json'}),'settings.json');
    const res=await fetch(base,{method:'PATCH',headers,body:form,redirect:'manual',signal:AbortSignal.timeout(20000)});
    if(!res.ok)fail('CLOUDFLARE_ACTIVATION_HTTP_'+res.status);
    if((await res.json()).success!==true)fail('CLOUDFLARE_ACTIVATION_REJECTED');
  }
  const check=new Map((await read()).map(x=>[x.name,x]));
  const after=JSON.parse(check.get('SHOPIFY_STORES')?.text||'{}');
  if(after[id]?.whop_sandbox_order_write_enabled!==true||
     after[id]?.whop_token_payment_enabled!==true||
     flags.some(name=>check.get(name)?.text!=='true')||
     check.get('WHOP_ORDER_QUEUE')?.queue_name!=='whop-to-shopify-orders'||
     check.get('WHOP_AUTO_ORDER_SYNC_ENABLED')?.text==='true'||
     Object.entries(after).some(([k,s])=>k!==id&&
       JSON.stringify(s)!==JSON.stringify(stores[k])))
    fail('SANDBOX_CONFIGURATION_READBACK_MISMATCH');
  console.log('sandbox_order_and_token_flags_verified: True');
  console.log('only_one_test_store_armed: True');
  console.log('production_order_sync_remains_disabled: True');
  console.log('actual_payment_attempted: False');
}catch{fail('SANDBOX_ACTIVATION_UNAVAILABLE');}
