// Read-only provider evidence for an authorized production payment integration.
// Does not create or confirm payments, register Shopify transactions, or enable checkout.
const id=(prefix,v)=>typeof v==='string'&&new RegExp('^'+prefix+'_[A-Za-z0-9]{1,100}$').test(v);
function cents(money){
  if(typeof money?.currency!=='string'||money.currency.toUpperCase()!=='USD')return null;
  const raw=String(money.amount??'');
  if(!/^(?:0|[1-9][0-9]{0,8})(?:\.[0-9]{1,2})?$/.test(raw))return null;
  const [whole,fraction='']=raw.split('.');
  return Number(whole)*100+Number(fraction.padEnd(2,'0'));
}
export async function inspectProductionWhopPayment({profile,expected},fetcher=fetch){
  const denied=(reason,extra={})=>({ok:false,reason,read_only:true,payment_attempted:false,
    order_created:false,checkout_enabled:false,...extra});
  if(profile?.enabled!==true||profile.sandbox!==false||
     !id('biz',profile.account_id)||!id('prod',profile.product_id)||
     typeof profile.api_key!=='string'||!profile.api_key)
    return denied('EXPLICIT_PRODUCTION_ACCOUNT_REQUIRED');
  // The expected reference must come from the merchant's trusted transaction
  // record for an approved integration, never an untrusted browser or webhook.
  if(!id('pay',expected?.payment_id)||!id('plan',expected?.variant_id)||
     expected?.account_id!==profile.account_id||expected?.product_id!==profile.product_id||
     expected?.currency!=='USD'||!Number.isSafeInteger(expected?.amount_cents)||
     expected.amount_cents<1||expected.amount_cents>100000000)
    return denied('TRUSTED_PAYMENT_REFERENCE_REQUIRED');
  try{
    const response=await fetcher('https://api.whop.com/api/v1/payments/'+encodeURIComponent(expected.payment_id),{
      method:'GET',redirect:'error',signal:AbortSignal.timeout(15000),
      headers:{Authorization:'Bearer '+profile.api_key,Accept:'application/json','Api-Version-Date':'2026-11-23-3'}
    });
    if(!response.ok)return denied('PROVIDER_READBACK_HTTP_'+response.status,{http_status:response.status});
    const p=await response.json();
    if(p?.id!==expected.payment_id||p?.account_id!==expected.account_id||
       p?.product_id!==expected.product_id||p?.variant_id!==expected.variant_id)
      return denied('PROVIDER_PAYMENT_IDENTITY_MISMATCH');
    if(p.status!=='paid'||p.substatus!=='succeeded'||typeof p.paid_at!=='string'||
       !Number.isFinite(Date.parse(p.paid_at)))
      return denied('PAYMENT_NOT_FINAL_PAID');
    if(cents(p.presentment_total)!==expected.amount_cents)
      return denied('PAYMENT_AMOUNT_OR_CURRENCY_MISMATCH');
    if(cents(p.presentment_refunded_amount)!==0||p.refunded_at!=null||p.auto_refunded===true)
      return denied('PAYMENT_REFUND_EVIDENCE_UNVERIFIED');
    if(p.sandbox===true||p.test===true||p.livemode===false)
      return denied('PROVIDER_TEST_PAYMENT_NOT_ACCEPTED');
    return {ok:true,read_only:true,provider_payment_verified:true,payment_id:p.id,
      amount_cents:expected.amount_cents,currency:'USD',payment_attempted:false,
      order_created:false,checkout_enabled:false};
  }catch{return denied('PROVIDER_READBACK_UNAVAILABLE');}
}
