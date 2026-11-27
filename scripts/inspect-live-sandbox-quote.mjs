// Read-only financial smoke test: transient Shopify cart and draft calculation only.
// No payment, persisted order, fulfillment, or customer notification.
import {createHmac} from 'node:crypto';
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
  // Optional additional QA: two real variants, more than one unit,
  // and an alternative shipping option. No intent, Plan, payment or order write.
  if(process.env.VERIFY_MULTI_CART==='true'){
    stage='multi_cart_quote';
    const available=[...new Map(products.data.products.nodes.flatMap(x=>x.variants?.nodes||[])
      .filter(x=>x.availableForSale===true&&x.requiresShipping===true&&/^gid:\/\/shopify\/ProductVariant\/\d+$/.test(x.id))
      .map(x=>[x.id,x])).values()];
    if(available.length<2)fail('SECOND_SHIPPABLE_VARIANT_UNAVAILABLE');
    const multi={items:[{variantId:available[0].id.split('/').at(-1),quantity:2},
      {variantId:available[1].id.split('/').at(-1),quantity:1}]};
    const buyer={...form,shippingHandles:[]};
    const initialMulti=await v26ShopifyQuote(store,multi,buyer);
    if(!initialMulti.shipping_groups?.length||initialMulti.shipping_groups.some(g=>!g.options?.length))
      fail('MULTI_CART_SHIPPING_UNAVAILABLE');
    buyer.shippingHandles=initialMulti.shipping_groups.map(g=>g.options.at(-1).handle);
    const quoted=await v26ShopifyQuote(store,multi,buyer);
    const settled=await v103DraftQuote(store,multi,buyer,quoted);
    const lines=settled.line_price_snapshot?.items;
    if(!settled.shipping_complete||!settled.payment_reconciliation_ready||
       !settled.amount_equation_verified||!Array.isArray(lines)||lines.length!==2||
       !multi.items.every(x=>lines.some(y=>x.variantId===y.variantId&&x.quantity===y.quantity)))
      fail('MULTI_CART_FINANCIAL_EVIDENCE_INCOMPLETE');
    console.log('actual_two_variants_three_units_verified: True');
    console.log('actual_multi_cart_shipping_verified: True');
    console.log('actual_multi_cart_tax_cents:',settled.tax_cents);
    console.log('actual_multi_cart_total_cents:',settled.total_cents);
  }
  // Signed direct Worker smoke test uses precisely the configured sandbox
  // association and actual Shopify quote. Creates at most one test Plan/intent.
  // It never enters card data, creates a charge or writes a Shopify order.
  if(process.env.VERIFY_SIGNED_SANDBOX==='true'){
    const workerHost='https://whop-to-shopify.n327915941.workers.dev';
    const signedCart={currency:'USD',totalCents:final.subtotal_cents,
      items:cart.items.map(x=>({variant_id:x.variantId,quantity:x.quantity}))};
    const signed=path=>{
      const params=new URLSearchParams({shop:store.domain,timestamp:String(Math.floor(Date.now()/1000)),
        path_prefix:'/a/checkouts',data:Buffer.from(JSON.stringify(signedCart)).toString('base64')});
      const message=[...params].map(([k,v])=>k+'='+v).sort().join('');
      params.set('signature',createHmac('sha256',store.client_secret).update(message).digest('hex'));
      return workerHost+path+'?'+params.toString();
    };
    const post=async(path,body)=>{
      const res=await fetch(signed(path),{method:'POST',redirect:'manual',
        headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      const j=await res.json();
      if(!res.ok||j.ok!==true){
        const reason=String(j.reason||'HTTP_'+res.status);
        fail(/^[A-Z0-9_]{3,120}$/.test(reason)?reason:'SIGNED_WORKER_REQUEST_REJECTED');
      }
      return j;
    };
    stage='signed_checkout_intent';
    let intent=await post('/proxy/checkout',{...form,prepare_intent:true});
    if(!/^ci_[a-f0-9]{56}$/.test(intent.intent_id)||!intent.quote_proof||
       intent.amount_cents!==final.total_cents)fail('ACTUAL_INTENT_AMOUNT_MISMATCH');
    stage='signed_whop_sandbox_plan';
    if(intent.state==='quoted'){
      await post('/proxy/sandbox-variant-ensure',{intent_id:intent.intent_id,quote_proof:intent.quote_proof});
      intent=await post('/proxy/checkout',{...form,prepare_intent:true});
    }
    if(intent.state!=='variant_created'||intent.variant_amount_cents!==final.total_cents)
      fail('ACTUAL_SANDBOX_PLAN_AMOUNT_MISMATCH');
    stage='signed_whop_sandbox_readback';
    const readiness=await post('/proxy/sandbox-variant-ready',{
      intent_id:intent.intent_id,quote_proof:intent.quote_proof,buyer:form});
    if(readiness.sandbox!==true||readiness.whop_variant_readback_verified!==true||
       readiness.amount_cents!==final.total_cents||readiness.payment_attempted!==false)
      fail('ACTUAL_WHOP_SANDBOX_READINESS_MISMATCH');
    stage='signed_checkout_status_read';
    const pending=await post('/proxy/sandbox-payment-status',{
      intent_id:intent.intent_id,quote_proof:intent.quote_proof});
    if(pending.state!=='pending'||pending.payment_verified!==false||
       pending.shopify_order_created!==false||pending.amount_cents!==final.total_cents)
      fail('UNPAID_STATUS_MISREPRESENTED');
    console.log('actual_signed_read_only_status_verified: True');
    if(process.env.VERIFY_SANDBOX_ARMED==='true'){
      stage='signed_checkout_card_surface';
      const page=await fetch(signed('/proxy/checkout'),{redirect:'manual'});
      const html=await page.text();
      if(!page.ok||!html.includes('data-sandbox-token-pay-enabled="true"')||
         !html.includes('id="shopify-early-provider-card"'))
        fail('ACTUAL_HOSTED_CARD_OR_TOKEN_CHECKOUT_NOT_ENABLED');
      if(process.env.VERIFY_PAYMENT_UI_FIX==='true'){
        if(html.includes('Secure Shopify cart ·')||
           html.includes('Shopify final quote verified. Verify this exact checkout intent'))
          fail('STALE_CHECKOUT_DEBUG_BANNER_OR_HINT');
        const preview='https://whop-payment-element-preview.n327915941.workers.dev';
        const [previewPage,previewScript]=await Promise.all([
          fetch(preview+'/?embed=1',{cache:'no-store',redirect:'manual'}),
          fetch(preview+'/main.js',{cache:'no-store',redirect:'manual'})
        ]);
        const [css,js]=await Promise.all([previewPage.text(),previewScript.text()]);
        if(!previewPage.ok||!previewScript.ok||
           !css.includes('.pay:disabled{background:#b4c7de;cursor:not-allowed}')||
           !css.includes('background:#1769aa;color:#fff;cursor:pointer')||
           !js.includes('billingDetails')||!js.includes('postal_code')||
           !js.includes('Complete delivery details to continue.'))
          fail('PAYMENT_UI_FIX_NOT_DEPLOYED');
        if(!html.includes('reference-shipping-option')||
           !html.includes('reference-card-heading')||
           !css.includes('.card-panel')||!css.includes('.order-success')||
           !js.includes('Thank you! Your order is confirmed.')||
           !js.includes('shopify-whop-settlement-v1'))
          fail('REFERENCE_CHECKOUT_OR_CONFIRMATION_UI_NOT_DEPLOYED');
        console.log('actual_reference_checkout_and_confirmation_ui_verified: True');
        console.log('actual_checkout_banner_removed: True');
        console.log('actual_payment_button_styles_and_billing_token_bundle_verified: True');
      }
      console.log('actual_hosted_card_surface_and_token_gate_verified: True');
    }
    console.log('actual_signed_shopify_intent_verified: True');
    console.log('actual_whop_sandbox_plan_verified: True');
    console.log('actual_payment_attempted: False');
    console.log('actual_shopify_order_created: False');
  }
}catch(error){
  const code=String(error?.message||'');
  // Only allow known non-sensitive error codes; never print customer data, tokens or raw responses.
  fail(stage+':'+(/^[A-Z0-9_]{3,100}$/.test(code)?code:'PROVIDER_REQUEST_REJECTED'));
}
