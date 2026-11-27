// Read-only, store-secret HMAC-authenticated diagnostic for a single sandbox
// checkout. Never exposes raw provider bodies, customer information or tokens.
// Compare provider refund evidence with the exact Shopify test order.
// No mutation, no refund instruction, and no assumption that missing data is zero.
const refundCents=(money,expectedCurrency)=>{
  if(String(money?.currency??money?.currencyCode??'').toUpperCase()!==expectedCurrency||
     !/^\d{1,9}(?:\.\d{1,2})?$/.test(String(money?.amount??'')))return null;
  const [whole,fraction='']=String(money.amount).split('.');
  const n=Number(whole)*100+Number(fraction.padEnd(2,'0'));
  return Number.isSafeInteger(n)?n:null;
};
export function inspectSandboxRefundAlignment({record,profile,payment,order}){
  const unknown={verified:false,state:'review_required',read_only:true,automatic_refund:false};
  if(profile?.sandbox!==true||record?.state!=='order_created'||record?.currency!=='USD'||
     !Number.isSafeInteger(record.total_cents)||record.total_cents<=0||
     payment?.id!==record.payment_id||
     (payment?.account_id??payment?.company?.id??payment?.company_id)!==profile.account_id||
     payment?.variant_id!==record.variant_id||order?.id!==record.shopify_order_id||
     order?.test!==true||order?.metafield?.value!==record.payment_id||
     refundCents(payment.presentment_total,'USD')!==record.total_cents)
    return {...unknown,reason:'REFUND_IDENTITY_OR_AMOUNT_UNVERIFIED'};
  const provider=refundCents(payment.presentment_refunded_amount,'USD');
  const shopify=refundCents(order.totalRefundedSet?.presentmentMoney,'USD');
  if(provider===null||shopify===null||provider>record.total_cents||shopify>record.total_cents||
     typeof payment.auto_refunded!=='boolean'||!Object.hasOwn(payment,'refunded_at')||
     !Object.hasOwn(order,'cancelledAt'))
    return {...unknown,reason:'REFUND_EVIDENCE_INCOMPLETE'};
  const cancelled=order.cancelledAt!==null;
  const expectedStatus=shopify===0?'PAID':shopify===record.total_cents?'REFUNDED':'PARTIALLY_REFUNDED';
  const matched=provider===shopify&&order.displayFinancialStatus===expectedStatus&&
    !(provider===0&&(payment.refunded_at!==null||payment.auto_refunded))&&
    !(provider===0&&(payment.status!=='paid'||payment.substatus!=='succeeded'));
  return {verified:matched,read_only:true,automatic_refund:false,
    provider_refunded_cents:provider,shopify_refunded_cents:shopify,cancelled,
    state:!matched?'review_required':cancelled?'cancelled_review':provider===0?'paid_unrefunded':provider===record.total_cents?'fully_refunded':'partially_refunded',
    reason:!matched?'REFUND_STATUS_MISMATCH':cancelled?'CANCELLATION_REQUIRES_MANUAL_REVIEW':null};
}
export async function auditSandboxPayment({storeId,store,profile,intentId},fetcher=fetch){
  const fail=(reason,extra={})=>({ok:false,reason,read_only:true,...extra});
  if(store?.enabled!==true||store.whop_embed_test_enabled!==true||
     profile?.enabled!==true||profile.sandbox!==true||
     !/^ci_[a-f0-9]{56}$/.test(intentId))return fail('SANDBOX_AUDIT_BINDING_INVALID');
  try{
    const auth=await fetcher('https://'+store.domain+'/admin/oauth/access_token',{
      method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
      headers:{'Content-Type':'application/json'},body:JSON.stringify({
        grant_type:'client_credentials',client_id:store.client_id,client_secret:store.client_secret})});
    if(!auth.ok)return fail('SHOPIFY_AUDIT_AUTH_FAILED');
    const token=(await auth.json()).access_token;
    if(!token)return fail('SHOPIFY_AUDIT_AUTH_FAILED');
    const read=await fetcher('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
      method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
      headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
      body:JSON.stringify({query:'query($key:String!){shop{metafield(namespace:"whop_checkout",key:$key){value}}}',variables:{key:intentId}})});
    if(!read.ok)return fail('SHOPIFY_AUDIT_LEDGER_READ_FAILED');
    const json=await read.json();
    if(json.errors?.length)return fail('SHOPIFY_AUDIT_LEDGER_READ_FAILED');
    const r=JSON.parse(json.data?.shop?.metafield?.value||'null');
    if(r?.v!==2||r.store!==storeId||r.profile!==store.whop_profile||
       !/^[a-f0-9]{64}$/.test(r.quote_hash||'')||intentId!=='ci_'+r.quote_hash.slice(0,56)||
       !/^plan_[A-Za-z0-9]+$/.test(r.variant_id||''))return fail('AUDIT_INTENT_INVALID');
    const url=new URL('https://sandbox-api.whop.com/api/v1/payments');
    url.searchParams.set('account_id',profile.account_id);
    url.searchParams.set('variant_id',r.variant_id);
    url.searchParams.set('first','50');
    const response=await fetcher(url.toString(),{method:'GET',redirect:'manual',
      signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+profile.api_key,
        Accept:'application/json','Api-Version-Date':'2026-11-25'}});
    const base={state:r.state,amount_cents:r.total_cents,read_only:true,
      provider_status:response.status,ledger_payment_id:r.payment_id||null,
      shopify_order_id:r.shopify_order_id||null};
    if(!response.ok)return fail('WHOP_AUDIT_PAYMENT_LIST_REJECTED',base);
    const data=await response.json();
    if(!Array.isArray(data?.data))return fail('WHOP_AUDIT_PAYMENT_LIST_INVALID',base);
    const rows=data.data.filter(p=>p.account_id===profile.account_id&&
      p.variant_id===r.variant_id&&/^pay_[A-Za-z0-9]+$/.test(p.id||''));
    const code=v=>typeof v==='string'&&/^[a-z_]{1,60}$/.test(v)?v:null;
    const money=m=>m?.currency==='usd'&&/^\d{1,9}(?:\.\d{1,2})?$/.test(String(m.amount))?String(m.amount):null;
    let chargePermission={verified:false,allowed:null,http_status:null};
    try{
      const permissionUrl=new URL('https://sandbox-api.whop.com/api/v1/permissions');
      permissionUrl.searchParams.set('resource_id',profile.account_id);
      permissionUrl.searchParams.set('actions','payment:charge');
      const permissionResponse=await fetcher(permissionUrl.toString(),{
        method:'GET',redirect:'manual',signal:AbortSignal.timeout(15000),
        headers:{Authorization:'Bearer '+profile.api_key,Accept:'application/json',
          'Api-Version-Date':'2026-11-25'}});
      chargePermission.http_status=permissionResponse.status;
      if(permissionResponse.ok){
        const p=await permissionResponse.json();
        // Return only explicit decisions associated with this permission.
        // Never expose an API key, account resource, or arbitrary provider values.
        const decisions=[];
        function visit(v,depth=0){
          if(!v||typeof v!=='object'||depth>5)return;
          if(typeof v['payment:charge']==='boolean')decisions.push(v['payment:charge']);
          if([v.action,v.permission,v.name].includes('payment:charge')){
            for(const key of ['allowed','has_permission','authorized','granted','enabled','has_access'])
              if(typeof v[key]==='boolean')decisions.push(v[key]);
          }
          if(Array.isArray(v)){for(const x of v)visit(x,depth+1);}
          else for(const key of ['data','permissions','actions','results','result'])visit(v[key],depth+1);
        }
        visit(p);
        if(decisions.length&&decisions.every(x=>x===decisions[0])){
          chargePermission.verified=true;chargePermission.allowed=decisions[0];
        }
        chargePermission.response_keys=Object.keys(p||{}).filter(k=>['data','permissions','actions','results','result','payment:charge','allowed','has_permission','authorized','granted'].includes(k));
      }
    }catch{}
    let logAudit={http_status:null,matched_requests:[]};
    if(Number.isSafeInteger(r.payment_attempt_started_at)){
      try{
        const logUrl=new URL('https://sandbox-api.whop.com/api/v1/api_logs');
        logUrl.searchParams.set('account_id',profile.account_id);
        logUrl.searchParams.set('http_method','POST');
        logUrl.searchParams.set('created_after',new Date((r.payment_attempt_started_at-10)*1000).toISOString());
        logUrl.searchParams.set('created_before',new Date((r.payment_attempt_started_at+60)*1000).toISOString());
        logUrl.searchParams.set('first','50');
        const response=await fetcher(logUrl.toString(),{method:'GET',redirect:'manual',
          signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+profile.api_key,
            Accept:'application/json','Api-Version-Date':'2026-11-25'}});
        logAudit.http_status=response.status;
        if(response.ok){
          const logs=await response.json();
          // Only known diagnostic categories; never expose raw request/response bodies.
          const classify=value=>{
            const v=String(value||'').toLowerCase();
            const patterns={token_environment:/token.{0,70}(environment|sandbox|production)|environment.{0,70}token/,
              token_invalid:/confirmation.token.{0,70}(invalid|not found|expired|used)/,
              missing_return_url:/return.url.{0,70}(required|missing)|(?:required|missing).{0,70}return.url/,
              billing_address:/billing.address/,shipping_address:/shipping.address/,
              postal_code:/postal.code/,account_mismatch:/account.{0,70}(mismatch|does not match|invalid)/,
              variant_mismatch:/variant.{0,70}(mismatch|does not match|invalid)/,
              amount_mismatch:/amount.{0,70}(mismatch|does not match|invalid)/,
              payment_method:/payment.method/,unknown_field:/unknown.field|unrecognized.field|additional.properties/,
              permission:/permission|not authorized|forbidden/,card_declined:/card.{0,30}declined/};
            return Object.keys(patterns).filter(k=>patterns[k].test(v));
          };
          logAudit.matched_requests=(Array.isArray(logs.data)?logs.data:[]).filter(x=>
            /payment/i.test(String(x.operation_name||x.path||''))).slice(0,5).map(x=>({
            status:Number.isInteger(x.status)?x.status:null,
            categories:classify(JSON.stringify(x.response_body??x.response??x.error??{})),
            diagnostic_fields:Object.keys(x).filter(k=>['status','operation_name','response_body','response','error','response_status','status_code'].includes(k))
          }));
        }
      }catch{}
    }
    // For an already-created Sandbox order only, read the exact payment and
    // report the masked receipt data through this existing authenticated audit.
    let card_receipt=null,refund_alignment={verified:false,state:'review_required',read_only:true,automatic_refund:false,reason:'REFUND_EVIDENCE_UNAVAILABLE'};
    if(r.state==='order_created'&&/^gid:\/\/shopify\/Order\/\d+$/.test(r.shopify_order_id||'')&&
       /^pay_[A-Za-z0-9]{1,100}$/.test(r.payment_id||'')&&
       r.payment_amount_cents===r.total_cents&&r.payment_variant_id===r.variant_id&&r.currency==='USD'){
      try{
        const res=await fetcher('https://sandbox-api.whop.com/api/v1/payments/'+encodeURIComponent(r.payment_id),{
          method:'GET',redirect:'manual',signal:AbortSignal.timeout(15000),
          headers:{Authorization:'Bearer '+profile.api_key,Accept:'application/json','Api-Version-Date':'2026-11-25'}});
        if(res.ok){
          const p=await res.json();
          const card=p.payment_instrument?.card;
          try{
            const orderRes=await fetcher('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
              method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
              headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
              body:JSON.stringify({query:'query($id:ID!){order(id:$id){id test cancelledAt displayFinancialStatus totalRefundedSet{presentmentMoney{amount currencyCode}} metafield(namespace:"whop_sync",key:"payment_id"){value}}}',variables:{id:r.shopify_order_id}})});
            if(orderRes.ok){
              const o=await orderRes.json();
              if(!o.errors?.length)refund_alignment=inspectSandboxRefundAlignment({record:r,profile,payment:p,order:o.data?.order});
            }
          }catch{}

          if(p.id===r.payment_id&&(p.account_id??p.company?.id??p.company_id)===profile.account_id&&
             p.variant_id===r.variant_id&&p.status==='paid'&&p.substatus==='succeeded'&&
             /^[a-z0-9_ -]{2,25}$/.test(String(card?.brand||''))&&/^\d{4}$/.test(String(card?.last4||''))){
            card_receipt={brand:String(card.brand).toLowerCase(),last4:String(card.last4)};
          }
        }
      }catch{}
    }
    return {ok:true,...base,card_receipt,refund_alignment,charge_permission:chargePermission,log_audit:logAudit,matched_count:rows.length,has_more:data.page_info?.has_next_page===true,
      payments:rows.slice(0,10).map(p=>({id:p.id,status:code(p.status),substatus:code(p.substatus),
        amount:money(p.presentment_total),charged:money(p.amount_charged),
        intent_metadata_matches:p.metadata?.shopify_intent_id===intentId,
        failure_code:code(p.failure_code||p.decline_code||p.error_code)}))};
  }catch{return fail('SANDBOX_AUDIT_UNAVAILABLE');}
}
export async function verifySandboxAuditSignature(store,storeId,intentId,timestamp,signature,now=Math.floor(Date.now()/1000)){
  if(!store?.client_secret||!/^ci_[a-f0-9]{56}$/.test(intentId)||
     !/^\d{10}$/.test(timestamp)||Math.abs(now-Number(timestamp))>120||
     !/^[a-f0-9]{64}$/.test(signature))return false;
  const enc=new TextEncoder();
  const key=await crypto.subtle.importKey('raw',enc.encode(store.client_secret),
    {name:'HMAC',hash:'SHA-256'},false,['verify']);
  return crypto.subtle.verify('HMAC',key,Uint8Array.from(signature.match(/../g),x=>parseInt(x,16)),
    enc.encode('sandbox-payment-audit-v1\n'+storeId+'\n'+intentId+'\n'+timestamp));
}
