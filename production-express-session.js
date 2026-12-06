import {checkoutReleaseState,whopApiBase} from './checkout-environment.js';
import {verifySandboxBuyerQuoteProof} from './sandbox-buyer-quote-proof.js';
import {validateSandboxOrderFinancialSnapshot} from './sandbox-order-financial-snapshot.js';
import {validateExpressSession} from './production-express-session-preflight.js';
import {normalizeTemplatePaymentPolicy,readProductionTemplatePolicy} from './sandbox-variant-create.js';
import {selectedExpressMethods} from './production-express-policy.js';

const QUERY='query($key:String!){shop{id metafield(namespace:"whop_checkout",key:$key){value compareDigest}}}';
const WRITE='mutation($m:[MetafieldsSetInput!]!){metafieldsSet(metafields:$m){metafields{id compareDigest}userErrors{code message}}}';
async function gql(store,query,variables,fetcher){
  const auth=await fetcher('https://'+store.domain+'/admin/oauth/access_token',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json'},body:JSON.stringify({grant_type:'client_credentials',
      client_id:store.client_id,client_secret:store.client_secret})});
  if(!auth.ok)throw Error('SHOPIFY_AUTH');
  const token=(await auth.json()).access_token;
  if(typeof token!=='string'||!token)throw Error('SHOPIFY_TOKEN');
  const res=await fetcher('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},body:JSON.stringify({query,variables})});
  if(!res.ok)throw Error('SHOPIFY_HTTP');
  const body=await res.json();
  if(!body.data||body.errors?.length)throw Error('SHOPIFY_GRAPHQL');
  return body.data;
}
export function expressClaimRecord(record,now){
  if(record?.state!=='variant_created')return null;
  return {...record,state:'express_checkout_claimed',payment_channel:'whop_express',
    payment_attempt_started_at:now,updated_at:now};
}
export function verifyExpressPlan(plan,record,intentId,storeId,profile){
  const price=String(plan?.initial_price??'');
  if(!/^(?:0|[1-9][0-9]{0,6})(?:\.[0-9]{1,2})?$/.test(price))return false;
  const [whole,fraction='']=price.split('.');
  return plan.id===record.variant_id&&plan.account?.id===profile.account_id&&plan.product?.id===profile.product_id&&
    plan.currency==='usd'&&plan.billing_type==='one_time'&&plan.release_method==='buy_now'&&
    plan.visibility==='hidden'&&plan.unlimited_stock===false&&plan.stock===1&&plan.allow_multiple_quantity===false&&plan.sandbox!==true&&plan.test!==true&&plan.livemode!==false&&
    plan.metadata?.shopify_checkout_environment==='production'&&plan.metadata?.shopify_intent_id===intentId&&
    plan.metadata?.shopify_store_id===storeId&&plan.metadata?.shopify_quote_digest===record.quote_hash&&
    plan.metadata?.shopify_total_cents===String(record.total_cents)&&plan.metadata?.shopify_currency==='USD'&&
    Number(whole)*100+Number(fraction.padEnd(2,'0'))===record.total_cents;
}
// Called only by a signed buyer action. Never release an ambiguous claim.
// The existing card executor requires variant_created, so both channels
// contend for the same Shopify compareDigest. No Whop payment is created here.
export async function claimProductionExpressSession({env,storeId,store,profile,intentId,quoteProof},fetcher=fetch,now=Math.floor(Date.now()/1000)){
  const fail=(reason,extra={})=>({ok:false,reason,automatic_retry_allowed:false,...extra});
  if(!checkoutReleaseState(profile,store,env).production_checkout_enabled)return fail('AUTHORIZED_PRODUCTION_RELEASE_REQUIRED');
  if(!/^ci_[a-f0-9]{56}$/.test(intentId||''))return fail('EXPRESS_INTENT_INVALID');
  let stage='read';
  try{
    const data=await gql(store,QUERY,{key:intentId},fetcher);
    const field=data.shop?.metafield;
    if(!data.shop?.id||!field?.compareDigest||!field.value)return fail('EXPRESS_LEDGER_MISSING');
    const record=JSON.parse(field.value);
    if(record?.v!==2)return fail('EXPRESS_LEDGER_VERSION_INVALID');
    const pre=validateExpressSession({record,intentId,storeId,store,profile,now});
    if(!pre.ok)return fail(pre.reason);
    if(!await verifySandboxBuyerQuoteProof(env,storeId,record.quote_hash,quoteProof,now))return fail('EXPRESS_QUOTE_PROOF_INVALID');
    const financial=validateSandboxOrderFinancialSnapshot(record);
    if(!financial.ok)return fail(financial.reason);
    const response=await fetcher(whopApiBase(profile,'production')+'/variants/'+encodeURIComponent(record.variant_id),{
      method:'GET',redirect:'error',signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+profile.api_key,
        Accept:'application/json','Api-Version-Date':'2026-11-25'}});
    if(!response.ok)return fail('EXPRESS_PLAN_UNVERIFIED');
    const plan=await response.json();
    if(!verifyExpressPlan(plan,record,intentId,storeId,profile))return fail('EXPRESS_PLAN_UNVERIFIED');
    const template=await readProductionTemplatePolicy(profile,fetcher);
    const expressMethods=template.configured?selectedExpressMethods(template.policy):[];
    if(!expressMethods.length)return fail('EXPRESS_NOT_SELECTED_IN_TEMPLATE');
    if(JSON.stringify(normalizeTemplatePaymentPolicy(plan.payment_method_configuration))!==JSON.stringify(template.policy))
      return fail('PRODUCTION_TEMPLATE_CHANGED_REQUOTE_REQUIRED');
    stage='claim';
    const next=expressClaimRecord(record,now);
    const saved=await gql(store,WRITE,{m:[{ownerId:data.shop.id,namespace:'whop_checkout',key:intentId,
      type:'json',value:JSON.stringify(next),compareDigest:field.compareDigest}]},fetcher);
    if(saved.metafieldsSet?.userErrors?.length||!saved.metafieldsSet?.metafields?.[0]?.compareDigest)
      return fail('EXPRESS_CLAIM_REJECTED_OR_UNKNOWN',{locked_for_review:true});
    return {...pre,state:next.state,payment_channel:next.payment_channel,express_methods:expressMethods,payment_attempted:false};
  }catch{return fail('EXPRESS_SESSION_UNAVAILABLE',{locked_for_review:stage==='claim'});}
}
