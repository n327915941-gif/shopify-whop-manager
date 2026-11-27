import {buildCheckoutOrderPayload} from './checkout-order-payload.js';
import {checkoutEnvironment,checkoutReleaseState,whopApiBase} from './checkout-environment.js';
import {validateSandboxOrderFinancialSnapshot} from './sandbox-order-financial-snapshot.js';
// Opt-in Sandbox test order writer. Never creates a payment or production order.
// Exact receipt + immutable snapshot -> CAS claim -> one orderCreate -> readback.
// All uncertain writes remain locked for manual reconciliation.
import {inspectCheckoutVariantPayment} from './checkout-variant-payment-evidence.js';
import {prepareSandboxPaidOrderEvidence} from './sandbox-paid-order-evidence.js';
import {openCheckoutCustomer} from './checkout-customer.js';
const READ='query($key:String!){shop{id currencyCode metafield(namespace:"whop_checkout",key:$key){value compareDigest}}}';
const WRITE='mutation($m:[MetafieldsSetInput!]!){metafieldsSet(metafields:$m){metafields{id compareDigest} userErrors{code}}}';
const CREATE='mutation($order:OrderCreateOrderInput!,$options:OrderCreateOptionsInput){orderCreate(order:$order,options:$options){order{id} userErrors{field message}}}';
const VERIFY='query($id:ID!){order(id:$id){id test displayFinancialStatus totalPriceSet{shopMoney{amount currencyCode}} totalTaxSet{shopMoney{amount currencyCode}} totalDiscountsSet{shopMoney{amount currencyCode}} totalShippingPriceSet{shopMoney{amount currencyCode}} lineItems(first:25){nodes{variant{id} quantity originalUnitPriceSet{shopMoney{amount currencyCode}}}} metafield(namespace:"whop_sync",key:"payment_id"){value}}}';
const exactCents=m=>{
  if(m?.currencyCode!=='USD'||!/^\d{1,12}(?:\.\d{1,2})?$/.test(String(m.amount)))return null;
  const [a,b='']=String(m.amount).split('.');
  return Number(a)*100+Number(b.padEnd(2,'0'));
};
const orderFailure=(reason,stage,locked=false)=>({ok:false,reason,stage,sandbox:true,
  shopify_order_created:false,manual_reconciliation_required:locked,automatic_retry_allowed:false});
