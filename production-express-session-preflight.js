// Pure preflight for a production wallet session. No provider calls or payment side effects.
export function validateExpressSession({record, intentId, storeId, store, profile, now=Math.floor(Date.now()/1000)}={}){
  const deny=reason=>({ok:false,reason});
  if(!record||!store||!profile||!/^ci_[a-f0-9]{56}$/.test(intentId||''))return deny('EXPRESS_INTENT_INVALID');
  if(record.environment!=='production'||profile.sandbox!==false||store.enabled!==true||profile.enabled!==true||
     record.store!==storeId||record.profile!==store.whop_profile||record.account_id!==profile.account_id||
     record.product_id!==profile.product_id||!/^biz_[A-Za-z0-9]+$/.test(profile.account_id||'')||
     !/^prod_[A-Za-z0-9]+$/.test(profile.product_id||''))return deny('EXPRESS_BINDING_INVALID');
  if(!/^[a-f0-9]{64}$/.test(record.quote_hash||'')||intentId!=='ci_'+record.quote_hash.slice(0,56))
    return deny('EXPRESS_QUOTE_INVALID');
  if(record.state!=='variant_created'||!Number.isSafeInteger(record.expires_at)||record.expires_at<=now)
    return deny('EXPRESS_INTENT_UNAVAILABLE');
  if(!/^plan_[A-Za-z0-9]+$/.test(record.variant_id||'')||record.currency!=='USD'||
     !Number.isSafeInteger(record.total_cents)||record.total_cents<=0||record.variant_amount_cents!==record.total_cents)
    return deny('EXPRESS_AMOUNT_INVALID');
  const {subtotal_cents,shipping_cents,tax_cents,discount_cents,total_cents}=record;
  if(![subtotal_cents,shipping_cents,tax_cents,discount_cents].every(v=>Number.isSafeInteger(v)&&v>=0)||
     subtotal_cents+shipping_cents+tax_cents-discount_cents!==total_cents)return deny('EXPRESS_AMOUNT_MISMATCH');
  return {ok:true,intent_id:intentId,plan_id:record.variant_id,amount_cents:total_cents,currency:'USD'};
}
