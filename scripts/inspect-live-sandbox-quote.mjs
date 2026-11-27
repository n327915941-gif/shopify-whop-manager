// Read-only financial smoke test: transient Shopify cart and draft calculation only.
// No payment, persisted order, fulfillment, or customer notification.
import {v26ShopifyQuote} from '../v26-shopify-quote.js';
import {v103DraftQuote} from '../shopify-admin-draft-quote.js';
const fail=code=>{console.error('sandbox_quote_failure:',code);process.exit(1);};
let stage='worker_settings';
try{
  const response=await fetch('https://api.cloudflare.com/client/v4/accounts/'+process.env.CF_ACCOUNT+
    '/workers/scripts/whop-to-shopify/settings',{headers:{Authorization:'Bearer '+process.env.CF_API_TOKEN},redirect:'manual'});
  if(!response.ok)fail('CLOUDFLARE_SETTINGS_HTTP_'+response.status);
  const settings=await response.json();
  const binding=settings.result?.bindings?.find(x=>x.name==='SHOPIFY_STORES');
  if(!settings.success||binding?.type!=='plain_text')fail('STORE_CONFIG_UNAVAILABLE');
  const stores=JSON.parse(binding.text);
  const candidates=Object.values(stores).filter(x=>x.enabled===true&&x.whop_embed_test_enabled===true);
  if(candidates.length!==1)fail('EXACTLY_ONE_TEST_STORE_REQUIRED');
  const store=candidates[0];
  if(!/^[a-z0-9-]+\.myshopify\.com$/.test(store.domain))fail('STORE_DOMAIN_INVALID');
  stage='storefront_product_read';
  const productResponse=await fetch('https://'+store.domain+'/api/2026-10/graphql.json',{
    method:'POST',redirect:'manual',headers:{'Content-Type':'application/json',
      ...(store.storefront_access_token?{'X-Shopify-Storefront-Access-Token':store.storefront_access_token}:{})},
    body:JSON.stringify({query:'{ products(first:10){nodes{variants(first:5){nodes{id availableForSale requiresShipping}}}} }'})});
  if(!productResponse.ok)fail('PRODUCT_HTTP_'+productResponse.status);
  const products=await productResponse.json();
  if(products.errors?.length)fail('PRODUCT_GRAPHQL_REJECTED');
  const variant=products.data?.products?.nodes?.flatMap(x=>x.variants?.nodes||[]).find(x=>
    x.availableForSale===true&&x.requiresShipping===true&&/^gid:\/\/shopify\/ProductVariant\/\d+$/.test(x.id));
  if(!variant)fail('NO_AVAILABLE_SHIPPABLE_TEST_VARIANT');
  const cart={items:[{variantId:variant.id.split('/').at(-1),quantity:1}]};
  // Synthetic QA contact; public Ohio Statehouse address. No order or delivery is created.
  const form={email:'sandbox-checkout@example.com',firstName:'Sandbox',lastName:'Test',
    address1:'1 Capitol Square',city:'Columbus',provinceCode:'OH',zip:'43215',phone:'',shippingHandles:[]};
  stage='storefront_initial_quote';
  const initial=await v26ShopifyQuote(store,cart,form);
  if(!initial.shipping_groups?.length||initial.shipping_groups.some(g=>!g.options?.length))
    fail('NO_TEST_SHIPPING_OPTIONS');
  form.shippingHandles=initial.shipping_groups.map(g=>g.selected_handle||g.options[0].handle);
  stage='storefront_shipping_selection';
  const quote=await v26ShopifyQuote(store,cart,form);
  console.log('actual_storefront_shipping_verified:',quote.shipping_complete===true);
  console.log('actual_storefront_item_price_verified:',!!quote.line_price_snapshot);
  console.log('actual_storefront_tax_requires_admin:',quote.requires_admin_tax_calculation===true);
  if(!quote.shipping_complete||!quote.line_price_snapshot)fail('STOREFRONT_FINANCIAL_EVIDENCE_INCOMPLETE');
  stage='admin_draft_calculation';
  const final=await v103DraftQuote(store,cart,form,quote);
  console.log('actual_admin_tax_breakdown_verified:',final.tax_cents===0||!!final.tax_line_snapshot);
  console.log('actual_shopify_amount_equation_verified:',final.amount_equation_verified===true);
  console.log('actual_shopify_payment_quote_ready:',final.payment_reconciliation_ready===true);
  if(!final.payment_reconciliation_ready||!final.amount_equation_verified||
     (final.tax_cents>0&&!final.tax_line_snapshot))fail('FINAL_FINANCIAL_EVIDENCE_INCOMPLETE');
  console.log('actual_quote_smoke_test_passed: True');
}catch(error){
  const code=String(error?.message||'');
  // Only allow known non-sensitive error codes; never print customer data, tokens or raw responses.
  fail(stage+':'+(/^[A-Z0-9_]{3,100}$/.test(code)?code:'PROVIDER_REQUEST_REJECTED'));
}