async function executeCheckoutOrder(environment,{env,storeId,store,profile,intentId,paymentId},fetcher=fetch){
  const fail=(reason,stage,locked=false)=>({...orderFailure(reason,stage,locked),sandbox:environment==='sandbox'});
  const release=checkoutReleaseState(profile,store,env);
  if(environment==='production'&&!release.production_checkout_enabled)
    return fail('AUTHORIZED_PRODUCTION_RELEASE_REQUIRED','gate');
  if((environment==='sandbox'&&(env?.WHOP_SANDBOX_ORDER_WRITE_ENABLED!=='true'||store?.whop_sandbox_order_write_enabled!==true||store?.whop_embed_test_enabled!==true))||
    store?.enabled!==true||profile?.enabled!==true||
    checkoutEnvironment(profile)!==environment||!/^ci_[a-f0-9]{56}$/.test(intentId||'')||
    !/^pay_[A-Za-z0-9]{1,100}$/.test(paymentId||''))
    return fail('SANDBOX_ORDER_WRITE_DISABLED_OR_INVALID','gate');
  let stage='auth',locked=false;
  try{
    const auth=await fetcher('https://'+store.domain+'/admin/oauth/access_token',{
      method:'POST',redirect:'manual',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({grant_type:'client_credentials',client_id:store.client_id,client_secret:store.client_secret}),
      signal:AbortSignal.timeout(15000)});
    if(!auth.ok)throw Error('auth');
    const token=(await auth.json()).access_token;
    if(!token)throw Error('token');
    const gql=async(query,variables)=>{
      const r=await fetcher('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
        method:'POST',redirect:'manual',headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
        body:JSON.stringify({query,variables}),signal:AbortSignal.timeout(20000)});
      if(!r.ok)throw Error('graphql');
      const j=await r.json();if(j.errors?.length||!j.data)throw Error('graphql');return j.data;
    };
    stage='ledger_read';
    const d=await gql(READ,{key:intentId}),f=d.shop?.metafield,r=JSON.parse(f?.value||'null');
    if(!d.shop?.id||d.shop.currencyCode!=='USD'||!f?.compareDigest||r?.v!==2||
      r.store!==storeId||r.profile!==store.whop_profile||!/^([a-f0-9]{64})$/.test(r.quote_hash||'')||
      intentId!=='ci_'+r.quote_hash.slice(0,56)||r.payment_id!==paymentId)
      return fail('ORDER_LEDGER_IDENTITY_INVALID',stage);
    if(environment==='production'&&(r.environment!=='production'||r.account_id!==profile.account_id||r.product_id!==profile.product_id))
      return fail('PRODUCTION_LEDGER_BINDING_INVALID',stage);
    if(r.state==='order_created')return {ok:true,reused:true,shopify_order_created:true,order_id:r.shopify_order_id};
    if(r.state!=='variant_payment_verified')return fail('ORDER_ALREADY_CLAIMED_OR_NOT_PAID',stage,true);
    const financial=validateSandboxOrderFinancialSnapshot(r);
    if(!financial.ok)return fail(financial.reason,'financial_preflight');
    stage='provider_read';
    const get=async(type,id)=>{
      const p=await fetcher(whopApiBase(profile,environment)+'/'+type+'/'+encodeURIComponent(id),{
        headers:{Authorization:'Bearer '+profile.api_key,'Api-Version-Date':'2026-11-25'},
        redirect:'manual',signal:AbortSignal.timeout(15000)});
      if(!p.ok)throw Error('provider');return p.json();
    };
    const [variant,payment]=await Promise.all([get('variants',r.variant_id),get('payments',paymentId)]);
    const evidence=inspectCheckoutVariantPayment({environment,variant,payment,record:r,profile,intentId,storeId,paymentId});
    const tax=r.tax_line_snapshot;
    const verifiedTax=r.tax_cents===0?[]:
      tax?.source==='shopify_admin_draft_calculate'&&Array.isArray(tax.lines)&&
      tax.lines.length>0&&tax.lines.length<=20&&tax.lines.every(x=>
        typeof x.title==='string'&&x.title.trim()&&x.title.length<=200&&
        /^(0(?:\.\d{1,6})?|1(?:\.0{1,6})?)$/.test(String(x.rate))&&
        Number.isSafeInteger(x.amount_cents)&&x.amount_cents>=0)&&
      tax.lines.reduce((n,x)=>n+x.amount_cents,0)===r.tax_cents?tax.lines:null;
    const ds=r.discount_snapshot;
    const verifiedDiscount=r.discount_cents===0?null:
      ds?.source==='shopify_storefront_cart_code_allocation'&&
      ds.type==='one_fixed_item_discount'&&/^[A-Za-z0-9_-]{1,100}$/.test(ds.code||'')&&
      Number.isSafeInteger(ds.amount_cents)&&ds.amount_cents===r.discount_cents&&
      ds.amount_cents>0&&ds.amount_cents<=r.subtotal_cents&&
      r.items?.length===1&&r.items[0].variantId===ds.variant_id?ds:false;
    stage='financial_preflight';
    const p=await prepareSandboxPaidOrderEvidence(env,{record:r,receiptEvidence:evidence,storeId,profile:store.whop_profile});
    if(!evidence.ok||!p.payment_receipt_verified||!p.customer_decrypted_and_validated||
      !p.billing_address_decrypted_and_validated||!p.item_price_evidence_verified||
      !p.shipping_breakdown_verified||!p.total_equation_verified||verifiedTax===null||verifiedDiscount===false)
      return fail('ORDER_FINANCIAL_EVIDENCE_INCOMPLETE',stage);
    const c=await openCheckoutCustomer(env,r.quote_hash,r.sealed_customer);
    const address={firstName:c.firstName,lastName:c.lastName,address1:c.address1,address2:c.address2,
      city:c.city,provinceCode:c.provinceCode,zip:c.zip,countryCode:'US',phone:c.phone};
    const names=String(c.billingName||'').trim().split(/\s+/);
    const billing=c.billingSameAsShipping!==false?address:{
      firstName:names.length>1?names.slice(0,-1).join(' '):'',lastName:names.at(-1),
      address1:c.billingAddress1,address2:c.billingAddress2,city:c.billingCity,
      provinceCode:c.billingProvinceCode,zip:c.billingZip,countryCode:'US'};
    const order=buildCheckoutOrderPayload({environment,record:r,customer:c,address,billing,verifiedTax,verifiedDiscount,intentId,paymentId});
    const cas=async(record,digest)=>{
      const w=await gql(WRITE,{m:[{ownerId:d.shop.id,namespace:'whop_checkout',key:intentId,
        type:'json',value:JSON.stringify(record),compareDigest:digest}]});
      const m=w.metafieldsSet;
      if(m?.userErrors?.length||!m?.metafields?.[0]?.compareDigest)throw Error('cas');
      return m.metafields[0].compareDigest;
    };
    stage='claim';locked=true;
    const pending={...r,state:'order_create_preparing'};
    const digest=await cas(pending,f.compareDigest);
    stage='order_create';
    const created=await gql(CREATE,{order,options:{sendReceipt:false,sendFulfillmentReceipt:false,inventoryBehaviour:'BYPASS'}});
    const id=created.orderCreate?.order?.id;
    if(created.orderCreate?.userErrors?.length||!/^gid:\/\/shopify\/Order\/\d+$/.test(id||''))
      return fail('ORDER_CREATE_UNCERTAIN',stage,true);
    stage='readback';
    const check=(await gql(VERIFY,{id})).order;
    const observedLines=check?.lineItems?.nodes;
    const expectedLines=r.line_price_snapshot.items;
    const itemsVerified=Array.isArray(observedLines)&&observedLines.length===expectedLines.length&&
      expectedLines.every(x=>observedLines.filter(y=>
        y.variant?.id==='gid://shopify/ProductVariant/'+x.variantId&&
        y.quantity===x.quantity&&
        exactCents(y.originalUnitPriceSet?.shopMoney)===x.unit_price_cents).length===1);
    if(check?.id!==id||check.test!==(environment==='sandbox')||check.displayFinancialStatus!=='PAID'||
      check.metafield?.value!==paymentId||check.totalPriceSet?.shopMoney?.currencyCode!=='USD'||
      exactCents(check.totalPriceSet?.shopMoney)!==r.total_cents||
      exactCents(check.totalTaxSet?.shopMoney)!==r.tax_cents||
      exactCents(check.totalDiscountsSet?.shopMoney)!==r.discount_cents||
      exactCents(check.totalShippingPriceSet?.shopMoney)!==r.shipping_cents||!itemsVerified)
      return {...fail('ORDER_READBACK_MISMATCH',stage,true),order_id:id};
    stage='finalize';
    await cas({...pending,state:'order_created',shopify_order_id:id},digest);
    return {ok:true,sandbox:environment==='sandbox',shopify_order_created:true,order_id:id,amount_cents:r.total_cents,
      automatic_retry_allowed:false,fulfillment_ready:false};
  }catch{return fail('SANDBOX_ORDER_EXECUTION_UNAVAILABLE',stage,locked);}
}

// Shared order execution is gated before Shopify authentication or writes.
export async function createSandboxShopifyTestOrder(args,fetcher=fetch){
  return executeCheckoutOrder('sandbox',args,fetcher);
}
export async function createProductionShopifyOrder(args,fetcher=fetch){
  return executeCheckoutOrder('production',args,fetcher);
}
