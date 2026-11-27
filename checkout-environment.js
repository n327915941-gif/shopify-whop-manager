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
export function checkoutReleaseState(profile,store){
  const environment=checkoutEnvironment(profile);
  const sandboxReady=environment==='sandbox'&&profile?.enabled===true&&store?.enabled===true&&store.whop_embed_test_enabled===true;
  return {environment,sandbox_ready:sandboxReady,production_checkout_enabled:false,
    production_authorization_verified:false,
    reason:environment==='unclassified'?'EXPLICIT_ENVIRONMENT_REQUIRED':
      environment==='production'?'AUTHORIZED_PRODUCTION_RELEASE_REQUIRED':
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
