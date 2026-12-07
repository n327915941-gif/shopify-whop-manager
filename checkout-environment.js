// Shared environment selection. No implicit live checkout fallback.
// This module cannot authorize a charge or change a Shopify order.
const API=Object.freeze({sandbox:'https://sandbox-api.whop.com/api/v1',production:'https://api.whop.com/api/v1'});
export function checkoutEnvironment(profile){
  return profile?.sandbox===true?'sandbox':profile?.sandbox===false?'production':'unclassified';
}
export function whopApiBase(profile,requiredEnvironment){
  const environment=checkoutEnvironment(profile);
  if(!Object.hasOwn(API,environment)||environment!==requiredEnvironment)
    throw Error('WHOP_ENVIRONMENT_MISMATCH');
  return API[environment];
}
// Production remains closed until a separately reviewed and authorized release.
// The merchant's choice of profile is not permission to activate payments.
export function checkoutReleaseState(profile,store,env={}){
  const environment=checkoutEnvironment(profile);
  const sandboxReady=environment==='sandbox'&&profile?.enabled===true&&store?.enabled===true&&store.whop_embed_test_enabled===true;
  // This is an operator-controlled server binding, never a buyer-provided flag.
  // A recorded approval reference is not independently verified by this code.
  // Leave the binding absent until the merchant's approved release is ready.
  let release=null;
  let writeEnabled=false;
  try{
    const legacy=JSON.parse(env.WHOP_PRODUCTION_RELEASE||'null');
    // Preserve the legacy shop's exact configuration and global gate.
    if(legacy?.shop===store?.domain){
      release=legacy;
      writeEnabled=env.WHOP_PRODUCTION_ORDER_WRITE_ENABLED==='true';
    }else{
      const extra=JSON.parse(env.WHOP_PRODUCTION_RELEASES||'{}');
      if(!extra||typeof extra!=='object'||Array.isArray(extra))throw Error('Invalid release registry');
      if(store?.domain&&Object.hasOwn(extra,store.domain)){
        release=extra[store.domain];
        writeEnabled=release?.order_write_enabled===true&&env.WHOP_PRODUCTION_ORDER_WRITE_ENABLED==='true';
      }
    }
  }catch{}
  const productionReady=environment==='production'&&profile?.enabled===true&&store?.enabled===true&&
    release?.enabled===true&&release.shop===store.domain&&release.account_id===profile.account_id&&
    release.product_id===profile.product_id&&release.profile===store.whop_profile&&
    typeof release.approval_reference==='string'&&release.approval_reference.trim().length>=8&&
    writeEnabled;
  return {environment,sandbox_ready:sandboxReady,production_checkout_enabled:productionReady,
    production_release_requested:release?.enabled===true&&release.shop===store?.domain,
    production_release_blockers:[...(environment!=='production'?['PRODUCTION_PROFILE_REQUIRED']:[]),...(profile?.enabled!==true?['WHOP_DISABLED']:[]),...(store?.enabled!==true?['STORE_DISABLED']:[]),...(release?.enabled!==true?['RELEASE_NOT_ENABLED']:[]),...(release?.shop!==store?.domain||release?.account_id!==profile?.account_id||release?.product_id!==profile?.product_id||release?.profile!==store?.whop_profile?['RELEASE_MAPPING_MISMATCH']:[]),...(typeof release?.approval_reference!=='string'||release.approval_reference.trim().length<8?['RELEASE_REFERENCE_REQUIRED']:[]),...(env.WHOP_PRODUCTION_ORDER_WRITE_ENABLED!=='true'?['GLOBAL_ORDER_WRITE_GATE_DISABLED']:[]),...(!writeEnabled?['ORDER_WRITE_GATE_DISABLED']:[])],
    production_authorization_verified:false,production_release_configured:productionReady,
    reason:environment==='unclassified'?'EXPLICIT_ENVIRONMENT_REQUIRED':
      environment==='production'?(productionReady?'PRODUCTION_RELEASE_CONFIGURED':'AUTHORIZED_PRODUCTION_RELEASE_REQUIRED'):
      sandboxReady?'SANDBOX_READY':'SANDBOX_NOT_ENABLED'};
}
// Decimal provider amounts are parsed as integers; no floating point rounding.
export function usdPresentmentCents(money){
  if(String(money?.currency||'').toUpperCase()!=='USD')return null;
  const raw=String(money.amount??'');
  if(!/^(?:0|[1-9][0-9]{0,8})(?:\.[0-9]{1,2})?$/.test(raw))return null;
  const [whole,fraction='']=raw.split('.');
  return Number(whole)*100+Number(fraction.padEnd(2,'0'));
}
