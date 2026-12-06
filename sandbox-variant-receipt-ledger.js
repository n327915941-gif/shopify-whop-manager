// Sandbox-only receipt admission. Verifies Whop payment+variant by fresh API
// reads, then CAS-records the payment in the existing Shopify shop metafield.
// No payment creation, orderCreate, webhook queue, or automatic retries.
import {whopApiBase,checkoutReleaseState} from './checkout-environment.js';
import {inspectCheckoutVariantPayment} from './checkout-variant-payment-evidence.js';
import {inspectSandboxVariantPayment} from './sandbox-variant-payment-readonly.js';

const validCi=id=>/^ci_[a-f0-9]{56}$/.test(String(id||''));
const validPay=id=>/^pay_[A-Za-z0-9]{1,100}$/.test(String(id||''));
const denied=(status,reason,extra={})=>({
  ok:false,status,reason,sandbox:true,shopify_order_created:false,
  automatic_order_sync:false,safe_to_create_order:false,...extra
});
const gqlQuery='query($key:String!){shop{id metafield(namespace:"whop_checkout",key:$key){value compareDigest}}}';
const gqlWrite='mutation($m:[MetafieldsSetInput!]!){metafieldsSet(metafields:$m){metafields{id compareDigest}userErrors{code message}}}';
async function shopifyGql(store,query,variables,fetcher){
  const auth=await fetcher('https://'+store.domain+'/admin/oauth/access_token',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({grant_type:'client_credentials',
      client_id:store.client_id,client_secret:store.client_secret})
  });
  if(!auth.ok)throw Error('SHOPIFY_AUTH_REJECTED');
  const token=(await auth.json()).access_token;
  if(typeof token!=='string'||!token)throw Error('SHOPIFY_AUTH_TOKEN_UNAVAILABLE');
  const response=await fetcher(
    'https://'+store.domain+'/admin/api/2026-10/graphql.json',{
      method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
      headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
      body:JSON.stringify({query,variables})
    });
  if(!response.ok)throw Error('SHOPIFY_GRAPHQL_HTTP_'+response.status);
  const payload=await response.json();
  if(!payload?.data||payload.errors?.length)throw Error('SHOPIFY_GRAPHQL_ERRORS');
  return payload.data;
}
async function getWhop(profile,type,id,fetcher,environment){
  const response=await fetcher(whopApiBase(profile,environment)+'/'+type+'/'+
    encodeURIComponent(id),{
      method:'GET',redirect:'manual',signal:AbortSignal.timeout(15000),
      headers:{Authorization:'Bearer '+profile.api_key,Accept:'application/json',
        'Api-Version-Date':'2026-11-25'}
    });
  if(!response.ok)throw Error('WHOP_'+type.toUpperCase()+'_HTTP_'+response.status);
  return response.json();
}
async function admitCheckoutVariantReceipt(
  {env={},storeId,store,profile,intentId,paymentId,diagnosticOnly=false,expectedPaymentChannel=null},fetcher,environment
){
  const production=environment==='production';
  const reject=(status,reason,extra={})=>denied(status,reason,{sandbox:!production,...extra});
  if(production&&!checkoutReleaseState(profile,store,env).production_checkout_enabled)
    return reject(409,'AUTHORIZED_PRODUCTION_RELEASE_REQUIRED');
  if(!validCi(intentId)||!validPay(paymentId)||
     !/^[A-Za-z0-9_-]{1,64}$/.test(String(storeId||''))||
     store?.enabled!==true||(!production&&store?.whop_embed_test_enabled!==true)||
     profile?.enabled!==true||profile?.sandbox!==!production||
     !store?.whop_profile||!profile?.api_key)
    return reject(409,'SANDBOX_RECEIPT_BINDING_INVALID');
  let stage='shopify_read';
  try{
    const data=await shopifyGql(store,gqlQuery,{key:intentId},fetcher);
    const field=data.shop?.metafield;
    if(!data.shop?.id||!field?.value||!field?.compareDigest)
      return reject(404,'SHOPIFY_INTENT_OR_CAS_MISSING');
    const record=JSON.parse(field.value);
    if(record.v!==2||record.store!==storeId||
       record.profile!==store.whop_profile||
       (production?(record.environment!=='production'||record.account_id!==profile.account_id||record.product_id!==profile.product_id):(record.environment!=null&&record.environment!=='sandbox'))||
       !/^[a-f0-9]{64}$/.test(String(record.quote_hash||''))||
       intentId!=='ci_'+record.quote_hash.slice(0,56))
      return reject(409,'SHOPIFY_INTENT_IDENTITY_MISMATCH');
    if(expectedPaymentChannel!==null&&(environment!=='production'||expectedPaymentChannel!=='whop_express'||record.payment_channel!==expectedPaymentChannel))
      return reject(409,'PAYMENT_CHANNEL_MISMATCH');
    if(['variant_payment_verified','order_created'].includes(record.state)){
      const same=record.payment_id===paymentId&&
        record.variant_amount_cents===record.total_cents&&
        record.payment_amount_cents===record.total_cents&&
        record.payment_variant_id===record.variant_id&&
        (record.state!=='order_created'||/^gid:\/\/shopify\/Order\/\d+$/.test(record.shopify_order_id||''))&&
        /^plan_[A-Za-z0-9]+$/.test(String(record.variant_id||''));
      return same?
        {ok:true,status:200,reused:true,state:record.state,
          intent_id:intentId,payment_id:paymentId,
          amount_cents:record.total_cents,sandbox:!production,receipt_recorded:true,
          shopify_order_created:record.state==='order_created',automatic_order_sync:false,
          safe_to_create_order:false}:
        reject(409,'DIFFERENT_OR_INVALID_PAYMENT_ALREADY_RECORDED');
    }
    const expressClaim=production&&record.state==='express_checkout_claimed'&&record.payment_channel==='whop_express';
    if(production?(!expressClaim&&record.state!=='payment_confirmation_submitted'):!['variant_created','payment_confirmation_submitted'].includes(record.state))
      return reject(409,'SHOPIFY_INTENT_LOCKED_OR_ALREADY_USED',{state:record.state});
    // A confirmed token payment already recorded its provider reference.
    // Do not allow a webhook or browser callback to substitute another pay_.
    if(record.state==='payment_confirmation_submitted'&&
       (record.payment_id!==paymentId||
        record.payment_amount_cents!==record.total_cents||
        record.payment_variant_id!==record.variant_id))
      return reject(409,'SUBMITTED_PAYMENT_IDENTITY_MISMATCH');
    if(!/^plan_[A-Za-z0-9]+$/.test(String(record.variant_id||''))||
       record.variant_amount_cents!==record.total_cents)
      return reject(409,'SHOPIFY_VARIANT_AMOUNT_UNVERIFIED');
    stage='provider_read';
    // Neither read can create a payment. Inspect both independent provider resources.
    const [variant,payment]=await Promise.all([
      getWhop(profile,'variants',record.variant_id,fetcher,environment),
      getWhop(profile,'payments',paymentId,fetcher,environment)
    ]);
    stage='evidence';
    const evidence=production?inspectCheckoutVariantPayment({environment,variant,payment,record,profile,intentId,storeId,paymentId}):inspectSandboxVariantPayment({
      variant,payment,record,profile,intentId,storeId,paymentId
    });
    if(!evidence.ok)
      return reject(409,'SANDBOX_RECEIPT_EVIDENCE_REJECTED',{
        blockers:evidence.blockers,read_only:true
      });
    if(diagnosticOnly)return {ok:true,status:200,read_only:true,state:record.state,intent_id:intentId,payment_id:paymentId,amount_cents:evidence.amount_cents,receipt_recorded:false,shopify_order_created:false};
    stage='shopify_cas';
    const next={...record,state:'variant_payment_verified',payment_id:paymentId,
      payment_verified_at:Math.floor(Date.now()/1000),
      payment_amount_cents:evidence.amount_cents,
      payment_variant_id:record.variant_id};
    // A single compareDigest CAS allows exactly one winning update.
    const written=await shopifyGql(store,gqlWrite,{m:[{
      ownerId:data.shop.id,namespace:'whop_checkout',key:intentId,
      type:'json',value:JSON.stringify(next),compareDigest:field.compareDigest
    }]},fetcher);
    if(written.metafieldsSet?.userErrors?.length||
       !written.metafieldsSet?.metafields?.[0]?.id)
      return reject(409,'RECEIPT_LEDGER_COMPARE_AND_SET_REJECTED',{
        locked_for_review:true
      });
    return {ok:true,status:200,state:'variant_payment_verified',sandbox:!production,
      intent_id:intentId,payment_id:paymentId,
      amount_cents:evidence.amount_cents,currency:'USD',
      receipt_recorded:true,shopify_order_created:false,
      automatic_order_sync:false,safe_to_create_order:false,
      next_requirement:'SIGNED_WEBHOOK_AND_ORDER_DEDUP_NOT_YET_IMPLEMENTED'};
  }catch{
    return reject(503,'SANDBOX_RECEIPT_ADMISSION_UNAVAILABLE',{
      stage,manual_reconciliation_required:stage==='shopify_cas',
      automatic_retry_allowed:false
    });
  }
}

export async function admitSandboxVariantReceipt(args,fetcher=fetch){return admitCheckoutVariantReceipt(args,fetcher,'sandbox');}
export async function admitProductionVariantReceipt(args,fetcher=fetch){return admitCheckoutVariantReceipt(args,fetcher,'production');}
