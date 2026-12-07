import {credentialEnvironment,initializeCredentialSnapshot,readCredentialSnapshot} from './credential-storage.js';
import {shopifyVerification} from './shopify-deployment-verification.js';
import {enhanceAdminHtml} from './admin-v27.js';
import {discoverWhopAccount,discoverProductionTemplates} from './whop-account-discovery.js';
import {discoverShopifyStore,verifyStorefrontToken,verifyStorefrontCart} from './shopify-store-discovery.js';
import {v26ParseCart,v26CartSnapshot} from './shopify-cart-readonly.js';
import {managerAuth,verifyManagerSession,legacyManagerBearerAllowed} from './manager-auth.js';
import {issueMerchantPreviewTicket,verifyMerchantPreviewTicket} from './merchant-preview-ticket.js';
import {processWhopPaymentEvent,routeWhopPaymentEvent} from './whop-order-webhook-gate.js';
import {verifyWhopWebhookSignature} from './whop-webhook-signature.js';
import {checkoutEnvironment,checkoutReleaseState,whopApiBase} from './checkout-environment.js';
import {credentialWriteReady,saveThemeConfirmation,updateCredential,deleteCredentialProfile,credentialRecordRevision,configureProductionRelease,inspectProductionReleaseSettings} from './v27-secrets.js';
import {v26ShopifyQuote,v26WalletRegionalQuote} from './v26-shopify-quote.js';
import {v103DraftQuote} from './shopify-admin-draft-quote.js';
import {sealCheckoutCustomer} from './checkout-customer.js';
import {whopBuyerFromShopifyIntent} from './whop-billing-from-shopify.js';
import {V26_CLIENT_SCRIPT} from './v26-client.js';
import {prepareSandboxCheckoutIntent,prepareProductionCheckoutIntent} from './checkout-intents.js';
import {buildSandboxCheckoutConfiguration} from './whop-dynamic-checkout.js';
import {previewSandboxVariant} from './sandbox-variant-preview.js';
import {createSandboxCartVariant,readProductionTemplatePolicy} from './sandbox-variant-create.js';
import {walletDomainChecks} from './wallet-domain-selfcheck.js';
import {selectedExpressMethods,validateRegionalWalletFinalQuote} from './production-express-policy.js';
import {inspectSandboxVariantPayment} from './sandbox-variant-payment-readonly.js';
import {admitSandboxVariantReceipt,admitProductionVariantReceipt} from './sandbox-variant-receipt-ledger.js';
import {createSandboxShopifyTestOrder,createProductionShopifyOrder} from './sandbox-shopify-order-execute.js';
import {inspectSandboxShopifyOrderReadiness} from './sandbox-shopify-order-readiness.js';
import {prepareSandboxPaidOrderEvidence} from './sandbox-paid-order-evidence.js';
import {planSandboxShopifyOrderClaim} from './sandbox-shopify-order-claim-plan.js';
import {inspectSandboxBuyerPlanReadiness,inspectProductionBuyerPlanReadiness} from './sandbox-variant-buyer-ready.js';
import {ensureBuyerSandboxPlan,ensureBuyerProductionPlan} from './sandbox-variant-buyer-create.js';
import {processSandboxVariantWebhookReceipt,processProductionVariantWebhookReceipt} from './sandbox-variant-webhook-receipt.js';
import {createSandboxPaymentFromToken,createProductionPaymentFromToken} from './sandbox-payment-element-charge.js';
import {readSandboxPaymentStatus,readProductionPaymentStatus} from './sandbox-payment-status.js';
import {auditSandboxPayment,verifySandboxAuditSignature} from './sandbox-payment-audit.js';
import {createSandboxDynamicCheckout} from './sandbox-checkout-create.js';
import {inspectLockedSandboxCheckout} from './sandbox-locked-reconcile.js';
import {verifySandboxDynamicReceipt} from './sandbox-dynamic-receipt.js';
import {DYNAMIC_SANDBOX_ELEMENTS_CLIENT} from './sandbox-dynamic-elements-client.js';
import {SANDBOX_ELEMENTS_CLIENT} from './sandbox-elements-client.js';
const VERSION = 'V26.2.4';
function paymentComponentOrigin(value){
  if(typeof value!=='string'||value==='')throw Error('PAYMENT_COMPONENT_ORIGIN_REQUIRED');
  try{
    const u=new URL(value);
    if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash||u.port||!u.hostname.includes('.'))throw Error('Invalid origin');
    return u.origin;
  }catch{throw Error('INVALID_PAYMENT_COMPONENT_ORIGIN');}
}

const MERCHANT_PREVIEW_CLIENT='<script>'+String.raw`
(()=>{
const q=s=>document.querySelector(s),val=s=>q(s)?.value?.trim()||'',money=n=>Number.isSafeInteger(n)?'USD '+(n/100).toFixed(2):'Not calculated';
const ship=q('#v26-shipping');if(!ship)return;
const status=document.createElement('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.style.cssText='font-size:12px;color:#536579;margin:8px 0';ship.after(status);
let timer,rev=0,handles=[],controller;
const fields={email:'input[placeholder="Email"]',firstName:'input[placeholder="First name"]',lastName:'input[placeholder="Last name"]',address1:'input[placeholder="Address"]',address2:'input[placeholder="Apartment, suite, etc."]',city:'input[placeholder="City"]',provinceCode:'select[aria-label="State"]',zip:'input[placeholder="ZIP code"]',phone:'input[autocomplete="tel"]'};
const form=()=>Object.fromEntries(Object.entries(fields).map(([k,s])=>[k,val(s)]));
const rows=[...document.querySelectorAll('.totalrow')],grand=q('.grand span:last-child'),initialTotal=grand?.textContent;
const setRow=(label,value)=>{const row=rows.find(x=>x.textContent.trim().startsWith(label));if(row)row.lastElementChild.textContent=value;};
function reset(){setRow('Shipping','Enter shipping address');setRow('Estimated taxes','Not calculated');if(grand)grand.textContent=initialTotal;ship.textContent='Enter your shipping address to calculate delivery options.';status.textContent='';}
async function quote(){
const f=form(),r=++rev;controller?.abort();controller=new AbortController();
if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)||!f.lastName||!f.address1||!f.city||!f.provinceCode||!f.zip)return;
status.textContent='Calculating with Shopify…';
try{const res=await fetch(location.pathname+location.search,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({...f,shippingHandles:handles,discountCode:''}),signal:controller.signal});const d=await res.json();if(r!==rev)return;if(!res.ok||d.payment_enabled!==false)throw Error('Quote unavailable');
ship.replaceChildren();const picks=[];for(const group of d.shipping_groups||[]){const select=document.createElement('select');select.setAttribute('aria-label','Shipping method');select.style.cssText='width:100%;padding:10px;border:1px solid #ddd;border-radius:6px;background:#fff;margin:4px 0';
const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Select shipping method';select.append(placeholder);
for(const option of group.options||[]){const el=document.createElement('option');el.value=option.handle;el.textContent=option.title+' · '+money(option.price_cents);select.append(el);}
select.value=group.selected_handle||(group.options?.length===1?group.options[0].handle:'');picks.push(select);ship.append(select);
select.addEventListener('change',()=>{if(picks.every(x=>x.value)){handles=picks.map(x=>x.value);void quote();}});}
if(!picks.length)ship.textContent='No shipping methods available for this address.';
setRow('Subtotal',money(d.subtotal_cents));setRow('Shipping',money(d.shipping_cents));setRow('Estimated taxes',money(d.tax_cents));
if(grand)grand.textContent=money(d.total_cents)+(d.total_estimated?' (estimated)':'');
status.textContent=d.quote_verified?'Shipping and taxes calculated. Payment is not available yet.':'Amounts may be estimated. Payment is not available yet.';
const choices=picks.map(x=>x.value);if(picks.length&&choices.every(Boolean)&&JSON.stringify(choices)!==JSON.stringify(handles)&&(d.shipping_groups||[]).some(g=>!g.selected_handle)){handles=choices;void quote();}
}catch(e){if(r===rev){reset();status.textContent='Unable to calculate delivery. Check your address and try again.';}}}
for(const selector of Object.values(fields)){const input=q(selector);if(!input)continue;const change=()=>{handles=[];rev++;controller?.abort();clearTimeout(timer);reset();timer=setTimeout(quote,650);};input.addEventListener('input',change);input.addEventListener('change',change);}
})();`+'</script>';
const reply = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff'
    }
  });
const own = (o, k) =>
  Object.prototype.hasOwnProperty.call(o, k);
function parse(raw) {
  if (typeof raw !== 'string') {
    throw Error('Secret string required');
  }
  const o = JSON.parse(raw);
  if (!o || typeof o !== 'object' || Array.isArray(o)) {
    throw Error('Object required');
  }
  return o;
}
const valid = v =>
  typeof v === 'string' && /^[\x21-\x7e]+$/.test(v);
// One source of truth for Sandbox storefront routing and configuration diagnostics.
// This does not grant payment permission or enable production checkout.
function productionPaymentReleaseReady(store,profile,env){
  return checkoutReleaseState(profile,store,env).production_checkout_enabled===true&&
    typeof profile?.webhook_secret==='string'&&profile.webhook_secret.length>0&&
    typeof env.WHOP_ORDER_QUEUE?.send==='function';
}
function checkoutRouteReadiness(store,profile,env){
  const release=checkoutReleaseState(profile,store,env);
  const productionReady=productionPaymentReleaseReady(store,profile,env);
  const gate=(field,actual,location)=>({field,actual,expected:true,passed:actual===true,location});
  const checks=[
    gate('whop_embed_test_enabled',store?.whop_embed_test_enabled===true,'SHOPIFY_STORES'),
    gate('whop_token_payment_enabled',store?.whop_token_payment_enabled===true,'SHOPIFY_STORES'),
    gate('whop_sandbox_order_write_enabled',store?.whop_sandbox_order_write_enabled===true,'SHOPIFY_STORES'),
    gate('enabled',profile?.enabled===true,'WHOP_ACCOUNTS'),
    gate('sandbox',profile?.sandbox===true,'WHOP_ACCOUNTS'),
    gate('WHOP_SANDBOX_TOKEN_PAYMENTS_ENABLED',env.WHOP_SANDBOX_TOKEN_PAYMENTS_ENABLED==='true','Cloudflare Worker'),
    gate('WHOP_SANDBOX_ORDER_WRITE_ENABLED',env.WHOP_SANDBOX_ORDER_WRITE_ENABLED==='true','Cloudflare Worker'),
    gate('WHOP_ORDER_QUEUE',typeof env.WHOP_ORDER_QUEUE?.send==='function','Cloudflare Queue')
  ];
  const blockers=checks.filter(x=>!x.passed).map(x=>x.location+': '+x.field);
  // Navigation is independent of Sandbox payment and order execution readiness.
  const sandboxReady=release.sandbox_ready;
  const sandboxExecutionReady=sandboxReady&&blockers.length===0;
  return {environment:release.environment,sandboxReady,sandboxExecutionReady,checks,blockers,
    entry:sandboxReady?'whop_sandbox':release.environment==='production'?(productionReady?'whop_production':'whop_production_unavailable'):'whop_checkout_unavailable',
    productionCheckoutEnabled:productionReady,
    productionReason:release.environment==='production'?(productionPaymentReleaseReady(store,profile,env)?'PRODUCTION_RELEASE_CONFIGURED':'AUTHORIZED_PRODUCTION_RELEASE_REQUIRED'):null};
}
// Isolated, synthetic QA only. No provider charge, token, or order APIs.
function productionQaQuote(input){
  const keys=['subtotal_cents','shipping_cents','tax_cents','discount_cents','expected_total_cents'];
  if(!input||typeof input!=='object'||Array.isArray(input)||
     Object.keys(input).length!==keys.length||keys.some(k=>!own(input,k)||!Number.isSafeInteger(input[k])||input[k]<0||input[k]>10000000))return null;
  const total=input.subtotal_cents+input.shipping_cents+input.tax_cents-input.discount_cents;
  if(input.discount_cents>input.subtotal_cents||total<100||total>10000000||total!==input.expected_total_cents)return null;
  return {currency:'USD',total_cents:total,synthetic:true};
}
// 账户配置
function config(env) {
  const stores = parse(env.SHOPIFY_STORES);
  const whops = parse(env.WHOP_ACCOUNTS);
  const domains = new Set();
  for (const [id, w] of Object.entries(whops)) {
    if (
      !/^[\w-]+$/.test(id) ||
      !w ||
      !/^biz_[a-zA-Z0-9]+$/.test(w.account_id) ||
      !/^prod_[a-zA-Z0-9]+$/.test(w.product_id) ||
      !valid(w.api_key) ||
      !valid(w.webhook_secret) ||
      typeof w.enabled !== 'boolean'
    ) {
      throw Error('Invalid Whop profile: ' + id);
    }
  }
  for (const [id, s] of Object.entries(stores)) {
    if (
      !/^[\w-]+$/.test(id) ||
      !s ||
      typeof s.domain !== 'string' ||
      !/^[a-z0-9-]+\.myshopify\.com$/.test(s.domain) ||
      domains.has(s.domain) ||
      !valid(s.client_id) ||
      !valid(s.client_secret) ||
      !(own(whops, s.whop_profile) || (s.whop_profile === '' && s.enabled === false && s.whop_embed_test_enabled !== true && s.enable_order_import !== true && s.enable_webhook_order_sync !== true)) ||
      typeof s.enabled !== 'boolean'
    ) {
      throw Error('Invalid Shopify profile: ' + id);
    }
    domains.add(s.domain);
  }
  return { stores, whops };
}
// 管理员授权
async function mappedVariantSnapshot(p, items) {
        const r = await fetch('https://'+p.domain+'/admin/oauth/access_token',{
          method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'Content-Type':'application/json'},
          body:JSON.stringify({grant_type:'client_credentials',client_id:p.client_id,client_secret:p.client_secret})
        });
        if (!r.ok) throw Error('Shopify token request failed: '+r.status);
        const t = await r.json();
        if (typeof t.access_token !== 'string' || !t.access_token) throw Error('Missing token');
        const g = await fetch('https://'+p.domain+'/admin/api/2026-10/graphql.json',{
          method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'Content-Type':'application/json','X-Shopify-Access-Token':t.access_token},
          body:JSON.stringify({query:'query($ids:[ID!]!){shop{currencyCode} nodes(ids:$ids){... on ProductVariant{id title price inventoryQuantity inventoryPolicy product{title status}}}}',variables:{ids:[...items.keys()]}})
        });
        if (!g.ok) throw Error('Shopify query failed: '+g.status);
        const j = await g.json();
        if (j.errors?.length || !Array.isArray(j.data?.nodes) || !j.data?.shop?.currencyCode) throw Error('Invalid Shopify query response');
        const nodes = new Map(j.data.nodes.filter(n=>n?.id).map(n=>[n.id,n]));
        const rows = [...items].map(([gid,quantity])=>{
          const n = nodes.get(gid);
          const stock = Number.isSafeInteger(n?.inventoryQuantity) ? n.inventoryQuantity : null;
          const policy = n?.inventoryPolicy ?? null;
          const stock_status = !n ? 'not_found' : n.product?.status !== 'ACTIVE' ? 'inactive' : stock === null ? 'unknown' : stock >= quantity ? 'aggregate_sufficient' : policy === 'CONTINUE' ? 'oversell_policy' : 'aggregate_insufficient';
          return {variant_id:gid,quantity,found:!!n,product:n?.product?.title??null,variant:n?.title??null,product_status:n?.product?.status??null,base_unit_price:n?.price??null,inventory_quantity:stock,inventory_policy:policy,stock_status};
        });
  return {rows, currency:j.data.shop.currencyCode};
}

async function authorized(req, env) {
  if (
    typeof env.ADMIN_TOKEN !== 'string' ||
    env.ADMIN_TOKEN.length < 32
  ) {
    return false;
  }
  const supplied=req.headers.get('Authorization')||'';
  if(/^Bearer mgr[1234]\./.test(supplied))return verifyManagerSession(env,supplied.slice(7));
  if(!await legacyManagerBearerAllowed(env))return false;
  const e = new TextEncoder();
  const k = await crypto.subtle.importKey(
    'raw',
    e.encode(env.ADMIN_TOKEN),
    {
      name: 'HMAC',
      hash: 'SHA-256'
    },
    false,
    ['sign', 'verify']
  );
  const sig = await crypto.subtle.sign(
    'HMAC',
    k,
    e.encode('Bearer ' + env.ADMIN_TOKEN)
  );
  return crypto.subtle.verify(
    'HMAC',
    k,
    sig,
    e.encode(req.headers.get('Authorization') || '')
  );
}
// Shopify / Whop API 连接检测
async function test(kind, p) {
  let stage = 'config';
  try {
    if (
      kind === 'shopify' &&
      [
        'example.myshopify.com',
        'your-store.myshopify.com'
      ].includes(p.domain)
    ) {
      return {
        connected: false,
        diagnostic: 'PLACEHOLDER_DOMAIN'
      };
    }
    stage = kind === 'shopify'
      ? 'shopify_access_token'
      : 'whop_product_request';
    const r = await fetch(
      kind === 'shopify'
        ? 'https://' + p.domain + '/admin/oauth/access_token'
        : (p.sandbox===true?'https://sandbox-api.whop.com/api/v1/products/':'https://api.whop.com/api/v1/products/') +
          encodeURIComponent(p.product_id),
      {
        redirect: 'manual',
        signal: AbortSignal.timeout(15000),
        ...(kind === 'shopify'
          ? {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json'
              },
              body: JSON.stringify({
                grant_type: 'client_credentials',
                client_id: p.client_id,
                client_secret: p.client_secret
              })
            }
          : {
              headers: {
                Authorization: 'Bearer ' + p.api_key,
                Accept: 'application/json',
                'Api-Version-Date': '2026-11-23-3'
              }
            })
      }
    );
    if (!r.ok) {
      return {
        connected: false,
        stage,
        http_status: r.status,
        diagnostic:
          r.status >= 300 && r.status < 400
            ? 'REDIRECT_BLOCKED'
            : 'UPSTREAM_HTTP_ERROR'
      };
    }
    stage = 'response';
    const d = await r.json();
    if (kind === 'shopify') {
      return {
        connected:
          typeof d.access_token === 'string' &&
          !!d.access_token,
        http_status: r.status,
        scope: d.scope ?? null,
        expires_in: d.expires_in ?? null
      };
    }
    // Current native API returns account.id; older responses may use company.
    const owners=[d.account?.id,d.account_id,d.company?.id,d.company_id]
      .filter(v=>typeof v==='string'&&/^biz_[A-Za-z0-9]+$/.test(v));
    const ownershipStatus=owners.length===0?'not_returned':
      owners.every(id=>id===p.account_id)?'matched':'mismatch';
    return {
      connected: d.id === p.product_id,
      http_status: r.status,
      product_verified: d.id === p.product_id,
      account_ownership_verified: d.id===p.product_id&&ownershipStatus==='matched',
      ownership_status: ownershipStatus
    };
  } catch (e) {
    return {
      connected: false,
      stage,
      diagnostic:
        e.name === 'TimeoutError' ||
        e.name === 'AbortError'
          ? 'REQUEST_TIMEOUT'
          : 'UPSTREAM_EXCEPTION',
      error_type: e.name
    };
  }
}
// Shopify 应用安装检测
async function installationTest(p) {
  try {
    const r = await fetch(
      'https://' + p.domain + '/admin/oauth/access_token',
      {
        method: 'POST',
        redirect: 'manual',
        signal: AbortSignal.timeout(15000),
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          grant_type: 'client_credentials',
          client_id: p.client_id,
          client_secret: p.client_secret
        })
      }
    );
    if (!r.ok) {
      return {
        installation_verified: false,
        stage: 'token',
        http_status: r.status
      };
    }
    const d = await r.json();
    if (!d.access_token) {
      return {
        installation_verified: false,
        stage: 'token'
      };
    }
    const g = await fetch(
      'https://' + p.domain +
      '/admin/api/2026-10/graphql.json',
      {
        method: 'POST',
        redirect: 'manual',
        signal: AbortSignal.timeout(15000),
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Access-Token': d.access_token
        },
        body: JSON.stringify({
          query: `{
            shop {
              myshopifyDomain
            }
            currentAppInstallation {
              id
              accessScopes {
                handle
              }
            }
          }`
        })
      }
    );
    if (!g.ok) {
      return {
        installation_verified: false,
        stage: 'graphql',
        http_status: g.status
      };
    }
    const j = await g.json();
    const a = j.data?.currentAppInstallation;
    const domain = j.data?.shop?.myshopifyDomain;
    return {
      installation_verified:
        !!a?.id &&
        domain === p.domain &&
        !j.errors?.length,
      domain: domain ?? null,
      scopes:
        a?.accessScopes?.map(x => x.handle) ?? [],
      graphql_errors: !!j.errors?.length,
      theme_embed_verified: false
    };
  } catch (e) {
    return {
      installation_verified: false,
      error_type: e.name
    };
  }
}
// Shopify 订单只读查询
async function orderRead(p, audit = false, paymentId = null) {
  try {
    const r = await fetch(
      'https://' + p.domain + '/admin/oauth/access_token',
      {
        method: 'POST',
        redirect: 'manual',
        signal: AbortSignal.timeout(15000),
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          grant_type: 'client_credentials',
          client_id: p.client_id,
          client_secret: p.client_secret
        })
      }
    );
    if (!r.ok) {
      return {
        connected: false,
        stage: 'token',
        http_status: r.status
      };
    }
    const d = await r.json();
    if (
      typeof d.access_token !== 'string' ||
      !d.access_token
    ) {
      return {
        connected: false,
        stage: 'token'
      };
    }
    const query = `{
      orders(
        first: 10,
        sortKey: CREATED_AT,
        reverse: true
      ) {
        nodes {
          id
          name
          createdAt
          displayFinancialStatus
          displayFulfillmentStatus
          totalDiscountsSet { shopMoney { amount currencyCode } }
          totalShippingPriceSet { shopMoney { amount currencyCode } }
          totalTaxSet { shopMoney { amount currencyCode } }
          subtotalPriceSet { shopMoney { amount currencyCode } }
          totalPriceSet {
            shopMoney {
              amount
              currencyCode
            }
          }
          ${
            audit
              ? 'link: metafield(namespace: "whop_sync", key: "payment_id") { value }'
              : ''
          }
        }
        pageInfo {
          hasNextPage
        }
      }
    }`;
    const g = await fetch(
      'https://' + p.domain +
      '/admin/api/2026-10/graphql.json',
      {
        method: 'POST',
        redirect: 'manual',
        signal: AbortSignal.timeout(15000),
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Access-Token': d.access_token
        },
        body: JSON.stringify({ query })
      }
    );
    if (!g.ok) {
      return {
        connected: false,
        stage: 'orders',
        http_status: g.status
      };
    }
    const j = await g.json();
    if (
      j.errors?.length ||
      !Array.isArray(j.data?.orders?.nodes)
    ) {
      return {
        connected: false,
        stage: 'orders',
        graphql_errors: true
      };
    }
    if (audit) {
      const nodes = j.data.orders.nodes;
      const counts = new Map();
      for (const n of nodes) {
        const v = n.link?.value;
        if (typeof v === 'string' && v.trim()) {
          counts.set(v, (counts.get(v) || 0) + 1);
        }
      }
      return {
        connected: true,
        whop_profile: p.whop_profile,
        read_only: true,
        order_link_verified: false,
        deduplication: false,
        scope: 'latest_10_orders_only',
        final_checkout_amount_verified: false,
        persistent_deduplication: false,
        amount_source: 'existing_shopify_order_snapshot',
        exact_payment_candidates: paymentId ? nodes.filter(n=>n.link?.value===paymentId).map(n=>({id:n.id,name:n.name,amount:n.totalPriceSet?.shopMoney?.amount,currency:n.totalPriceSet?.shopMoney?.currencyCode})) : null,
        metafield: 'whop_sync.payment_id',
        scanned: nodes.length,
        linked_candidates: nodes.filter(
          n =>
            typeof n.link?.value === 'string' &&
            n.link.value.trim()
        ).length,
        duplicate_candidates: [...counts.values()]
          .filter(n => n > 1).length,
        orders: nodes.map(n => ({
          id: n.id,
          name: n.name,
          financial_status: n.displayFinancialStatus,
          amount: n.totalPriceSet?.shopMoney?.amount,
          currency:
            n.totalPriceSet?.shopMoney?.currencyCode,
          recorded_subtotal: n.subtotalPriceSet?.shopMoney ?? null,
          recorded_discount: n.totalDiscountsSet?.shopMoney ?? null,
          recorded_shipping: n.totalShippingPriceSet?.shopMoney ?? null,
          recorded_tax: n.totalTaxSet?.shopMoney ?? null,
          link_present: !!n.link?.value,
          duplicate_candidate:
            (counts.get(n.link?.value) || 0) > 1
        })),
        has_more: j.data.orders.pageInfo.hasNextPage
      };
    }
    return {
      connected: true,
      whop_profile: p.whop_profile,
      order_link_verified: false,
      orders: j.data.orders.nodes,
      has_more: j.data.orders.pageInfo.hasNextPage,
      read_only: true
    };
  } catch (e) {
    return {
      connected: false,
      error_type: e.name
    };
  }
}
// 经典管理界面
const PAGE = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport"
      content="width=device-width,initial-scale=1">
<title>Shopify × Whop Manager</title>
<style>
* {
  box-sizing: border-box;
}
body {
  font: 15px system-ui,sans-serif;
  background: #f3f5f8;
  color: #172333;
  margin: 0;
}
main {
  max-width: 1050px;
  margin: 40px auto;
  padding: 20px;
}
section {
  background: white;
  border: 1px solid #dde3eb;
  border-radius: 12px;
  padding: 22px;
  margin: 16px 0;
}
h1 {
  font-size: 28px;
}
h2 {
  font-size: 19px;
}
input, button {
  font: inherit;
  padding: 10px 14px;
  border: 1px solid #c8d0da;
  border-radius: 7px;
}
input {
  width: min(100%,420px);
}
button {
  background: #234e80;
  color: white;
  cursor: pointer;
}
button:disabled {
  opacity: .5;
}
article {
  border-top: 1px solid #e5e9ef;
  padding: 16px 0;
  overflow-wrap: anywhere;
}
pre {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  background: #f4f6f9;
  padding: 12px;
}
small {
  color: #566477;
}
#status {
  white-space: pre-wrap;
}
</style>
</head>
<body>
<main>
<nav>
  <a href="/manager">经典模式</a>
  |
  <a href="/dashboard">可视化模式</a>
</nav>
<h1>Shopify × Whop Manager</h1>
<p><a href="/checkout-preview" target="_blank" rel="noopener noreferrer">结账布局演示（静态，不加载 Whop）</a> · 真实 Whop 收银请从对应 Shopify 店铺的购物车 Checkout 按钮进入。</p>
<small>
${VERSION} · 前后端通信诊断 · 订单只读查询
· 无 D1 / KV · 收款未启用
</small>
<section>
  <h2>管理授权</h2>
  <input
    id="token"
    type="password"
    placeholder="日常密码 / 原 ADMIN_TOKEN"
    autocomplete="current-password"
  >
  <button id="login">登录 / 刷新</button>
  <button id="logout">退出</button>
  <p id="status" role="status"></p>
</section>
<section id="managerTotpChallenge" hidden>
  <h2>双重身份验证</h2>
  <p>密码验证成功，请输入 Google Authenticator 六位验证码，或使用一次性恢复码。</p>
  <label for="managerTotpCode">六位验证码 / 恢复码</label>
  <input id="managerTotpCode" type="text" inputmode="numeric" maxlength="32" autocomplete="one-time-code" autocapitalize="off" spellcheck="false">
  <button type="button" id="managerTotpVerify">验证并登录</button>
  <button type="button" id="managerTotpUseRecovery">使用恢复码</button>
  <button type="button" id="managerTotpCancel">返回密码登录</button>
  <p id="managerTotpFeedback" role="status"></p>
</section>
<section id="accounts" hidden>
  <h2>Shopify × Whop 账户关联总览</h2>
  <p id="summary"></p>
  <div id="links"></div>
  <button id="batch">一键检测全部账户</button>
  <pre id="batchOut" hidden></pre>
  <section>
    <h2>系统综合健康检测中心</h2>
    <select id="healthStore" aria-label="选择店铺"></select>
    <button id="healthCheck">开始综合检测</button>
    <div id="healthStatus" role="status"></div>
    <pre id="healthOut" hidden></pre>
    <h2>商品与购物车只读诊断</h2>
    <p>每行填写 Variant ID,数量（最多20种商品）。查询库存汇总与基础标价，不代表渠道可售库存或最终结账金额。</p>
    <textarea id="cartInput" rows="5" aria-label="商品规格与数量" placeholder="123456789,1"></textarea>
    <button id="cartCheck">核验商品与数量</button>
    <button id="previewCheck">生成动态订单预演</button>
    <p>使用上方商品输入与实时基础标价，仅供内部核对，不是结账报价。</p>
    <pre id="previewOut" hidden></pre>
    <pre id="cartOut" hidden></pre>
    <h2>已有订单金额与重复关联检查</h2>
    <p>仅检查最近10笔可访问订单及其金额快照，不是实时结账报价，也不保证全局防重复。</p>
    <button id="recordCheck">检查已有订单</button>
    <pre id="recordOut" hidden></pre>
    <h2>模拟支付与订单预演</h2>
    <p>固定 USD 测试数据，不访问支付接口、不创建订单。重复事件仅在单次测试内模拟。</p>
    <button id="simulationCheck">运行全部模拟测试</button>
    <pre id="simulationOut" hidden></pre>
    <h2>Whop 支付记录只读诊断</h2>
    <p>使用上方选定店铺的绑定账户。仅查询已有支付，不创建支付或订单。无商品映射时预演自定义商品；缺少收货地址时禁止发货。店铺可配置 use_billing_as_shipping: true，将账单地址作为候选，仍需客户确认；仅显示字段存在状态。商品映射可在 SHOPIFY_STORES 的 variant_mapping 中配置（Whop plan ID 对应 Shopify 数字 Variant ID），V21 查询时实时核验目标规格是否存在及商品状态；库存仅为汇总快照。</p>
    <input id="paymentInput" placeholder="pay_..." aria-label="Payment ID">
    <button id="paymentCheck">查询支付与订单关联</button>
    <pre id="paymentOut" hidden></pre>
    <h2>外部订单导入（V25 兼容模块）</h2><p>仅支持已核实零运费、零税、零折扣的独立商品。地址待确认，不自动发货。</p><button id="v25Preview">导入安全检查</button><button id="v25Create">正式导入</button>
  </section>
  <p>
    <small>
      仅显示授权配置关系，不代表真实订单或付款关联已验证。
    </small>
  </p>
  <h2>Shopify 店铺 <span id="sc"></span></h2>
  <div id="stores"></div>
  <h2>Whop 账户 <span id="wc"></span></h2>
  <div id="whops"></div>
</section>
</main>
<script>
let token = '';
let generation = 0;
let pendingTotp=null;
const SESSION_KEY = 'shopify-whop-admin-session';
function savedToken() {
  try {
    return sessionStorage.getItem(SESSION_KEY) || '';
  } catch {
    return '';
  }
}
function saveToken(t) {
  try {
    if (t) {
      sessionStorage.setItem(SESSION_KEY,t);
    } else {
      sessionStorage.removeItem(SESSION_KEY);
    }
  } catch {}
}
const $ = id => document.getElementById(id);
async function api(path,t) {
  const r = await fetch(path,{
    headers: {
      Authorization: 'Bearer ' + t
    },
    cache: 'no-store',
    redirect: 'error'
  });
  const d = await r.json();
  if (r.status === 401 && t === token) {
    logout();
    $('status').textContent = '授权已失效，请重新登录';
  }
  if (!r.ok) {
    throw Error(d.error || 'HTTP ' + r.status);
  }
  return d;
}
function renderLinks(d) {
  const root = $('links');
  root.replaceChildren();
  $('summary').textContent =
    'Shopify 店铺 ' + d.stores.length +
    ' 个 | Whop 账户 ' + d.whops.length +
    ' 个 | 配置关联 ' + d.stores.filter(s=>d.whops.some(w=>w.id===s.whop_profile)).length + ' 条';
  for (const s of d.stores) {
    const w = d.whops.find(
      x => x.id === s.whop_profile
    );
    const row = document.createElement('article');
    row.textContent =
      s.id + ' | ' + s.domain +
      ' → ' + (s.whop_profile || '暂未关联') +
      ' | ' + (w?.name || (s.whop_profile?'未知账户':'未选择 Whop')) +
      ' | ' +
      (
        !s.whop_profile
          ? '暂未关联'
          : !w
          ? '关联账户不存在'
          : !s.enabled
            ? '店铺已停用'
            : !w.enabled
              ? '关联账户已停用'
              : '配置关联正常（连接需单独检测）'
      );
    root.append(row);
  }
  for (const w of d.whops) {
    const row = document.createElement('p');
    row.textContent =
      w.id + ' 反向关联：' +
      (
        d.stores
          .filter(s => s.whop_profile === w.id)
          .map(s => s.id + ' (' + s.domain + ')')
          .join('；') || '无关联店铺'
      );
    root.append(row);
  }
}
function render(items,kind) {
  const root = $(
    kind === 'shopify' ? 'stores' : 'whops'
  );
  root.replaceChildren();
  for (const item of items) {
    const row = document.createElement('article');
    const label = document.createElement('p');
    const button = document.createElement('button');
    const out = document.createElement('pre');
    label.textContent =
      item.id + ' | ' +
      (item.domain || item.name || '') +
      (
        item.whop_profile
          ? ' | 绑定 ' + item.whop_profile
          : ''
      ) +
      ' | ' +
      (item.enabled ? '启用' : '停用');
    button.textContent = '测试连接';
    button.disabled = !item.enabled;
    out.hidden = true;
    button.onclick = async () => {
      const g = generation;
      button.disabled = true;
      out.hidden = false;
      out.textContent = '测试中…';
      try {
        const d = await api(
          '/admin/test/' + kind +
          '?id=' + encodeURIComponent(item.id),
          token
        );
        if (g === generation) {
          out.textContent = JSON.stringify(d,null,2);
        }
      } catch (e) {
        if (g === generation) {
          out.textContent = e.message;
        }
      } finally {
        button.disabled = !item.enabled;
      }
    };
    row.append(label,button,out);
    if (kind === 'shopify') {
      const install = document.createElement('button');
      const proxy = document.createElement('button');
      const hint = document.createElement('p');
      const orders = document.createElement('button');
      const audit = document.createElement('button');
      install.textContent = '检测应用安装';
      install.disabled = !item.enabled;
      install.onclick = async () => {
        const g = generation;
        install.disabled = true;
        out.hidden = false;
        out.textContent = '检测中…';
        try {
          const d = await api(
            '/admin/installation?id=' +
            encodeURIComponent(item.id),
            token
          );
          if (g === generation) {
            out.textContent = JSON.stringify(d,null,2);
          }
        } catch (e) {
          if (g === generation) {
            out.textContent = e.message;
          }
        } finally {
          install.disabled = !item.enabled;
        }
      };
      proxy.textContent = '打开代理测试';
      proxy.disabled = !item.enabled;
      proxy.onclick = () => window.open(
        'https://' + item.domain +
        '/a/checkouts/proxy/diagnostic',
        '_blank',
        'noopener,noreferrer'
      );
      hint.textContent =
        '代理测试需在新窗口确认 proxy_verified=true；' +
        '当前不保存历史结果。';
      orders.textContent = '查询最近订单';
      orders.disabled = !item.enabled;
      orders.onclick = async () => {
        const g = generation;
        orders.disabled = true;
        out.hidden = false;
        out.textContent = '查询中…';
        try {
          const d = await api(
            '/admin/orders?id=' +
            encodeURIComponent(item.id),
            token
          );
          if (g === generation) {
            out.textContent = JSON.stringify(d,null,2);
          }
        } catch (e) {
          if (g === generation) {
            out.textContent = e.message;
          }
        } finally {
          orders.disabled = !item.enabled;
        }
      };
      audit.textContent = '订单关联诊断';
      audit.disabled = !item.enabled;
      audit.onclick = async () => {
        const g = generation;
        audit.disabled = true;
        out.hidden = false;
        out.textContent = '诊断中…';
        try {
          const d = await api(
            '/admin/order-audit?id=' +
            encodeURIComponent(item.id),
            token
          );
          if (g === generation) {
            out.textContent = JSON.stringify(d,null,2);
          }
        } catch (e) {
          if (g === generation) {
            out.textContent = e.message;
          }
        } finally {
          audit.disabled = !item.enabled;
        }
      };
      row.append(
        install,
        proxy,
        orders,
        audit,
        hint
      );
    } else {
      const hook = document.createElement('p');
      hook.textContent =
        'Webhook 诊断地址：' +
        location.origin +
        '/webhook/' +
        encodeURIComponent(item.id) +
        '（仅测试，不同步订单）';
      row.append(hook);
    }
    root.append(row);
  }
}
let sessionCheckBusy=false;
setInterval(async()=>{
 const current=token;
 if(sessionCheckBusy||!/^mgr[1234]\./.test(current||''))return;
 sessionCheckBusy=true;
 try{
 const r=await fetch('/admin/auth/session-status',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+current},body:'{}'});
 if(r.status===401&&token===current)logout();
 }catch{}finally{sessionCheckBusy=false;}
},5000);
function logout() {
  pendingTotp=null;
  $('managerTotpChallenge').hidden=true;
  $('managerTotpCode').value='';
  $('managerTotpCode').inputMode='numeric';
  $('managerTotpFeedback').textContent='';
  $('managerTotpUseRecovery').textContent='使用恢复码';
  $('managerTotpVerify').disabled=false;
  $('token').closest('section').hidden=false;
  saveToken('');
  generation++;
  $('simulationOut').textContent = '';
  $('simulationOut').hidden = true;
  $('simulationCheck').disabled = false;
  $('paymentInput').value = '';
  $('paymentOut').textContent = '';
  $('paymentOut').hidden = true;
  $('paymentCheck').disabled = false;
  $('recordOut').textContent = '';
  $('recordOut').hidden = true;
  $('recordCheck').disabled = false;
  $('previewOut').textContent = '';
  $('previewOut').hidden = true;
  $('previewCheck').disabled = false;
  $('cartInput').value = '';
  $('cartOut').textContent = '';
  $('cartOut').hidden = true;
  $('cartCheck').disabled = false;
  $('healthStore').replaceChildren();
  $('healthStore').disabled = false;
  $('healthCheck').disabled = true;
  $('healthOut').hidden = true;
  $('healthOut').textContent = '';
  $('healthStatus').replaceChildren();
  $('batchOut').hidden = true;
  $('batchOut').textContent = '';
  $('batch').disabled = false;
  token = '';
  $('token').value = '';
  $('accounts').hidden = true;
  $('links').replaceChildren();
  $('summary').textContent = '';
  $('stores').replaceChildren();
  $('whops').replaceChildren();
  $('status').textContent = '已退出';
}
$('logout').onclick = logout;
$('simulationCheck').onclick = async () => {
  const g = generation, out = $('simulationOut'), button = $('simulationCheck');
  out.hidden = false; button.disabled = true;
  try {
    const id = $('healthStore').value;
    if (!id) throw Error('请选择店铺');
    out.textContent = '测试中…';
    const result = await api('/admin/simulation?id='+encodeURIComponent(id),token);
    if (g === generation) out.textContent = JSON.stringify(result,null,2);
  } catch(e) { if (g === generation) out.textContent = e.message; }
  finally { if (g === generation) button.disabled = false; }
};
$('paymentCheck').onclick = async () => {
  const g = generation, out = $('paymentOut'), button = $('paymentCheck');
  out.hidden = false; button.disabled = true;
  try {
    const id = $('healthStore').value, payment = $('paymentInput').value.trim();
    if (!id || !/^pay_[A-Za-z0-9]{1,100}$/.test(payment)) throw Error('请选择店铺并输入有效 Payment ID');
    out.textContent = '查询中…';
    const result = await api('/admin/payment-diagnostic?id='+encodeURIComponent(id)+'&payment_id='+encodeURIComponent(payment),token);
    if (g === generation) out.textContent = JSON.stringify(result,null,2);
  } catch(e) { if (g === generation) out.textContent = e.message; }
  finally { if (g === generation) button.disabled = false; }
};
for (const action of ['preview','create']) {
  const btn = $(action==='preview'?'v25Preview':'v25Create');
  btn.onclick=async()=>{
    const id=$('healthStore').value, payment=$('paymentInput').value.trim(), out=$('paymentOut'), g=generation;
    if(action==='create'&&!confirm('确认创建真实 Shopify 订单？ '+id+' / '+payment))return;
    btn.disabled=true;out.hidden=false;
    try{const r=await fetch('/admin/external-import',{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({id,payment_id:payment,action,confirm:action==='create'?payment:null})});const d=await r.json();if(g===generation)out.textContent=JSON.stringify(d,null,2);}catch(e){if(g===generation)out.textContent='请求失败；如已尝试写入，请先核对订单，勿重复提交。';}finally{btn.disabled=false;}
  };
}
$('cartCheck').onclick = async () => {
  const g = generation;
  const id = $('healthStore').value;
  const out = $('cartOut');
  const button = $('cartCheck');
  out.hidden = false;
  button.disabled = true;
  try {
    if (!id) throw Error('请选择店铺');
    const lines = $('cartInput').value.trim().split(/\\r?\\n/).map(x=>x.trim()).filter(Boolean);
    if (!lines.length || lines.length > 20 || lines.some(x=>!/^\\d{1,20},[1-9]\\d{0,2}$/.test(x))) throw Error('格式错误：每行 Variant ID,数量（1-999）');
    out.textContent = '查询中…';
    const r = await api('/admin/cart-diagnostic?id='+encodeURIComponent(id)+'&items='+encodeURIComponent(lines.join(';')),token);
    if (g === generation) out.textContent = JSON.stringify(r,null,2);
  } catch(e) { if (g === generation) out.textContent = e.message; }
  finally { if (g === generation) button.disabled = false; }
};
$('recordCheck').onclick = async () => {
  const g = generation, id = $('healthStore').value, out = $('recordOut'), button = $('recordCheck');
  out.hidden = false; button.disabled = true;
  try {
    if (!id) throw Error('请选择店铺');
    out.textContent = '查询中…';
    const r = await api('/admin/order-audit?id='+encodeURIComponent(id),token);
    if (g === generation) out.textContent = JSON.stringify(r,null,2);
  } catch(e) { if (g === generation) out.textContent = e.message; }
  finally { if (g === generation) button.disabled = false; }
};
$('previewCheck').onclick = async () => {
  const g = generation;
  const id = $('healthStore').value;
  const out = $('previewOut');
  const button = $('previewCheck');
  out.hidden = false;
  button.disabled = true;
  try {
    if (!id) throw Error('请选择店铺');
    const lines = $('cartInput').value.trim().split(/\\r?\\n/).map(x=>x.trim()).filter(Boolean);
    if (!lines.length || lines.length > 20 || lines.some(x=>!/^\\d{1,20},[1-9]\\d{0,2}$/.test(x))) throw Error('格式错误：每行 Variant ID,数量（1-999）');
    out.textContent = '查询中…';
    const r = await api('/admin/order-preview?id='+encodeURIComponent(id)+'&items='+encodeURIComponent(lines.join(';')),token);
    if (g === generation) out.textContent = JSON.stringify(r,null,2);
  } catch(e) { if (g === generation) out.textContent = e.message; }
  finally { if (g === generation) button.disabled = false; }
};
$('healthCheck').onclick = async () => {
  const g = generation;
  const id = $('healthStore').value;
  if (!id) return;
  $('healthCheck').disabled = true;
  $('healthStore').disabled = true;
  $('healthOut').hidden = true;
  $('healthStatus').textContent = '检测中…';
  try {
    const t=token;
    const suffix='?id='+encodeURIComponent(id);
    const routes=['/admin/health','/admin/theme-compatibility','/admin/simulation','/admin/payment-sync/status'];
    const results=await Promise.allSettled(routes.map(path=>api(path+(path==='/admin/payment-sync/status'?'':suffix),t)));
    if(g!==generation)return;
    const data=results.map(x=>x.status==='fulfilled'?x.value:{unavailable:true,error:String(x.reason?.message||'检测失败').slice(0,160)});
    const [r,theme,simulation,sync]=data;
    const syncStore=sync.stores?.find(x=>x.id===id)||null;
    const root=$('healthStatus');root.replaceChildren();
    const line=(label,value)=>{
      const p=document.createElement('p');p.textContent=label+'：'+value;root.append(p);
    };
    const state=(v)=>v===true?'通过':v===false?'未通过 / 未开启':'未验证';
    line('综合检测','已完成 '+results.filter(x=>x.status==='fulfilled').length+'/'+routes.length+' 组只读请求');
    if(r.unavailable)line('基础检测',r.error);
    else {
      line('Worker',r.version+' · '+r.duration_ms+' ms');
      line('Shopify API',state(r.shopify.connected)+' · HTTP '+(r.shopify.http_status??'未知'));
      line('Whop API',state(r.whop.connected)+' · HTTP '+(r.whop.http_status??'未知'));
      line('Whop 商户归属',state(r.whop.account_ownership_verified));
      line('应用安装',state(r.installation.installation_verified));
      line('店铺绑定',state(r.binding.enabled));
      line('Shopify 权限',r.shopify_permissions.missing_scopes===null?'未验证':r.shopify_permissions.missing_scopes.length?'缺少 '+r.shopify_permissions.missing_scopes.join(', '):'所检查权限均存在');
      line('App Proxy',r.app_proxy.status==='verified'?'已自动验证':r.app_proxy.status+' · HTTP '+(r.app_proxy.http_status??'未知')+' · '+(r.app_proxy.reason||'未确认')+(r.app_proxy.historical_browser_signature_verified?'；历史浏览器签名已验证（本次服务器访问未验证）':''));
      line('当前结账环境',r.checkout_routing?.environment||'未识别');
      line('结账入口配置',r.checkout_routing?.entry==='whop_production'?'Whop 正式结账（已配置）':r.checkout_routing?.entry==='whop_production_unavailable'?'Whop 正式结账（发布条件未就绪）':r.checkout_routing?.entry==='whop_sandbox'?'Whop Sandbox':'结账入口未就绪');
      if(r.sandbox.applicable!==false){
        line('Checkout 自动跳转',state(r.sandbox.sandbox_checkout_ready));
        line('Sandbox 付款及建单配置',state(r.sandbox.configuration_ready)+' · '+r.sandbox.checks.filter(x=>x.passed).length+'/'+r.sandbox.checks.length+' 项');
        for(const check of r.sandbox.checks)line((check.passed?'✓ ':'✗ ')+check.field,state(check.passed)+' · '+check.location);
        if(r.sandbox.blockers.length)line('具体阻塞项',r.sandbox.blockers.join('；'));
      }else{
        line('正式入口配置',state(r.checkout_routing?.production_checkout_enabled));
        if(r.checkout_routing?.production_reason)line('正式入口状态',r.checkout_routing.production_reason);
      }
      line('Webhook Secret 已配置',state(r.webhook.secret_configured));
      line('Webhook 实际送达 / Queue 消费','未验证（需要实际签名投递及消费记录）');
      line('正式付款配置',state(r.production?.payment_enabled)+'；实际扣款未验证');
      const syncConfig=r.production?.order_sync_config;
      if(syncConfig)line('订单同步配置','店铺导入 '+state(syncConfig.store_order_import)+' / Webhook '+state(syncConfig.store_webhook_sync)+' / 全局 '+state(syncConfig.global_sync)+'；实际建单未验证');
      const a=document.createElement('a');a.href=r.app_proxy.test_url;a.target='_blank';a.rel='noopener noreferrer';
      a.textContent='手动打开 App Proxy 诊断';root.append(a);
    }
    line('店铺前台 HTML',theme.unavailable?theme.error:theme.pages?.map(p=>p.path+' '+(p.available?'可访问':'未验证')+' · Embed 标记 '+state(p.available?p.app_embed_present:null)).join('；')||'未验证');
    line('已发布主题',theme.admin_theme_check?.status||'未验证');
    line('前台 JS 实际运行','仍需浏览器验证；HTML 标记不代表 JS 已运行');
    if(r.checkout_routing?.environment==='sandbox')line('沙盒付款 / 建单配置',syncStore?state(syncStore.sandbox_payment_configured)+' / '+state(syncStore.sandbox_order_configured):'未验证');
    line('模拟支付与订单预演',simulation.unavailable?simulation.error:'已返回模拟报告（非实际付款）');
    line('实际支付 / 订单写入','未执行：本次仅只读检测与内存模拟');
    $('healthOut').textContent=JSON.stringify({...r,theme_diagnostic:theme,simulation,payment_sync:syncStore||sync},null,2);
    $('healthOut').hidden = false;
  } catch(e) {
    if (g === generation) $('healthStatus').textContent = e.message;
  } finally {
    if (g === generation) {
      $('healthStore').disabled = false;
      $('healthCheck').disabled = !$('healthStore').value;
    }
  }
};
$('batch').onclick = async () => {
  const g = generation;
  const t = token;
  const b = $('batch');
  const out = $('batchOut');
  b.disabled = true;
  out.hidden = false;
  out.textContent = '读取配置…';
  try {
    const d = await api('/admin/config',t);
    if (g !== generation) return;
    const jobs = [
      ...d.stores.map(x => ({
        ...x,
        kind: 'shopify'
      })),
      ...d.whops.map(x => ({
        ...x,
        kind: 'whop'
      }))
    ];
    const results = [];
    for (const j of jobs) {
      if (g !== generation) return;
      let r;
      if (!j.enabled) {
        r = {
          status: '已停用，跳过'
        };
      } else {
        try {
          const v = await api(
            '/admin/test/' + j.kind +
            '?id=' + encodeURIComponent(j.id),
            t
          );
          r = {
            status: v.connected
              ? '连接成功'
              : '连接失败',
            ...v
          };
        } catch (e) {
          r = {
            status: '检测失败',
            error: e.message
          };
        }
      }
      if (g !== generation) return;
      results.push({
        kind: j.kind,
        id: j.id,
        ...r
      });
      out.textContent =
        '进度 ' + results.length +
        '/' + jobs.length +
        '\\n' + JSON.stringify(results,null,2);
    }
    if (g === generation) {
      out.textContent =
        '检测完成：成功 ' +
        results.filter(
          x => x.status === '连接成功'
        ).length +
        ' / 总计 ' + jobs.length +
        '\\n' + JSON.stringify(results,null,2);
    }
  } catch (e) {
    if (g === generation) {
      out.textContent = e.message;
    }
  } finally {
    if (g === generation) {
      b.disabled = false;
    }
  }
};
// Refresh the original manager tables and diagnostic store picker from the
// confirmed non-secret snapshot without logging out or reloading the page.
document.addEventListener('v27-config-confirmed',event=>{
  if(!token||$('accounts').hidden)return;
  const d=event.detail;
  if(!Array.isArray(d?.stores)||!Array.isArray(d?.whops))return;
  generation++;
  const selected=$('healthStore').value;
  $('healthStore').replaceChildren();
  for(const store of d.stores.filter(x=>x.enabled===true)){
    const option=document.createElement('option');
    option.value=store.id;option.textContent=store.id+' | '+store.domain;
    $('healthStore').append(option);
  }
  if([...$('healthStore').options].some(o=>o.value===selected))$('healthStore').value=selected;
  $('healthStore').disabled=false;$('healthCheck').disabled=!$('healthStore').value;
  renderLinks(d);render(d.stores,'shopify');render(d.whops,'whop');
  $('sc').textContent=d.stores.length;$('wc').textContent=d.whops.length;
  for(const [out,btn] of [['simulationOut','simulationCheck'],['paymentOut','paymentCheck'],['recordOut','recordCheck'],['previewOut','previewCheck'],['cartOut','cartCheck'],['batchOut','batch']]){
    $(out).textContent='';$(out).hidden=true;$(btn).disabled=false;
  }
  $('healthOut').textContent='';$('healthOut').hidden=true;
  $('healthStatus').textContent='账户配置已更新，请重新检测。';
});
async function completeManagerLogin(session,d,g){
    if (g !== generation) return;
    pendingTotp=null;
    $('managerTotpChallenge').hidden=true;
    $('managerTotpCode').value='';
    $('managerTotpFeedback').textContent='';
    $('token').closest('section').hidden=false;
    token = session;
    saveToken(session);
    $('healthStore').replaceChildren();
    for (const s of d.stores.filter(x=>x.enabled)) {
      const option = document.createElement('option');
      option.value = s.id;
      option.textContent = s.id + ' | ' + s.domain;
      $('healthStore').append(option);
    }
    $('healthCheck').disabled = !$('healthStore').value;
    renderLinks(d);
    render(d.stores,'shopify');
    render(d.whops,'whop');
    $('sc').textContent = d.stores.length;
    $('wc').textContent = d.whops.length;
    $('accounts').hidden = false;
    $('status').textContent = '授权成功';
    $('token').value='';
}
$('managerTotpCancel').onclick=logout;
$('managerTotpUseRecovery').onclick=()=>{
  if(!pendingTotp)return;
  pendingTotp.recovery=!pendingTotp.recovery;
  $('managerTotpCode').value='';
  $('managerTotpCode').inputMode=pendingTotp.recovery?'text':'numeric';
  $('managerTotpUseRecovery').textContent=pendingTotp.recovery?'使用六位验证码':'使用恢复码';
  $('managerTotpCode').focus();
};
$('managerTotpCode').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('managerTotpVerify').click();}});
$('managerTotpVerify').onclick=async()=>{
  const p=pendingTotp;
  if(!p)return;
  const value=$('managerTotpCode').value.trim();
  if(Date.now()>=p.exp){logout();$('status').textContent='验证已过期，请重新输入密码';return;}
  if(p.recovery?!/^[a-f0-9]{32}$/.test(value):!/^\\d{6}$/.test(value)){$('managerTotpFeedback').textContent='请输入有效验证码或恢复码';return;}
  $('managerTotpVerify').disabled=true;
  $('managerTotpFeedback').textContent='验证中…';
  try{
    const response=await fetch('/admin/auth/totp-verify',{method:'POST',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({challenge:p.token,...(p.recovery?{recovery_code:value}:{code:value})})});
    const auth=await response.json();
    if(pendingTotp!==p||p.g!==generation)return;
    if(!response.ok||!auth.session_token)throw Error(auth.error||'验证失败');
    const d=await api('/admin/config',auth.session_token);
    await completeManagerLogin(auth.session_token,d,p.g);
  }catch(e){if(pendingTotp===p){$('managerTotpFeedback').textContent=e.message;$('managerTotpCode').value='';}}
  finally{if(pendingTotp===p)$('managerTotpVerify').disabled=false;}
};
$('login').onclick = async () => {
  const t = $('token').value || token;
  logout();
  const g = generation;
  $('status').textContent = '验证中…';
  try {
    let session=t,d;
    if(/^mgr[12]\\./.test(t)||t.length>=32){
      const response=await fetch('/admin/config',{headers:{Authorization:'Bearer '+t},cache:'no-store',redirect:'error'});
      if(response.ok)d=await response.json();
      else if(response.status!==401||/^mgr[12]\\./.test(t))throw Error('授权已失效，请重新登录');
    }
    if(!d){
      const response=await fetch('/admin/auth/login',{method:'POST',cache:'no-store',redirect:'error',
        headers:{'Content-Type':'application/json'},body:JSON.stringify({password:t})});
      const auth=await response.json();
      if(g!==generation)return;
      if(response.ok&&auth.totp_required===true&&/^[a-f0-9]{64}$/.test(auth.challenge||'')){
        pendingTotp={token:auth.challenge,exp:Date.now()+300000,g,recovery:false,trusted:auth.trusted_enabled===true};
        $('token').value='';
        $('token').closest('section').hidden=true;
        $('managerTotpChallenge').hidden=false;
        $('managerTotpCode').focus();
        return;
      }
      if(!response.ok||!auth.session_token)throw Error(auth.error||'登录失败');
      session=auth.session_token;
      d=await api('/admin/config',session);
    }
    await completeManagerLogin(session,d,g);
  } catch (e) {
    if (g === generation) {
      $('status').textContent = e.message;
    }
  }
};
setTimeout(() => {
  const t = savedToken();
  if (t && !token) {
    $('token').value = t;
    $('login').click();
  }
},0);
window.addEventListener('pageshow',e => {
  if (e.persisted) {
    const t = savedToken();
    if (!t) {
      logout();
    } else if (t !== token) {
      $('token').value = t;
      $('login').click();
    }
  }
});
</script>
</body>
</html>`;
// 可视化管理界面
const DASHBOARD = PAGE.replace(
  '</style>',
  '</style>' + `
<style>
body {
  background: #f7f8fa;
}
main {
  max-width: 960px;
}
nav a {
  color: #234e80;
}
#summary {
  display: grid;
  grid-template-columns: repeat(3,minmax(0,1fr));
  gap: 12px;
}
.metric,.paircard {
  border: 1px solid #dce2e8;
  border-radius: 10px;
  padding: 16px;
  background: white;
  overflow-wrap: anywhere;
}
.metric strong {
  display: block;
  font-size: 26px;
  margin-top: 8px;
}
.pair {
  display: grid;
  grid-template-columns:
    minmax(0,1fr) 24px minmax(0,1fr);
  align-items: center;
  gap: 10px;
  margin: 12px 0;
}
.paircard strong {
  display: block;
  margin: 8px 0;
}
.paircard small {
  display: block;
}
.shopicon {
  color: #719b39;
}
.whopicon {
  color: #ef603b;
}
.arrow {
  text-align: center;
  color: #64748b;
}
#batch {
  width: 100%;
  margin: 12px 0;
}
#visualResults {
  border: 1px solid #dce2e8;
  border-radius: 10px;
  padding: 16px;
}
progress {
  width: 100%;
  height: 10px;
  accent-color: #16a34a;
}
.resultrow {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 0;
  overflow-wrap: anywhere;
}
.good {
  color: #087b39;
}
.bad {
  color: #b42318;
}
.muted {
  color: #64748b;
}
details {
  margin: 12px 0;
}
summary {
  cursor: pointer;
  color: #234e80;
}
#stores article,#whops article {
  border: 1px solid #dce2e8;
  border-radius: 10px;
  padding: 16px;
  margin: 12px 0;
}
button {
  margin: 3px;
}
@media(max-width:520px) {
  .metric,.paircard {
    padding: 9px;
  }
  .pair {
    gap: 4px;
  }
  main {
    padding: 10px;
  }
}
</style>
`
).replace(
  '</script>',
  `
const el = (tag,text,cls) => {
  const n = document.createElement(tag);
  if (text !== undefined) {
    n.textContent = text;
  }
  if (cls) {
    n.className = cls;
  }
  return n;
};
const oldLinks = renderLinks;
renderLinks = function(d) {
  oldLinks(d);
  const summary = $('summary');
  summary.replaceChildren();
  for (const [label,count] of [
    ['Shopify 店铺',d.stores.length],
    ['Whop 账户',d.whops.length],
    ['配置关联',d.stores.filter(s=>d.whops.some(w=>w.id===s.whop_profile)).length]
  ]) {
    const m = el('span',undefined,'metric');
    m.append(
      el('small',label),
      el('strong',String(count))
    );
    summary.append(m);
  }
  const root = $('links');
  root.replaceChildren();
  for (const s of d.stores) {
    const w = d.whops.find(
      x => x.id === s.whop_profile
    );
    const pair = el('div',undefined,'pair');
    const a = el('div',undefined,'paircard');
    const b = el('div',undefined,'paircard');
    a.append(
      el('span','♧ Shopify','shopicon'),
      el('strong',s.id),
      el('small',s.domain),
      el('small',s.enabled ? '已启用' : '已停用')
    );
    b.append(
      el('span','▣ Whop','whopicon'),
      el('strong',s.whop_profile || '暂未关联'),
      el('small',w?.name || (s.whop_profile?'未知账户':'未选择 Whop')),
      el(
        'small',
        !s.whop_profile?'暂未关联':w?.enabled ? '已启用' : '未启用或不存在'
      )
    );
    pair.append(
      a,
      el('span','→','arrow'),
      b
    );
    root.append(pair);
  }
  for (const w of d.whops) {
    root.append(
      el(
        'p',
        w.id + ' 反向关联：' +
        (
          d.stores
            .filter(s => s.whop_profile === w.id)
            .map(s => s.id)
            .join('、') || '无关联店铺'
        )
      )
    );
  }
};
const out = $('batchOut');
const visual = el('div',undefined,'');
visual.id = 'visualResults';
visual.hidden = true;
out.before(visual);
const details = el('details');
details.append(
  el('summary','展开原始 JSON')
);
out.before(details);
details.append(out);
details.hidden = true;
function updateBatch() {
  visual.hidden = out.hidden;
  details.hidden = out.hidden;
  if (out.hidden) {
    visual.replaceChildren();
    details.open = false;
    return;
  }
  const raw = out.textContent;
  const idx = raw.indexOf('[');
  visual.replaceChildren();
  visual.append(
    el(
      'strong',
      idx < 0 ? raw : raw.slice(0,idx).trim()
    )
  );
  if (idx < 0) return;
  let rows;
  try {
    rows = JSON.parse(raw.slice(idx));
  } catch {
    return;
  }
  const match = raw.match(
    /(?:总计\\s*|进度\\s*\\d+\\/)(\\d+)/
  );
  const total = match
    ? Number(match[1])
    : rows.length;
  const bar = el('progress');
  bar.max = Math.max(1,total);
  bar.value = rows.length;
  visual.append(bar);
  for (const r of rows) {
    const line = el('div',undefined,'resultrow');
    line.append(
      el(
        'span',
        (
          r.kind === 'shopify'
            ? 'Shopify '
            : 'Whop '
        ) + r.id
      ),
      el(
        'span',
        r.status,
        r.connected
          ? 'good'
          : r.status.includes('跳过')
            ? 'muted'
            : 'bad'
      )
    );
    visual.append(line);
    if (
      r.kind === 'whop' &&
      r.connected &&
      !r.account_ownership_verified
    ) {
      visual.append(
        el('small','商户归属待核验')
      );
    }
  }
}
new MutationObserver(updateBatch).observe(out,{
  attributes: true,
  childList: true,
  characterData: true,
  subtree: true
});
const oldRender = render;
render = function(items,kind) {
  oldRender(items,kind);
  for (
    const pre of $(
      kind === 'shopify' ? 'stores' : 'whops'
    ).querySelectorAll('pre')
  ) {
    const d = el('details');
    const status = el(
      'p',
      '等待检测',
      'muted'
    );
    d.hidden = true;
    pre.before(status,d);
    d.append(
      el('summary','展开原始 JSON'),
      pre
    );
    new MutationObserver(() => {
      d.hidden = pre.hidden;
      let v;
      try {
        v = JSON.parse(pre.textContent);
      } catch {}
      status.textContent = v
        ? (
            v.connected === true ||
            v.installation_verified === true
              ? '检测返回成功'
              : v.connected === false
                ? '连接失败'
                : '诊断结果已返回'
          )
        : pre.textContent;
      status.className =
        v?.connected === true
          ? 'good'
          : v?.connected === false
            ? 'bad'
            : 'muted';
      if (v?.account_ownership_verified === false) {
        status.textContent += ' · 商户归属待核验';
      }
    }).observe(pre,{
      attributes: true,
      childList: true,
      characterData: true,
      subtree: true
    });
  }
};
` + '</script>'
);
// V12.1.0 Shopify App Proxy 签名验证

// Short-lived signed evidence returned only after Shopify HMAC validation.
// Save evidence in a dedicated per-store secret, separate from checkout configuration.
async function onboardingEvidence(env,id,store,kind,proof=null){
  if(typeof env.ADMIN_TOKEN!=='string'||env.ADMIN_TOKEN.length<32)return null;
  const enc=new TextEncoder(),key=await crypto.subtle.importKey('raw',enc.encode(env.ADMIN_TOKEN),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
  const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(value))),b=>b.toString(16).padStart(2,'0')).join('');
  const binding='ONBOARDING_'+(await hash(id+':'+kind)).toUpperCase();
  const credentialName='SHOPIFY_DEPLOY_'+(await hash(store.client_id)).toUpperCase();
  const identity=JSON.stringify([id,store.domain,store.client_id,store.client_secret,kind,kind==='publish'?env[credentialName]||'':'']);
  const sign=async payload=>Array.from(new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(identity+'\n'+payload))),b=>b.toString(16).padStart(2,'0')).join('');
  const decode=async value=>{if(typeof value!=='string'||value.length>1000)return null;const parts=value.split('.');if(parts.length!==2||!/^[a-f0-9]{64}$/.test(parts[1]))return null;try{const payload=JSON.parse(atob(parts[0]));if(!await crypto.subtle.verify('HMAC',key,Uint8Array.from(parts[1].match(/../g),x=>parseInt(x,16)),enc.encode(identity+'\n'+parts[0])))return null;return payload;}catch{return null;}};
  const issue=async data=>{const payload=btoa(JSON.stringify({...data,at:Date.now()}));return payload+'.'+await sign(payload);};
  const read=async()=>{const data=await decode(env[binding]);return data&&data.saved===true&&Number.isFinite(data.at)?data:null;};
  const save=async data=>{
    if(!credentialWriteReady(env))return false;
    const value=await issue({...data,saved:true});
    try{const res=await fetch('https://api.cloudflare.com/client/v4/accounts/'+env.CLOUDFLARE_ACCOUNT_ID+'/workers/scripts/whop-to-shopify/secrets',{method:'PUT',redirect:'manual',signal:AbortSignal.timeout(45000),headers:{Authorization:'Bearer '+env.CLOUDFLARE_MANAGEMENT_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({name:binding,type:'secret_text',text:value})});return res.ok&&(await res.json())?.success===true;}catch{return false;}
  };
  return {issue,decode,read,save};
}

async function proxyCheck(u,env,{diagnosticOnly=false}={}) {
  const q = u.searchParams;
  for (
    const k of [
      'shop',
      'timestamp',
      'signature',
      'path_prefix'
    ]
  ) {
    if (q.getAll(k).length !== 1) {
      return reply({
        error: 'Invalid proxy request',...(diagnosticOnly?{diagnostic_source:'worker_proxy',reason:'SIGNED_PARAMETERS_MISSING'}:{})
      },400);
    }
  }
  const shop = q.get('shop');
  const stamp = q.get('timestamp');
  const sig = q.get('signature');
  if (
    !/^[0-9]{1,12}$/.test(stamp) ||
    Math.abs(Date.now()/1000 - Number(stamp)) > 300 ||
    !/^[a-f0-9]{64}$/.test(sig)
  ) {
    return reply({
      error: 'Invalid or expired proxy signature',...(diagnosticOnly?{diagnostic_source:'worker_proxy',reason:'SIGNATURE_FORMAT_OR_TIMESTAMP_INVALID'}:{})
    },401);
  }
  let c;
  try {
    c = config(env);
  } catch {
    return reply({
      error: 'Configuration unavailable'
    },503);
  }
  const entry = Object.entries(c.stores).find(
    ([,s]) => (s.enabled || diagnosticOnly) && s.domain === shop
  );
  if (!entry) {
    return reply({
      error: 'Unauthorized proxy',...(diagnosticOnly?{diagnostic_source:'worker_proxy',reason:'SHOP_NOT_CONFIGURED'}:{})
    },401);
  }
  const [id,s] = entry;
  const grouped = new Map();
  for (const [k,v] of q) {
    if (k === 'signature') continue;
    if (!grouped.has(k)) {
      grouped.set(k,[]);
    }
    grouped.get(k).push(v);
  }
  const message = [...grouped]
    .map(([k,v]) => k + '=' + v.join(','))
    .sort()
    .join('');
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(s.client_secret),
    {
      name: 'HMAC',
      hash: 'SHA-256'
    },
    false,
    ['verify']
  );
  const bytes = Uint8Array.from(
    sig.match(/../g),
    x => parseInt(x,16)
  );
  const verified = await crypto.subtle.verify(
    'HMAC',
    key,
    bytes,
    enc.encode(message)
  );
  if (!verified) {
    return reply({
      error: 'Unauthorized proxy',...(diagnosticOnly?{diagnostic_source:'worker_proxy',reason:'SIGNATURE_MISMATCH'}:{})
    },401);
  }
  console.log(
    '[' + VERSION + '] App Proxy verified',
    {
      store: id,
      shop: s.domain
    }
  );
  if(diagnosticOnly&&q.get('onboarding_evidence')==='1'){
    const evidence=await onboardingEvidence(env,id,s,'proxy');
    return reply({proxy_verified:true,store:id,shop:s.domain,diagnostic_only:true,payment_enabled:false,automatic_order_sync:false,evidence:evidence?await evidence.issue({verified:true}):null});
  }
  if(diagnosticOnly&&(!s.enabled||!c.whops[s.whop_profile]))return reply({status:'ok',version:VERSION,proxy_verified:true,store:id,shop:s.domain,diagnostic_only:true,payment_enabled:false,automatic_order_sync:false,production_checkout_enabled:false,sandbox_checkout_ready:false});
  const routing=checkoutRouteReadiness(s,c.whops[s.whop_profile],env);
  // V12.1.0 新增只读诊断返回值
  return reply({
    status: 'ok',
    version: VERSION,
    proxy_verified: true,
    store: id,
    shop: s.domain,
    whop_binding_enabled:
      c.whops[s.whop_profile].enabled,
    // Signed navigation status is separate from permission to execute payments.
    // Production may open the unavailable checkout page without enabling payment.
    sandbox_checkout_ready:routing.sandboxReady,
    checkout_environment:routing.environment,
    checkout_entry:routing.entry,
    production_checkout_navigation_ready:routing.environment==='production'&&s.enabled===true&&c.whops[s.whop_profile].enabled===true,
    production_checkout_enabled:routing.productionCheckoutEnabled,
    database_required: false,
    diagnostic_only:true,payment_attempted:false,order_created:false,
    legacy_execution_flags_are_diagnostic_only:true,
    order_sync_config:{store_order_import:s.enable_order_import===true,store_webhook_sync:s.enable_webhook_order_sync===true,global_sync:env.WHOP_AUTO_ORDER_SYNC_ENABLED==='true'},
    payment_enabled: false,
    automatic_order_sync: false
  });
}
// Whop Webhook 签名诊断
async function webhookDiagnostic(req,env,id) {
  if (req.method !== 'POST') {
    return reply({
      error: 'Method not allowed'
    },405);
  }
  let c;
  try {
    c = config(env);
  } catch {
    return reply({
      error: 'Invalid configuration'
    },500);
  }
  if (
    !own(c.whops,id) ||
    !c.whops[id].enabled
  ) {
    return reply({
      error: 'Unknown or disabled profile'
    },404);
  }
  const wid=req.headers.get('webhook-id');
  const ts=req.headers.get('webhook-timestamp');
  const sig=req.headers.get('webhook-signature');
  try {
    const raw=new Uint8Array(await req.arrayBuffer());
    const auth=await verifyWhopWebhookSignature({
      id:wid,timestamp:ts,signature:sig,raw,
      secret:c.whops[id].webhook_secret
    });
    if(!auth.ok){
      return reply({error:auth.reason},401);
    }
    let event;
    try {
      event = JSON.parse(
        new TextDecoder().decode(raw)
      );
    } catch {
      return reply({
        error: 'Invalid JSON'
      },400);
    }
    if (
      !event ||
      typeof event.type !== 'string' ||
      !/^[a-zA-Z0-9_.-]{1,100}$/.test(event.type)
    ) {
      return reply({
        error: 'Invalid event'
      },400);
    }
    console.log(
      '[' + VERSION + '] Webhook verified',
      {
        profile: id,
        event: event.type
      }
    );
    console.log('[' + VERSION + '] Webhook verified', {
      profile:id,event:event.type
    });
    // Signed Sandbox payment webhook: enqueue ONLY receipt reconciliation.
    // Do not send a dynamic plan payment into the legacy paid-order importer.
    if(c.whops[id].sandbox===true && event.type==='payment.succeeded'){
      const paymentId=String(event.data?.id||'');
      const accountId=event.account_id??event.company_id;
      if(!/^pay_[A-Za-z0-9]{1,100}$/.test(paymentId)||
         accountId!==c.whops[id].account_id)
        return reply({success:true,verified:true,
          order_sync:'sandbox_payment_identity_rejected',
          order_created:false});
      if(typeof env.WHOP_ORDER_QUEUE?.send!=='function')
        return reply({error:'sandbox_receipt_queue_not_configured',
          verified:true,order_created:false},503);
      try{
        await env.WHOP_ORDER_QUEUE.send({
          profile:id,payment_id:paymentId,account_id:accountId,
          message_id:wid,kind:'verified_whop_sandbox_variant_v1'
        });
      }catch{return reply({error:'sandbox_receipt_queue_unavailable',
        verified:true,order_created:false},503);}
      return reply({success:true,verified:true,
        order_sync:'sandbox_receipt_queued',
        order_created:false,automatic_retry_allowed:false});
    }
    if(c.whops[id].sandbox===false&&event.type==='payment.succeeded'&&
       Object.values(c.stores).some(s=>s.whop_profile===id&&productionPaymentReleaseReady(s,c.whops[id],env))){
      const paymentId=String(event.data?.id||''),accountId=event.account_id??event.company_id;
      if(!/^pay_[A-Za-z0-9]{1,100}$/.test(paymentId)||accountId!==c.whops[id].account_id)
        return reply({success:true,verified:true,order_sync:'production_payment_identity_rejected',order_created:false});
      try{await env.WHOP_ORDER_QUEUE.send({kind:'verified_whop_production_variant_v1',profile:id,
        payment_id:paymentId,account_id:accountId,message_id:wid});}
      catch{return reply({error:'production_receipt_queue_unavailable',verified:true,order_created:false},503);}
      return reply({success:true,verified:true,order_sync:'production_receipt_queued',order_created:false});
    }
    const route=routeWhopPaymentEvent(event,id,c,env);
    if(!route.eligible)return reply({
      success:true,verified:true,version:VERSION,profile:id,
      event:event.type,order_sync:route.reason,order_created:false,
      automatic_retry_allowed:false
    });
    // Whop requires webhook ACK in <5 sec. The queue must store the job
    // durably; do not run Shopify OrderCreate inline in an HTTP request.
    if(typeof env.WHOP_ORDER_QUEUE?.send!=='function')
      return reply({error:'order_queue_not_configured',
        verified:true,order_created:false},503);
    try{
      await env.WHOP_ORDER_QUEUE.send({
        profile:id,payment_id:route.payment,store_id:route.storeId,
        account_id:event.account_id??event.company_id,
        message_id:wid,kind:'verified_whop_paid_v1'
      });
    }catch{return reply({error:'order_queue_unavailable',
       verified:true,order_created:false},503);}
    return reply({success:true,verified:true,version:VERSION,
      profile:id,event:event.type,order_sync:'queued',
      order_created:false,automatic_retry_allowed:false});
  } catch {
    return reply({
      error: 'Webhook diagnostic failed'
    },500);
  }
}
// Worker 主路由
// Synthetic fixtures only. Never call this logic from a live webhook.
function runSimulation() {
  const quote = {subtotal:20198,discount:1000,shipping:500,tax:1200,currency:'USD'};
  const expected = quote.subtotal-quote.discount+quote.shipping+quote.tax;
  const seen = new Set();
  const fixtures = [
    ['success','evt_demo_1','succeeded',expected,'USD','preview_only'],
    ['duplicate','evt_demo_1','succeeded',expected,'USD','duplicate'],
    ['wrong_amount','evt_demo_2','succeeded',expected-1,'USD','amount_mismatch'],
    ['wrong_currency','evt_demo_3','succeeded',expected,'EUR','currency_mismatch'],
    ['failed','evt_demo_4','failed',expected,'USD','not_successful'],
    ['canceled','evt_demo_5','canceled',expected,'USD','not_successful'],
    ['refunded','evt_demo_6','refunded',expected,'USD','not_successful']
  ];
  const results = fixtures.map(([name,event,status,amount,currency,want])=>{
    let actual;
    if (seen.has(event)) actual='duplicate';
    else {
      seen.add(event);
      actual=status!=='succeeded'?'not_successful':currency!==quote.currency?'currency_mismatch':amount!==expected?'amount_mismatch':'preview_only';
    }
    return {name,expected:want,actual,passed:actual===want};
  });
  return {simulation:true,read_only:true,fixture_currency:'USD',fixture_amounts_minor:quote,fixture_total_minor:expected,results,passed:results.filter(r=>r.passed).length,total:results.length,order_preview:{synthetic:true,would_prepare_preview:results[0].passed,order_created:false},deduplication_scope:'single_simulation_only',deduplication:false,final_amount_verified:false,payment_enabled:false,automatic_order_sync:false};
}
// V25: conservative external sale import; never retry an ambiguous write.
function v25Totals(d) {
  const currency=String(d.currency||'').toUpperCase();
  const errors=[];
  const scale=({USD:2,EUR:2,GBP:2,CAD:2,AUD:2,JPY:0})[currency];
  const minor=m=>{
    if(scale===undefined || !m || String(m.currency).toUpperCase()!==currency || m.decimals!==scale || typeof m.amount!=='string' || !/^\d{1,12}(?:\.\d{1,3})?$/.test(m.amount)) return null;
    const [a,b='']=m.amount.split('.'); if(b.length>scale)return null;
    return BigInt(a)*10n**BigInt(scale)+BigInt(b.padEnd(scale,'0')||'0');
  };
  const fmt=n=>{const s=n.toString().padStart(scale+1,'0');return scale?s.slice(0,-scale)+'.'+s.slice(-scale):s;};
  const total=minor(d.total), charged=minor(d.amount_charged), sub=minor(d.subtotal), tax=minor(d.tax_amount), refund=minor(d.refunded_amount);
  const shipping=minor(d.shipping_amount);
  if(total===null||total<=0n||charged!==total||sub===null||tax===null||refund!==0n) errors.push('payment_amounts_unverified');
  if(shipping===null)errors.push('shipping_amount_unverified');
  const rows=[];let sum=0n;
  if(!Array.isArray(d.line_items)||!d.line_items.length||d.line_items.length>20)errors.push('line_items_unverified');
  for(const x of (Array.isArray(d.line_items)?d.line_items:[])){
    const a=minor(x.subtotal), b=minor(x.discount_amount), q=x.quantity;
    if(a===null||b!==0n||!Number.isSafeInteger(q)||q<1||q>999||typeof x.product_title!=='string'||!x.product_title.trim()||a%BigInt(q)!==0n){errors.push('unsupported_line_amount_or_discount');continue;}
    sum+=a;rows.push({title:x.product_title,quantity:q,priceSet:{shopMoney:{amount:fmt(a/BigInt(q)),currencyCode:currency}},requiresShipping:true});
  }
  if(sum!==sub||total===null||tax===null||shipping===null||sum+tax+shipping!==total)errors.push('total_components_mismatch');
  // Initial write scope deliberately excludes nonzero tax/shipping until allocation is verified.
  if(tax!==0n||shipping!==0n)errors.push('tax_or_shipping_allocation_not_supported');
  return {currency,errors:[...new Set(errors)],rows,total:total===null?null:fmt(total),shipping_amount_verified:shipping!==null,full_totals_verified:errors.length===0};
}
async function v25Import(req,c,env) {
  let stage='input', locked=false;
  try {
    const raw=await req.text();if(raw.length>4096)return reply({error:'Input too long'},400);
    const b=JSON.parse(raw), id=b.id, payment=b.payment_id;
    if(!own(c.stores,id)||!c.stores[id].enabled||!/^pay_[A-Za-z0-9]{1,100}$/.test(payment||''))return reply({error:'Invalid store or payment'},400);
    const s=c.stores[id],w=c.whops[s.whop_profile];if(!w.enabled)return reply({error:'Disabled profile'},400);
    stage='whop';const r=await fetch((w.sandbox===true?'https://sandbox-api.whop.com/api/v1/payments/':'https://api.whop.com/api/v1/payments/')+encodeURIComponent(payment),{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+w.api_key,Accept:'application/json','Api-Version-Date':'2026-11-23-3'}});
    if(!r.ok)throw Error('lookup');const d=await r.json();
    if(d.id!==payment||(d.company?.id??d.company_id??d.account_id)!==w.account_id||d.status!=='paid'||d.substatus!=='succeeded')return reply({error:'Payment identity or status unverified'},409);
    // A fixed USD 1 Sandbox demonstration payment is never evidence that
    // the unrelated Shopify cart was paid. Return a precise result before
    // Shopify lock, order or draft APIs are called (including create requests).
    const rawTotal=d.total;
    const amountIsOne=rawTotal?.currency?.toUpperCase?.()==='USD' &&
      rawTotal?.amount==='1.00' && rawTotal?.decimals===2;
    const configuredTestPlan=String(s.whop_embed_test_plan_id||w.embed_test_plan_id||'');
    const paidPlan=String(d.variant_id??d.variant?.id??'');
    if(w.sandbox===true && amountIsOne &&
       paidPlan===configuredTestPlan){
      return reply({
        version:VERSION,store:id,payment_id:payment,
        sandbox_payment:true,provider_payment_verified:true,
        payment_total:'1.00',currency:'USD',
        purpose:'independent_sandbox_elements_test',
        reason:'SEPARATE_SANDBOX_TEST_NOT_SHOPIFY_CART',
        blockers:['separate_sandbox_test_not_shopify_cart'],
        order_import_ready:false,order_created:false,
        shopify_test_order:false,automatic_retry_allowed:false,
        next_action:'Use a checkout configuration whose verified final amount and cart identity match the Shopify order.'
      },b.action==='preview'?200:409);
    }
    // Auto-sync may only import payments for the exact verified single
    // Whop plan bound to this Shopify store. Never import unrelated Whop sales.
    if(env.WHOP_AUTO_ORDER_SYNC_ENABLED==='true' &&
       s.enable_webhook_order_sync===true){
      const plan=String(s.whop_embed_test_plan_id||w.embed_test_plan_id||'');
      const products=Array.isArray(d.line_items)?d.line_items:[];
      if(!/^plan_[A-Za-z0-9]+$/.test(plan) ||
         d.variant_id!==plan || d.product_id!==w.product_id ||
         !products.length ||
         products.some(x=>x.variant_id!==plan))
        return reply({error:'Whop payment does not match the bound checkout plan',
          order_created:false,automatic_retry_allowed:false},409);
    }
    const t=v25Totals(d), blockers=[...t.errors];
    if(s.variant_mapping && Object.keys(s.variant_mapping).length)blockers.push('mapped_write_not_supported');
    const email=[d.customer_email,d.customer?.email,d.user?.email].find(x=>typeof x==='string'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x));if(!email)blockers.push('email_unverified');
    stage='token';const tr=await fetch('https://'+s.domain+'/admin/oauth/access_token',{method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'Content-Type':'application/json'},body:JSON.stringify({grant_type:'client_credentials',client_id:s.client_id,client_secret:s.client_secret})});if(!tr.ok)throw Error('token');const token=(await tr.json()).access_token;if(!token)throw Error('token');
    const gql=async(query,variables)=>{const g=await fetch('https://'+s.domain+'/admin/api/2026-10/graphql.json',{method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},body:JSON.stringify({query,variables})});if(!g.ok)throw Error('graphql');const j=await g.json();if(j.errors?.length||!j.data)throw Error('graphql');return j.data;};
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(payment));const key='p_'+Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
    stage='lock_read';const data=await gql('query($key:String!){shop{id currencyCode metafield(namespace:"whop_sync",key:$key){value compareDigest}} orders(first:10,query:"tag:whop_external"){nodes{id metafield(namespace:"whop_sync",key:"payment_id"){value}}}}',{key});
    if(!data.shop?.id||!Array.isArray(data.orders?.nodes))throw Error('lock read');
    if(data.shop.currencyCode!==t.currency)blockers.push('shop_currency_mismatch');
    if(data.shop.metafield||data.orders.nodes.some(o=>o.metafield?.value===payment))blockers.push('existing_lock_or_order');
    if(s.enable_order_import!==true)blockers.push('manual_import_disabled');
    const preview={version:VERSION,store:id,payment_id:payment,total:t.total,currency:t.currency,full_totals_verified:t.full_totals_verified,shipping_amount_verified:t.shipping_amount_verified,lock_present:!!data.shop.metafield,blockers,order_import_ready:!blockers.length,order_created:false,sandbox_payment:w.sandbox===true,shopify_test_order:w.sandbox===true};
    if(b.action==='preview')return reply(preview);
    if(b.action!=='create'||b.confirm!==payment||blockers.length)return reply(preview,409);
    stage='lock_write';const lock=await gql('mutation($m:[MetafieldsSetInput!]!){metafieldsSet(metafields:$m){metafields{id compareDigest} userErrors{code field message}}}',{m:[{ownerId:data.shop.id,namespace:'whop_sync',key,type:'single_line_text_field',value:'pending',compareDigest:null}]});
    if(lock.metafieldsSet?.userErrors?.length||!lock.metafieldsSet?.metafields?.[0]?.compareDigest)return reply({error:'Lock not acquired; no order attempted'},409);locked=true;
    stage='order_create';const order={currency:t.currency,lineItems:t.rows,email,financialStatus:'PAID',tags:['whop_external','address_review_required'],sourceName:'whop',metafields:[{namespace:'whop_sync',key:'payment_id',type:'single_line_text_field',value:payment}],test:w.sandbox===true,transactions:[{kind:'SALE',status:'SUCCESS',gateway:'Whop',test:w.sandbox===true,amountSet:{shopMoney:{amount:t.total,currencyCode:t.currency}}}]};
    const result=await gql('mutation($order:OrderCreateOrderInput!,$options:OrderCreateOptionsInput){orderCreate(order:$order,options:$options){order{id name totalPriceSet{shopMoney{amount currencyCode}}} userErrors{field message}}}',{order,options:{sendReceipt:false,sendFulfillmentReceipt:false,inventoryBehaviour:'BYPASS'}});
    const o=result.orderCreate?.order;if(!o?.id)return reply({error:'Order not confirmed; lock retained',stage,manual_reconciliation_required:true},409);
    stage='lock_finalize';const final=await gql('mutation($m:[MetafieldsSetInput!]!){metafieldsSet(metafields:$m){metafields{id} userErrors{code}}}',{m:[{ownerId:data.shop.id,namespace:'whop_sync',key,type:'single_line_text_field',value:o.id,compareDigest:lock.metafieldsSet.metafields[0].compareDigest}]});
    return reply({version:VERSION,order_created:true,order_id:o.id,order_name:o.name,total:o.totalPriceSet?.shopMoney,lock_finalized:!!final.metafieldsSet?.metafields?.length,fulfillment_ready:false});
  }catch{return reply({error:'Import operation failed',stage,manual_reconciliation_required:locked||stage==='lock_write',retry_automatically:false},502);}
}

export default {
  async queue(batch,env) {
    if(env.MANAGER_STORAGE_MODE==='d1') {
      try { env=await credentialEnvironment(env); } catch {
        for(const message of batch.messages) message.retry();
        return;
      }
    }
    let cfg;
    try{cfg=config(env);}catch{
      for(const message of batch.messages)message.ack();
      console.error('[Whop sync] configuration unavailable, manual reconciliation needed');
      return;
    }
    for(const message of batch.messages){
      const payload=message.body;
      if(payload?.kind==='verified_whop_production_variant_v1'){
        let result={ok:false,reason:'PRODUCTION_SETTLEMENT_REVIEW_REQUIRED'};
        try{
          result=await processProductionVariantWebhookReceipt({config:cfg,env,profileId:payload.profile,paymentId:payload.payment_id,accountId:payload.account_id},fetch,admitProductionVariantReceipt);
          if(result.ok&&result.receipt_recorded){
            const store=cfg.stores[result.store_id],profile=cfg.whops[payload.profile];
            if(productionPaymentReleaseReady(store,profile,env)){
              const order=await createProductionShopifyOrder({env,storeId:result.store_id,store,profile,intentId:result.intent_id,paymentId:payload.payment_id});
              result={...result,order_created:order.shopify_order_created===true,reason:order.reason||(order.ok?'PRODUCTION_ORDER_CREATED':'PRODUCTION_ORDER_REVIEW_REQUIRED')};
            }
          }
        }catch{}
        if(result.retry_receipt_read===true&&Number.isSafeInteger(message.attempts)&&message.attempts<5&&typeof message.retry==='function'){
          message.retry({delaySeconds:15});continue;
        }
        message.ack();
        console.log('[Whop Production receipt]',{result:result.reason,shopify_order_created:result.order_created===true});
        continue;
      }
      if(payload?.kind==='verified_whop_sandbox_variant_v1'){
        let result={reason:'SANDBOX_RECEIPT_REVIEW_REQUIRED',ok:false};
        try{
          result=await processSandboxVariantWebhookReceipt({
            config:cfg,profileId:payload.profile,
            paymentId:payload.payment_id,accountId:payload.account_id
          },fetch,admitSandboxVariantReceipt);
          if(result.ok===true&&result.receipt_recorded===true){
            const store=cfg.stores[result.store_id],profile=cfg.whops[payload.profile];
            if(env.WHOP_SANDBOX_ORDER_WRITE_ENABLED==='true'&&
               store?.whop_sandbox_order_write_enabled===true){
              const order=await createSandboxShopifyTestOrder({
                env,storeId:result.store_id,store,profile,
                intentId:result.intent_id,paymentId:payload.payment_id
              });
              result={...result,order_created:order.shopify_order_created===true,
                reason:order.reason||(order.ok?'SANDBOX_ORDER_CREATED':'SANDBOX_ORDER_REVIEW_REQUIRED'),
                manual_reconciliation_required:order.manual_reconciliation_required===true};
            }
          }
        }catch{}
        // A verified paid event may precede the token response's ledger CAS.
        // Bounded retries here only re-read provider and ledger evidence.
        if(result.retry_receipt_read===true&&
           Number.isSafeInteger(message.attempts)&&message.attempts<5&&
           typeof message.retry==='function'){
          message.retry({delaySeconds:15});
          continue;
        }
        // No retries after a possible CAS write. Record only non-PII outcome.
        message.ack();
        console.log('[Whop Sandbox receipt]',{
          profile:payload.profile,
          result:result.reason||'unknown',
          recorded:result.receipt_recorded===true,
          shopify_order_created:result.order_created===true,
          manual_review:result.manual_reconciliation_required===true
        });
        continue;
      }
      if(payload?.kind!=='verified_whop_paid_v1' ||
         typeof payload.profile!=='string' ||
         !/^pay_[A-Za-z0-9]{1,100}$/.test(payload.payment_id||'')){
        message.ack();continue;
      }
      // Revalidate exact account/store association and opt-in at consumption.
      const event={type:'payment.succeeded',account_id:payload.account_id,
        data:{id:payload.payment_id}};
      const gated=routeWhopPaymentEvent(event,payload.profile,cfg,env);
      if(!gated.eligible||gated.storeId!==payload.store_id){
        message.ack();continue;
      }
      let result;
      try{
        result=await processWhopPaymentEvent(event,payload.profile,cfg,env,
          async body=>{
            const req=new Request('https://internal.invalid/admin/external-import',{
              method:'POST',headers:{'Content-Type':'application/json'},
              body:JSON.stringify(body)
            });
            const resp=await v25Import(req,cfg,env);
            return resp.json();
          });
      }catch{
        result={reason:'manual_reconciliation_required'};
      }
      // Once any write may have happened, queue auto-retry is forbidden.
      // Every outcome needs independent audit rather than blind re-delivery.
      message.ack();
      console.log('[Whop order sync]',{
        profile:payload.profile,
        store:payload.store_id,
        outcome:result.reason||'unknown',
        created:result.order_created===true,
        manual_review:result.manual_reconciliation_required===true
      });
    }
  },
  async fetch(req,env) {
    const u = new URL(req.url);
    // Retire sandbox-only HTTP endpoints; preserve historical queue handling.
    if(/^\/(?:admin|proxy|internal)\/(?:sandbox(?:-|\/|$)|dynamic-sandbox(?:-|\/|$))/.test(u.pathname))return reply({error:'Sandbox checkout retired'},410);
    if(u.pathname.startsWith('/admin/auth/')){
      const op=u.pathname.slice('/admin/auth/'.length);
      if(!['login','change','recover','totp-verify','totp-status','totp-begin','totp-enable','totp-disable','trusted-status','trusted-change','trusted-revoke','session-status'].includes(op))return reply({error:'Unknown operation'},404);
      return managerAuth(req,env,op);
    }
    if(u.pathname==='/admin/credentials/migrate-d1'){
      if(req.method!=='POST') return reply({error:'Method not allowed'},405);
      if(!await authorized(req,env)) return reply({error:'Unauthorized'},401);
      if(env.MANAGER_STORAGE_MODE==='d1') return reply({error:'D1 already active'},409);
      let body;
      try { body=await req.json(); } catch { return reply({error:'Invalid request'},400); }
      if(body?.confirm!=='MIGRATE_ACCOUNTS') return reply({error:'Explicit migration confirmation required'},400);
      try {
        const expected={shopify:JSON.parse(env.SHOPIFY_STORES),whop:JSON.parse(env.WHOP_ACCOUNTS)};
        const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
        const result=await initializeCredentialSnapshot(env);
        const verified=await readCredentialSnapshot(env);
        const equal=!!verified&&JSON.stringify(canonical(expected))===JSON.stringify(canonical(verified.value));
        return reply({ok:equal,created:result.created,verified:equal,revision:verified?.revision,
          counts:{shopify:Object.keys(expected.shopify).length,whop:Object.keys(expected.whop).length},
          storage_activated:false},equal?200:409);
      } catch { return reply({error:'D1 migration or verification failed'},503); }
    }
    if(env.MANAGER_STORAGE_MODE==='d1') {
      try { env=await credentialEnvironment(env); } catch { return reply({error:'Account storage unavailable'},503); }
    }
    // Purpose-bound merchant server signature; not a Shopify proxy signature.
    if(u.pathname==='/internal/sandbox-payment-audit'&&req.method==='POST'){
      try{
        const raw=await req.text();
        if(raw.length>400)return reply({ok:false},400);
        const {store_id:storeId,intent_id:intentId}=JSON.parse(raw);
        if(!/^[A-Za-z0-9_-]{1,64}$/.test(storeId||''))return reply({ok:false},401);
        const cfg=config(env),store=cfg.stores[storeId],profile=cfg.whops[store?.whop_profile];
        if(!await verifySandboxAuditSignature(store,storeId,intentId,
          req.headers.get('x-audit-timestamp')||'',req.headers.get('x-audit-signature')||''))
          return reply({ok:false},401);
        const result=await auditSandboxPayment({storeId,store,profile,intentId});
        return reply(result,result.ok?200:409);
      }catch{return reply({ok:false},401);}
    }
    // Whop Webhook
    const match = u.pathname.match(
      /^\/webhook\/([\w-]+)$/
    );
    if (match) {
      return webhookDiagnostic(
        req,
        env,
        match[1]
      );
    }
    // 其他接口仅允许 GET
    if (u.pathname === '/admin/external-import' && req.method === 'POST') {
      if (!await authorized(req,env)) return reply({error:'Unauthorized'},401);
      try { return await v25Import(req,config(env),env); } catch { return reply({error:'Invalid configuration'},400); }
    }
    // Read-only Sandbox payment receipt verification. Never creates Shopify orders.
    if(u.pathname==='/proxy/sandbox-receipt' && req.method==='POST'){
      const verified=await proxyCheck(u,env);
      if(!verified.ok)return verified;
      const info=await verified.json();
      if(info.proxy_verified!==true)return reply({error:'Proxy verification required'},401);
      if(Number(req.headers.get('content-length')||0)>1024)return reply({error:'Invalid request'},413);
      let body;
      try {
        const raw=await req.text();
        if(raw.length>1024)throw Error('Too large');
        body=JSON.parse(raw);
      }catch{return reply({error:'Invalid receipt request'},400);}
      const payment=String(body?.payment_id||'');
      if(!/^pay_[A-Za-z0-9]{1,100}$/.test(payment))return reply({error:'Invalid payment ID'},400);
      const cfg=config(env),store=cfg.stores[info.store];
      const whop=cfg.whops[store?.whop_profile];
      if(!store?.enabled||!whop?.enabled||whop.sandbox!==true)
        return reply({error:'Sandbox store unavailable'},403);
      const plan=String(store.whop_embed_test_plan_id||whop.embed_test_plan_id||'');
      if(!/^plan_[A-Za-z0-9]+$/.test(plan))return reply({error:'Sandbox Plan unconfigured'},409);
      try{
        const response=await fetch('https://sandbox-api.whop.com/api/v1/payments/'+encodeURIComponent(payment),{
          method:'GET',redirect:'manual',signal:AbortSignal.timeout(15000),
          headers:{Authorization:'Bearer '+whop.api_key,Accept:'application/json','Api-Version-Date':'2026-11-23-3'}
        });
        if(!response.ok)return reply({paid:false,sandbox:true,reason:'payment_lookup_http_'+response.status},409);
        const data=await response.json();
        const owner=data.company?.id??data.company_id??data.account_id;
        const paid=data.id===payment && owner===whop.account_id &&
          data.status==='paid' && data.substatus==='succeeded';
        const sourcePlan=data.variant_id??data.variant?.id;
        const sourceProduct=data.product_id??data.product?.id;
        const amt=data.amount_charged?.amount??data.total?.amount;
        const cur=String(data.amount_charged?.currency??data.total?.currency??data.currency??'').toUpperCase();
        const amountVerified=cur==='USD' && typeof amt==='string' &&
          /^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(amt) && Number(amt)===1;
        const unrefunded=data.refunded_amount?.amount==='0.00' ||
          data.refunded_amount?.amount==='0' || data.refunded_amount?.amount===0;
        if(!paid||sourcePlan!==plan||sourceProduct!==whop.product_id||!amountVerified||!unrefunded)
          return reply({paid:false,sandbox:true,reason:'payment_identity_plan_amount_or_refund_unverified'},409);
        return reply({paid:true,sandbox:true,payment_id:payment,
          note:'Separate USD 1.00 Sandbox test only. Shopify order not created.',
          shopify_order_created:false});
      }catch{return reply({paid:false,sandbox:true,reason:'whop_payment_verification_unavailable'},502);}
    }
    // Authorized, read-only payment confirmation independent of Shopify order import.
    // A successful provider payment must not be confused with eligibility to create
    // an order for a different Shopify cart amount.
    if(u.pathname==='/admin/sandbox-payment-check' && req.method==='POST'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      let body;
      try{
        const raw=await req.text();
        if(raw.length>1024)throw Error('Payload too long');
        body=JSON.parse(raw);
      }catch{return reply({error:'Invalid JSON'},400);}
      const id=String(body?.id||''),payment=String(body?.payment_id||'');
      if(!/^[A-Za-z0-9_-]{1,64}$/.test(id) ||
        !/^pay_[A-Za-z0-9]{1,100}$/.test(payment))
        return reply({error:'Invalid store or payment ID'},400);
      const cfg=config(env),store=cfg.stores[id];
      const whop=cfg.whops[store?.whop_profile];
      if(!store?.enabled||!whop?.enabled||whop.sandbox!==true)
        return reply({error:'Active Sandbox association required'},409);
      try{
        const response=await fetch('https://sandbox-api.whop.com/api/v1/payments/'+encodeURIComponent(payment),{
          method:'GET',redirect:'manual',signal:AbortSignal.timeout(15000),
          headers:{Authorization:'Bearer '+whop.api_key,Accept:'application/json',
            'Api-Version-Date':'2026-11-23-3'}
        });
        if(!response.ok)return reply({verified:false,sandbox:true,
          reason:'WHOP_PAYMENT_LOOKUP_HTTP_'+response.status},409);
        const d=await response.json();
        const account=d.company?.id??d.company_id??d.account_id;
        const ownerVerified=account===whop.account_id;
        const succeeded=d.id===payment&&d.status==='paid'&&d.substatus==='succeeded';
        const verified=ownerVerified&&succeeded;
        const savedPlan=String(store.whop_embed_test_plan_id||whop.embed_test_plan_id||'');
        const paymentPlan=String(d.variant_id??d.variant?.id??'');
        const paymentProduct=String(d.product_id??d.product?.id??'');
        const amount=String(d.amount_charged?.amount??d.total?.amount??'');
        const currency=String(d.amount_charged?.currency??d.total?.currency??d.currency??'').toUpperCase();
        const isUsdOne=currency==='USD' && /^(?:1|1\.0|1\.00)$/.test(amount);
        return reply({
          verified,sandbox:true,payment_id:payment,
          provider_status:String(d.status||'unknown'),
          provider_substatus:String(d.substatus||'unknown'),
          account_verified:ownerVerified,
          saved_plan_match:paymentPlan?savedPlan===paymentPlan:null,
          saved_product_match:paymentProduct?paymentProduct===whop.product_id:null,
          charged_amount:amount||null,currency:currency||null,
          separate_one_dollar_test:isUsdOne,
          shopify_cart_paid:false,shopify_order_created:false,
          shopify_order_creation_allowed:false,
          reason:verified?'PROVIDER_PAYMENT_VERIFIED_NOT_SHOPIFY_CART':
            'PROVIDER_PAYMENT_IDENTITY_OR_STATUS_UNVERIFIED'
        },verified?200:409);
      }catch{return reply({verified:false,sandbox:true,
        reason:'WHOP_PAYMENT_VERIFICATION_UNAVAILABLE'},502);}
    }
    // Signed Shopify buyer: create the currently quoted Sandbox Plan,
    // but only after verifying server-issued fresh HMAC quote proof.
    // Shopify CAS makes uncertain outcomes non-retryable.
    if(u.pathname==='/proxy/sandbox-variant-ensure' && req.method==='POST'){
      const checked=await proxyCheck(u,env);
      if(!checked.ok)return checked;
      const session=await checked.json();
      if(session.proxy_verified!==true)
        return reply({ok:false,reason:'SHOPIFY_PROXY_SIGNATURE_REQUIRED'},401);
      let body;
      try{
        const raw=await req.text();
        if(raw.length>800)throw Error('Too large');
        body=JSON.parse(raw);
      }catch{return reply({ok:false,reason:'BUYER_PLAN_INPUT_INVALID'},400);}
      const configSet=config(env);
      const store=configSet.stores[session.store];
      const profile=configSet.whops[store?.whop_profile];
      const intentId=String(body.intent_id||'');
      if(!/^ci_[a-f0-9]{56}$/.test(intentId))
        return reply({ok:false,reason:'BUYER_INTENT_ID_INVALID'},400);
      const out=await ensureBuyerSandboxPlan({
        env,storeId:session.store,store,profile,intentId,
        quoteProof:String(body.quote_proof||'')
      });
      return reply(out,out.status);
    }
    // Buyer-side signed App Proxy: no payment, only checks the exact buyer,
    // cart, unexpired Shopify ci_ and freshly read Whop Sandbox Plan.
    if(u.pathname==='/proxy/sandbox-variant-ready' && req.method==='POST'){
      const checked=await proxyCheck(u,env);
      if(!checked.ok)return checked;
      const session=await checked.json();
      if(session.proxy_verified!==true)return reply({error:'Proxy verification required'},401);
      let body;
      try{
        const raw=await req.text();
        if(raw.length>4500)throw Error('Too large');
        body=JSON.parse(raw);
      }catch{return reply({ok:false,reason:'BUYER_READINESS_INPUT_INVALID'},400);}
      const configSet=config(env);
      const store=configSet.stores[session.store];
      const profile=configSet.whops[store?.whop_profile];
      if(!store?.enabled||!store.whop_embed_test_enabled||
         !profile?.enabled||profile.sandbox!==true)
        return reply({ok:false,reason:'SANDBOX_PAYMENT_BINDING_DISABLED'},409);
      let cart;
      try{cart=v26ParseCart(u.searchParams.get('data'));}
      catch{return reply({ok:false,reason:'SIGNED_CART_UNAVAILABLE'},400);}
      const outcome=await inspectSandboxBuyerPlanReadiness({
        env,storeId:session.store,store,profile,
        intentId:String(body.intent_id||''),cart,form:body.buyer,
        quoteProof:String(body.quote_proof||'')
      });
      return reply(outcome,outcome.ok?200:409);
    }
    // Production entry points remain unavailable until the exact merchant release is configured.
    // A signed browser request does not authorize a live release by itself.
    // Staged express route: remains off until the wallet and receipt integration
    // is independently validated. Never enable via a browser parameter.
    if(u.pathname==='/proxy/production-express-claim'&&req.method==='POST'){
      // Retired direct-charge pilot. Wallet tokens now use the same
      // production-payment-token executor and CAS as ordinary payments.
      return reply({ok:false,reason:'DIRECT_EXPRESS_CHECKOUT_RETIRED',payment_attempted:false},409);
    }
    // Buyer callback is a receipt hint only. Read the signed quote and independently
    // verify provider payment + plan before CAS admission. The existing queue
    // retains responsibility for idempotent Shopify order creation.
    if(u.pathname==='/proxy/production-express-receipt'&&req.method==='POST'){
      const checked=await proxyCheck(u,env);
      if(!checked.ok)return checked;
      const signed=await checked.json();
      if(signed.proxy_verified!==true)return reply({ok:false,reason:'SHOPIFY_PROXY_SIGNATURE_REQUIRED'},401);
      const cfg=config(env),store=cfg.stores[signed.store],profile=cfg.whops[store?.whop_profile];
      if(!productionPaymentReleaseReady(store,profile,env))
        return reply({ok:false,reason:'AUTHORIZED_PRODUCTION_RELEASE_REQUIRED'},409);
      let body;
      try{const raw=await req.text();if(raw.length>1200)throw Error('size');body=JSON.parse(raw);}
      catch{return reply({ok:false,reason:'PAYMENT_REQUEST_INVALID'},400);}
      const intentId=String(body?.intent_id||''),proof=String(body?.quote_proof||''),paymentId=String(body?.payment_id||'');
      if(!/^ci_[a-f0-9]{56}$/.test(intentId)||!/^\d{10,12}\.[a-f0-9]{64}$/.test(proof)||!/^pay_[A-Za-z0-9]{1,100}$/.test(paymentId))
        return reply({ok:false,reason:'PAYMENT_PROOF_INVALID'},400);
      const args={env,storeId:signed.store,store,profile,intentId,quoteProof:proof};
      const status=await readProductionPaymentStatus(args);
      if(!status.ok)return reply({ok:false,reason:status.reason},status.status||409);
      const receipt=await admitProductionVariantReceipt({...args,paymentId,expectedPaymentChannel:'whop_express'});
      if(!receipt.ok)return reply({ok:false,reason:receipt.reason,automatic_retry_allowed:false},receipt.status||409);
      let queued=false;
      if(!receipt.shopify_order_created){
        try{await env.WHOP_ORDER_QUEUE.send({kind:'verified_whop_production_variant_v1',profile:store.whop_profile,
          payment_id:paymentId,account_id:profile.account_id,message_id:'express:'+intentId});queued=true;}catch{}
      }
      return reply({ok:true,intent_id:intentId,state:receipt.state,receipt_recorded:true,
        receipt_reconciliation_queued:queued,shopify_order_created:receipt.shopify_order_created===true,
        automatic_retry_allowed:false});
    }
    if((u.pathname==='/proxy/production-payment-token'||u.pathname==='/proxy/production-payment-status')&&req.method==='POST'){
      const checked=await proxyCheck(u,env);
      if(!checked.ok)return checked;
      const signed=await checked.json();
      if(signed.proxy_verified!==true)return reply({ok:false,reason:'SHOPIFY_PROXY_SIGNATURE_REQUIRED'},401);
      const cfg=config(env),store=cfg.stores[signed.store],profile=cfg.whops[store?.whop_profile];
      const isStatus=u.pathname==='/proxy/production-payment-status';
      if(!isStatus&&!productionPaymentReleaseReady(store,profile,env))
        return reply({ok:false,reason:'AUTHORIZED_PRODUCTION_RELEASE_REQUIRED',payment_attempted:false,shopify_order_created:false},409);
      let body;
      try{const raw=await req.text();if(raw.length>1200)throw Error('size');body=JSON.parse(raw);}
      catch{return reply({ok:false,reason:'PAYMENT_REQUEST_INVALID'},400);}
      const intentId=String(body?.intent_id||''),proof=String(body?.quote_proof||'');
      if(!/^ci_[a-f0-9]{56}$/.test(intentId)||!/^\d{10,12}\.[a-f0-9]{64}$/.test(proof))
        return reply({ok:false,reason:'PAYMENT_PROOF_INVALID',payment_attempted:false},400);
      if(isStatus){
        const out=await readProductionPaymentStatus({env,storeId:signed.store,store,profile,intentId,quoteProof:proof});
        return reply(out,out.status);
      }
      const token=String(body?.confirmation_token||'');
      if(!/^ctok_[A-Za-z0-9]{1,160}$/.test(token))return reply({ok:false,reason:'PAYMENT_TOKEN_INVALID',payment_attempted:false},400);
      const out=await createProductionPaymentFromToken({env,storeId:signed.store,store,profile,intentId,quoteProof:proof,confirmationToken:token});
      if(out.ok&&out.payment_status==='paid'){
        try{await env.WHOP_ORDER_QUEUE.send({kind:'verified_whop_production_variant_v1',profile:store.whop_profile,
          payment_id:out.payment_id,account_id:profile.account_id,message_id:'token:'+intentId});
          out.receipt_reconciliation_queued=true;
        }catch{out.receipt_reconciliation_queued=false;out.manual_reconciliation_required=true;}
      }
      return reply(out,out.status);
    }
    // Read-only status of the exact authenticated buyer checkout.
    if(u.pathname==='/proxy/sandbox-payment-status'&&req.method==='POST'){
      const checked=await proxyCheck(u,env);
      if(!checked.ok)return checked;
      const signed=await checked.json();
      if(signed.proxy_verified!==true)return reply({ok:false},401);
      let body;
      try{
        const raw=await req.text();
        if(raw.length>500)throw Error('Too large');
        body=JSON.parse(raw);
      }catch{return reply({ok:false},400);}
      const cfg=config(env),store=cfg.stores[signed.store],profile=cfg.whops[store?.whop_profile];
      const out=await readSandboxPaymentStatus({env,storeId:signed.store,store,profile,
        intentId:String(body?.intent_id||''),quoteProof:String(body?.quote_proof||'')});
      return reply(out,out.status);
    }
    // Explicit buyer-click Sandbox token payment, disabled unless both global
    // and exact-store gates are enabled. No token is ever logged or persisted.
    // The downstream service CAS-locks the ci_ before contacting Whop.
    if(u.pathname==='/proxy/sandbox-payment-token' && req.method==='POST'){
      const checked=await proxyCheck(u,env);
      if(!checked.ok)return checked;
      const signed=await checked.json();
      if(signed.proxy_verified!==true)
        return reply({ok:false,reason:'SHOPIFY_PROXY_SIGNATURE_REQUIRED'},401);
      const cfg=config(env),store=cfg.stores[signed.store];
      const profile=cfg.whops[store?.whop_profile];
      if(env.WHOP_SANDBOX_TOKEN_PAYMENTS_ENABLED!=='true'||
         store?.whop_token_payment_enabled!==true||
         !store?.enabled||store.whop_embed_test_enabled!==true||
         !profile?.enabled||profile.sandbox!==true)
        return reply({ok:false,reason:'SANDBOX_TOKEN_PAYMENT_NOT_ENABLED',
          payment_attempted:false,shopify_order_created:false},409);
      let body;
      try{
        const raw=await req.text();
        if(raw.length>1200)throw Error('Input too large');
        body=JSON.parse(raw);
      }catch{return reply({ok:false,reason:'PAYMENT_TOKEN_REQUEST_INVALID'},400);}
      const intentId=String(body?.intent_id||'');
      const proof=String(body?.quote_proof||'');
      const token=String(body?.confirmation_token||'');
      if(!/^ci_[a-f0-9]{56}$/.test(intentId)||
         !/^\d{10,12}\.[a-f0-9]{64}$/.test(proof)||
         !/^ctok_[A-Za-z0-9]{1,160}$/.test(token))
        return reply({ok:false,reason:'PAYMENT_TOKEN_PROOF_OR_ID_INVALID',
          payment_attempted:false},400);
      if(env.WHOP_SANDBOX_ORDER_WRITE_ENABLED==='true'&&
         store.whop_sandbox_order_write_enabled===true&&
         typeof env.WHOP_ORDER_QUEUE?.send!=='function')
        return reply({ok:false,reason:'SANDBOX_ORDER_QUEUE_NOT_CONFIGURED',
          payment_attempted:false,shopify_order_created:false},503);
      const outcome=await createSandboxPaymentFromToken({
        env,storeId:signed.store,store,profile,intentId,
        quoteProof:proof,confirmationToken:token
      });
      // Reconcile a server-confirmed payment via the same durable queue.
      // Webhooks remain authoritative and any duplicate is CAS-deduplicated.
      // Never retry the charge if the queue acknowledgement fails.
      if(outcome.ok===true&&outcome.payment_status==='paid'&&
         env.WHOP_SANDBOX_ORDER_WRITE_ENABLED==='true'&&
         store.whop_sandbox_order_write_enabled===true){
        try{
          await env.WHOP_ORDER_QUEUE.send({kind:'verified_whop_sandbox_variant_v1',
            profile:store.whop_profile,payment_id:outcome.payment_id,
            account_id:profile.account_id,message_id:'token:'+intentId});
          outcome.receipt_reconciliation_queued=true;
        }catch{
          outcome.receipt_reconciliation_queued=false;
          outcome.manual_reconciliation_required=true;
        }
      }
      return reply(outcome,outcome.status);
    }
    // A Whop Elements completion callback is only a payment *claim*.
    // Independently reread Whop payment/Plan and record it with Shopify CAS.
    // Never create a Shopify order or issue a second charge here.
    if(u.pathname==='/proxy/sandbox-variant-receipt' && req.method==='POST'){
      const checked=await proxyCheck(u,env);
      if(!checked.ok)return checked;
      const session=await checked.json();
      if(session.proxy_verified!==true)return reply({error:'Proxy verification required'},401);
      let body;
      try{
        const raw=await req.text();
        if(raw.length>500)throw Error('Too large');
        body=JSON.parse(raw);
      }catch{return reply({ok:false,reason:'RECEIPT_INPUT_INVALID'},400);}
      const intentId=String(body.intent_id||''),paymentId=String(body.payment_id||'');
      if(!/^ci_[a-f0-9]{56}$/.test(intentId)||
         !/^pay_[A-Za-z0-9]{1,100}$/.test(paymentId))
        return reply({ok:false,reason:'RECEIPT_IDENTIFIERS_INVALID'},400);
      const cfg=config(env),store=cfg.stores[session.store];
      const profile=cfg.whops[store?.whop_profile];
      if(!store?.enabled||!store.whop_embed_test_enabled||
         !profile?.enabled||profile.sandbox!==true)
        return reply({ok:false,reason:'SANDBOX_RECEIPT_BINDING_DISABLED'},409);
      const outcome=await admitSandboxVariantReceipt({
        storeId:session.store,store,profile,intentId,paymentId
      });
      return reply(outcome,outcome.status);
    }
    // Browser receipt verification for a per-cart Sandbox dynamic checkout.
    // Signed App Proxy, exact Whop receipt lookup, Shopify ledger CAS. No order.
    if(u.pathname==='/proxy/dynamic-sandbox-receipt' && req.method==='POST'){
      const checked=await proxyCheck(u,env);
      if(!checked.ok)return checked;
      const verified=await checked.json();
      if(verified.proxy_verified!==true)return reply({error:'Proxy signature invalid'},401);
      let body;
      try{
        const raw=await req.text();
        if(raw.length>850)throw Error('Too large');
        body=JSON.parse(raw);
      }catch{return reply({error:'Invalid receipt payload'},400);}
      const intentId=String(body?.intent_id||'');
      const paymentId=String(body?.payment_id||'');
      if(!/^ci_[a-f0-9]{56}$/.test(intentId)||
         !/^pay_[A-Za-z0-9]{1,100}$/.test(paymentId))
        return reply({error:'Invalid intent or payment ID'},400);
      const cfg=config(env),store=cfg.stores[verified.store];
      const profile=cfg.whops[store?.whop_profile];
      if(!store?.enabled||store.whop_embed_test_enabled!==true||
         !profile?.enabled||profile.sandbox!==true)
        return reply({error:'Sandbox binding not enabled'},409);
      const result=await verifySandboxDynamicReceipt({
        storeId:verified.store,store,profile,intentId,paymentId
      });
      return reply(result,result.status);
    }
    // Merchant QA capability is independent of production checkout release.
    if(u.pathname==='/admin/merchant-preview-ticket'&&req.method==='POST'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      try{
        const input=await req.json(),cfg=config(env);
        const store=own(cfg.stores,input.store_id)?cfg.stores[input.store_id]:null;
        const profile=store&&cfg.whops[store.whop_profile];
        if(!store?.enabled||!profile?.enabled||checkoutEnvironment(profile)!=='production')
          return reply({error:'Production binding required'},409);
        const ticket=await issueMerchantPreviewTicket(env,input.store_id,store.domain);
        return reply({ok:true,launch_url:'https://'+store.domain+'/cart#merchant-preview='+ticket,
          expires_in:900,payment_enabled:false,order_creation_enabled:false});
      }catch{return reply({error:'Preview unavailable'},400);}
    }
    if(u.pathname==='/proxy/merchant-preview'&&['GET','POST'].includes(req.method)){
      const verified=await proxyCheck(u,env);
      if(!verified.ok)return verified;
      const meta=await verified.json(),cfg=config(env),store=cfg.stores[meta.store],profile=cfg.whops[store?.whop_profile];
      if(!store?.enabled||!profile?.enabled||checkoutEnvironment(profile)!=='production'||
        !await verifyMerchantPreviewTicket(env,meta.store,store.domain,u.searchParams.get('preview_ticket')))
        return reply({error:'Merchant preview expired or unavailable'},403);
      if(!u.searchParams.has('data'))return reply({ok:true,merchant_preview_ready:true,payment_enabled:false});
      try{
        const cart=v26ParseCart(u.searchParams.get('data'));
        if(req.method==='POST'){
          const raw=await req.text();if(raw.length>8192)throw Error('size');
          const input=JSON.parse(raw);
          if(input.prepare_intent===true||input.confirmation_token||input.payment_id)
            return reply({error:'Payment and intent creation disabled in merchant preview'},409);
          const form={...input,discountCode:''};
          let q=await v26ShopifyQuote(store,cart,form);
          if(q.shipping_complete&&(q.total_estimated||q.requires_admin_tax_calculation)){
            try{q=await v103DraftQuote(store,cart,form,q);}
            catch(e){q.quote_blockers=[...(q.quote_blockers||[]),/^DRAFT_[A-Z0-9_]+$/.test(e.message)?e.message:'DRAFT_CALCULATION_UNAVAILABLE'];}
          }
          return reply({shipping_groups:q.shipping_groups,shipping_cents:q.shipping_cents,tax_cents:q.tax_cents,
            subtotal_cents:q.subtotal_cents,total_cents:q.total_cents,total_estimated:q.total_estimated,
            quote_verified:q.payment_reconciliation_ready,quote_blockers:q.quote_blockers,payment_enabled:false});
        }
        const snapshot=await v26CartSnapshot(store,cart);
        const proof=await test('whop',profile);
        if(!proof.connected||!proof.account_ownership_verified)return reply({error:'Production Whop account not verified'},409);
        const frame=new URL(paymentComponentOrigin(env.WHOP_PAYMENT_COMPONENT_ORIGIN)+'/');
        frame.searchParams.set('account',profile.account_id);
        frame.searchParams.set('production_preview','1');
        frame.searchParams.set('amount',String(Math.max(100,snapshot.total)));
        let html=v26RenderCartPreview(snapshot,null,null,{name:store.name,domain:store.domain,liveCheckoutUnavailable:true});
        html=html.replace(/<header class="top checkout-theme-pending"[^>]*><\/header>/,'<header class="top" style="height:auto;padding:16px;background:#fff5df">Merchant acceptance preview — no payment or orders. Use test contact details only.</header>');
        html=html.replace('<div role="alert" data-live-checkout-unavailable="true"','<iframe title="Whop Production official component — display only" referrerpolicy="no-referrer" src="'+v26Escape(frame.href)+'" style="width:100%;height:520px;border:0"></iframe><div role="alert" data-live-checkout-unavailable="true"');
        html=html.replace('</body>',()=>MERCHANT_PREVIEW_CLIENT+'</body>');
        return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store',
          'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',
          'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https:; img-src https: data:; frame-src "+paymentComponentOrigin(env.WHOP_PAYMENT_COMPONENT_ORIGIN)+"; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}});
      }catch{return reply({error:'Merchant preview unavailable',payment_enabled:false},400);}
    }
    // Merchant-only acceptance of real Shopify catalog and quote, with no Whop
    // payment calls, no persisted customer snapshot and no checkout activation.
    if(u.pathname==='/admin/production-cart-acceptance'&&req.method==='POST'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      let input,cart,store,profile;
      try{
        const raw=await req.text();if(raw.length>40000)throw Error('size');
        input=JSON.parse(raw);
        const cfg=config(env);
        store=own(cfg.stores,input.store_id)?cfg.stores[input.store_id]:null;
        profile=store&&cfg.whops[store.whop_profile];
        if(!store?.enabled||!profile?.enabled||checkoutEnvironment(profile)!=='production')
          return reply({error:'Production binding required'},409);
        // Explicit merchant QA mode uses one real public product, never a buyer cart.
        if(input.auto_sample===true){
          const catalog=await fetch('https://'+store.domain+'/products.json?limit=12',{
            redirect:'error',signal:AbortSignal.timeout(15000)});
          if(!catalog.ok)return reply({error:'Public catalog unavailable',reason:'QA_CATALOG_HTTP_'+catalog.status},502);
          const products=await catalog.json();
          const variant=products.products?.flatMap(p=>p.variants||[]).find(v=>v.available===true&&/^\d{1,20}$/.test(String(v.id)));
          if(!variant)return reply({error:'No available published variant',reason:'QA_VARIANT_UNAVAILABLE'},409);
          input.cart={currency:'USD',items:[{variant_id:String(variant.id),quantity:1}]};
        }
        if(!input.cart||!Array.isArray(input.cart.items))throw Error('cart');
        const compact={currency:input.cart.currency,totalCents:input.cart.total_price,
          items:input.cart.items.map(x=>({variant_id:x.variant_id,quantity:x.quantity}))};
        const encoded=btoa(JSON.stringify(compact));
        cart=v26ParseCart(encoded);
      }catch{return reply({error:'Invalid cart acceptance request'},400);}
      try{
        const snapshot=await v26CartSnapshot(store,cart);
        const result={ok:true,environment:'production',catalog_verified:true,subtotal_cents:snapshot.total,
          payment_attempted:false,order_created:false,customer_persisted:false,whop_address_sent:false,
          production_checkout_enabled:false,
          checkout_html:v26RenderCartPreview(snapshot,null,null,{name:store.name,domain:store.domain,liveCheckoutUnavailable:true})};
        if(input.form){
          const form={...input.form,discountCode:''};
          let quote=await v26ShopifyQuote(store,cart,form);
          if(input.auto_sample===true&&!quote.shipping_complete&&quote.shipping_groups?.length&&quote.shipping_groups.every(g=>g.options?.length)){
            form.shippingHandles=quote.shipping_groups.map(g=>g.selected_handle||g.options[0].handle);
            quote=await v26ShopifyQuote(store,cart,form);
          }
          let calculated=quote;
          if((quote.total_estimated||quote.requires_admin_tax_calculation||(quote.tax_cents>0&&!quote.tax_line_snapshot))&&quote.shipping_complete){
            try{calculated=await v103DraftQuote(store,cart,form,quote);}
            catch(e){
              const reason=/^DRAFT_[A-Z0-9_]+$/.test(e.message)?e.message:'DRAFT_CALCULATION_UNAVAILABLE';
              calculated={...quote,draft_quote_status:reason,quote_blockers:[...new Set([...(quote.quote_blockers||[]),reason])]};
            }
          }
          // Exercise the same encrypted buyer snapshot and Whop address mapper
          // entirely in memory; never send personal details to Whop in acceptance.
          let address_mapping_verified=false;
          try{
            const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify({items:cart.items,total:calculated.total_cents})))),x=>x.toString(16).padStart(2,'0')).join('');
            const sealed_customer=await sealCheckoutCustomer(env,hash,form);
            const mapped=await whopBuyerFromShopifyIntent(env,{v:2,quote_hash:hash,sealed_customer});
            const clean=key=>String(form[key]||'').trim();
            const delivery={name:[clean('firstName'),clean('lastName')].filter(Boolean).join(' '),
              line1:clean('address1'),line2:clean('address2'),city:clean('city'),
              state:clean('provinceCode'),postal_code:clean('zip'),country:'US'};
            const billing=form.billingSameAsShipping!==false?delivery:{
              name:clean('billingName'),line1:clean('billingAddress1'),line2:clean('billingAddress2'),
              city:clean('billingCity'),state:clean('billingProvinceCode'),
              postal_code:clean('billingZip'),country:'US'};
            const matches=(expected,actual)=>Object.keys(expected).every(k=>expected[k]===actual?.[k]);
            result.address_checks={email:mapped.email===clean('email').toLowerCase(),
              shipping:matches(delivery,mapped.shipping_address),
              billing:matches(billing,mapped.billing_address)};
            address_mapping_verified=Object.values(result.address_checks).every(Boolean);
          }catch{}
          const {line_price_snapshot,discount_snapshot,...displayQuote}=calculated;
          result.quote=displayQuote;
          // Display the real Shopify quote without substituting zero for unknown amounts.
          const displayMoney=n=>Number.isSafeInteger(n)?'$'+(n/100).toFixed(2):'Not calculated';
          const finalLabel=calculated.payment_reconciliation_ready?'Total':'Estimated total';
          result.checkout_html=result.checkout_html
            .replace(/(<div class="totalrow"><span>Subtotal[^<]*<\/span><span>)[^<]*(<\/span><\/div>)/,
              (_,start,end)=>start+displayMoney(calculated.subtotal_cents)+end)
            .replace(/(<div class="totalrow"><span>Shipping<\/span><span class="muted">)[^<]*(<\/span><\/div>)/,
              (_,start,end)=>start+displayMoney(calculated.shipping_cents)+end)
            .replace(/<div class="totalrow"><span>Estimated taxes<\/span><span>[^<]*<\/span><\/div>/,
              '<div class="totalrow"><span>Taxes</span><span>'+displayMoney(calculated.tax_cents)+'</span></div>')
            .replace(/<div class="totalrow grand"><span>Total<\/span><span><span class="currency">USD<\/span>[^<]*<\/span><\/div>/,
              '<div class="totalrow grand"><span>'+finalLabel+'</span><span><span class="currency">USD</span>'+displayMoney(calculated.total_cents)+'</span></div>');
          result.address_mapping_verified=address_mapping_verified;
          result.billing_same_as_shipping=form.billingSameAsShipping!==false;
        }
        return reply(result);
      }catch{return reply({error:'Shopify catalog or quote acceptance failed',payment_attempted:false,order_created:false},502);}
    }
    // V26 quote: same signed Shopify App Proxy URL, sensitive address only in POST body.
    if(u.pathname==='/proxy/checkout' && req.method==='POST') {
      const proxy=await proxyCheck(u,env);
      if(!proxy.ok) return proxy;
      if(Number(req.headers.get('content-length')||0)>8192)
        return reply({error:'Address request too large'},413);
      let body;
      try {
        const raw=await req.text();
        if(raw.length>8192) throw Error('Address request too large');
        body=JSON.parse(raw);
      } catch {return reply({error:'Invalid quote request'},400);}
      if(!body||typeof body!=='object'||Array.isArray(body))
        return reply({error:'Invalid quote request'},400);
      if(body.discountCode!=null&&String(body.discountCode).trim()!=='')
        return reply({error:'Discount codes are disabled for this checkout',reason:'DISCOUNT_CODES_DISABLED',payment_attempted:false},422);
      body.discountCode='';
      try {
        const meta=await proxy.json();
        const cfg=config(env);
        const store=cfg.stores[meta.store];
        if(!store?.enabled) return reply({error:'Shopify store unavailable'},404);
        const cart=v26ParseCart(u.searchParams.get('data'));
        const boundProfile=cfg.whops[store.whop_profile];
        if(checkoutEnvironment(boundProfile)==='production'){
          const liveReady=productionPaymentReleaseReady(store,boundProfile,env);
          if(!boundProfile?.enabled||body.confirmation_token||body.payment_id||(body.prepare_intent===true&&!liveReady))
            return reply({error:'Payment and intent creation disabled',payment_enabled:false},409);
          if(body.wallet_bootstrap===true){
            if(meta.proxy_verified!==true||!liveReady||(env.WHOP_PRODUCTION_EXPRESS_ENABLED!=='true'||store.production_express_enabled===false)||body.prepare_intent===true||body.wallet_regional_quote===true)
              return reply({ok:false,reason:'WALLET_BOOTSTRAP_DISABLED',payment_attempted:false},409);
            let stage='template';
            try{
              const template=await readProductionTemplatePolicy(boundProfile);
              const methods=template.configured?selectedExpressMethods(template.policy):[];
              if(!methods.length)return reply({ok:true,methods:[],payment_enabled:false,payment_attempted:false});
              stage='cart';
              const snapshot=await v26CartSnapshot(store,cart);
              return reply({ok:true,methods,account_id:boundProfile.account_id,currency:'USD',
                initial_amount_cents:snapshot.total,total_estimated:true,payment_enabled:false,payment_attempted:false});
            }catch{return reply({ok:false,reason:stage==='template'?'WALLET_TEMPLATE_UNAVAILABLE':'WALLET_CART_UNAVAILABLE',payment_attempted:false},422);}
          }
          if(body.wallet_regional_quote===true){
            if(meta.proxy_verified!==true||!liveReady||(env.WHOP_PRODUCTION_EXPRESS_ENABLED!=='true'||store.production_express_enabled===false)||body.prepare_intent===true)
              return reply({ok:false,reason:'WALLET_REGIONAL_QUOTE_DISABLED',payment_attempted:false},409);
            try{
              const regional=await v26WalletRegionalQuote(store,cart,body);
              return reply(regional);
            }catch{return reply({ok:false,reason:'WALLET_REGIONAL_QUOTE_UNAVAILABLE',payment_attempted:false},422);}
          }
          const form={...body,discountCode:''};
          let q=await v26ShopifyQuote(store,cart,form);
          if(q.shipping_complete&&(q.total_estimated||q.requires_admin_tax_calculation||(q.tax_cents>0&&!q.tax_line_snapshot))){
            try{q=await v103DraftQuote(store,cart,form,q);}
            catch{q.quote_blockers=[...(q.quote_blockers||[]),'DRAFT_CALCULATION_UNAVAILABLE'];}
          }
          if(body.wallet_final_quote===true){
            if(meta.proxy_verified!==true||!liveReady||(env.WHOP_PRODUCTION_EXPRESS_ENABLED!=='true'||store.production_express_enabled===false))
              return reply({ok:false,reason:'WALLET_FINAL_QUOTE_DISABLED',payment_attempted:false},409);
            let methods=[];
            try{
              const template=await readProductionTemplatePolicy(boundProfile);
              if(template.configured)methods=selectedExpressMethods(template.policy);
            }catch{}
            const check=validateRegionalWalletFinalQuote({quote:q,form,methods});
            if(!check.ok)return reply({...check,payment_attempted:false},409);
          }
          if(body.prepare_intent===true){
            const prepared=await prepareProductionCheckoutIntent(env,{storeId:meta.store,store,profile:boundProfile,cart,quote:q,form});
            if(!prepared.ok)return reply({ok:false,stage:'intent',reason:prepared.reason||'INTENT_PREPARATION_FAILED',payment_attempted:false},prepared.status||409);
            if(!['quoted','variant_created'].includes(prepared.state)||!prepared.quote_proof)
              return reply({ok:false,stage:'intent',reason:'EXISTING_PAYMENT_REQUIRES_RECONCILIATION',payment_attempted:false},409);
            const args={env,storeId:meta.store,store,profile:boundProfile,intentId:prepared.intent_id,quoteProof:prepared.quote_proof};
            const plan=await ensureBuyerProductionPlan(args);
            if(!plan.ok)return reply({ok:false,stage:'plan',reason:plan.reason||'PLAN_PREPARATION_FAILED',payment_attempted:false},plan.status||409);
            const verified=await inspectProductionBuyerPlanReadiness({...args,cart,form});
            if(!verified.ok||verified.plan_id!==plan.variant_id||verified.amount_cents!==prepared.amount_cents)
              return reply({ok:false,stage:'readiness',reason:verified.reason||'PRODUCTION_PLAN_MISMATCH',payment_attempted:false},409);
            return reply({ok:true,production_payment_ready:true,state:'variant_created',intent_id:prepared.intent_id,
              amount_cents:verified.amount_cents,currency:'USD',quote_proof:prepared.quote_proof,
              ...(verified.wallet_policy?{wallet_policy:verified.wallet_policy}:{}),payment_attempted:false,shopify_order_created:false});
          }
          return reply({shipping_groups:q.shipping_groups,shipping_cents:q.shipping_cents,tax_cents:q.tax_cents,
            subtotal_cents:q.subtotal_cents,total_cents:q.total_cents,total_estimated:q.total_estimated,
            ready:q.ready===true,payment_reconciliation_ready:q.payment_reconciliation_ready===true,
            tax_amount_verified:q.tax_amount_verified===true,discount_amount_verified:q.discount_amount_verified===true,
            discount_cents:q.discount_cents,quote_verified:q.payment_reconciliation_ready===true,quote_blockers:q.quote_blockers,
            payment_enabled:false,automatic_order_sync:false});
        }
        let result=await v26ShopifyQuote(store,cart,body);
        // A Storefront cart can remain estimated even after shipping selection.
        // Only genuine Whop sandbox profiles may try an independent Shopify Admin
        // draft calculation. A scope failure or mismatch MUST NOT enable payment.
        const sandboxProfile=cfg.whops[store.whop_profile];
        if((result.total_estimated===true || result.requires_admin_tax_calculation===true || (result.tax_cents>0 && !result.tax_line_snapshot)) && result.shipping_complete===true &&
           store.whop_embed_test_enabled===true && sandboxProfile?.sandbox===true) {
          try {
            result=await v103DraftQuote(store,cart,body,result);
          } catch(error) {
            const code=String(error.message||'DRAFT_CALCULATION_UNAVAILABLE');
            result.quote_blockers=[...new Set([...(result.quote_blockers||[]),code])];
            result.draft_quote_status=code;
          }
        }
        // Explicit prepare action persists an exact Shopify-verified quote.
        // No Whop payment config is created and no Shopify order is written.
        // Never trust a browser-provided amount: only the server quote above.
        if(body?.prepare_intent===true){
          if(env.WHOP_SANDBOX_ORDER_WRITE_ENABLED==='true'&&
             store.whop_sandbox_order_write_enabled===true&&
             typeof env.WHOP_ORDER_QUEUE?.send!=='function')
            return reply({ok:false,reason:'SANDBOX_ORDER_QUEUE_NOT_CONFIGURED',
              payment_attempted:false,shopify_order_created:false},503);
          const p=cfg.whops[store.whop_profile];
          const outcome=await prepareSandboxCheckoutIntent(env,{
            storeId:meta.store,store,profile:p,cart,quote:result,form:body
          });
          return reply(outcome,outcome.status);
        }
        // Never compare the cart total against the independent legacy $1 Plan.
        // The per-cart Plan is looked up exclusively through its exact ci_ ledger
        // after the customer verifies the final Shopify quote.
        return reply({
          version:VERSION,store:meta.store,...result,
          whop_test_plan_id:null,whop_test_profile:null,
          whop_test_environment:null,
          whop_test_reason:'CHECKOUT_REQUIRES_EXACT_SAVED_INTENT',
          whop_payment_ready:false,whop_live_test_only:true,
          automatic_order_sync:false
        });
      } catch(err) {
        return reply({error:'Shipping/discount quote unavailable',reason:err.message},422);
      }
    }
    if (u.pathname === '/admin/credentials/delete' && req.method==='POST') {
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      if(!credentialWriteReady(env))return reply({error:'Secure credential editing not configured'},503);
      if(!String(req.headers.get('Content-Type')||'').toLowerCase().startsWith('application/json'))
        return reply({error:'JSON required'},415);
      let payload;
      try{
        const raw=await req.text();
        if(raw.length>1500)return reply({error:'Payload too large'},413);
        payload=JSON.parse(raw);
      }catch{return reply({error:'Invalid JSON'},400);}
      const result=await deleteCredentialProfile(env,payload);
      return reply(result.result,result.status);
    }
    // Merchant-owned release switch. No activation on page load, no payment request.
    if(u.pathname==='/admin/production-release/diagnostic'&&req.method==='GET'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      const outcome=await inspectProductionReleaseSettings(env);
      return reply(outcome.result,outcome.status);
    }
    if(u.pathname==='/admin/production-release'&&req.method==='POST'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      if(!String(req.headers.get('Content-Type')||'').toLowerCase().startsWith('application/json'))return reply({error:'JSON required'},415);
      let body;try{const raw=await req.text();if(raw.length>1000)throw Error('size');body=JSON.parse(raw);}catch{return reply({error:'Invalid request'},400);}
      const cfg=config(env),id=body?.store_id;
      if(typeof id!=='string'||!own(cfg.stores,id))return reply({error:'Unknown store'},404);
      const store=cfg.stores[id],profile=cfg.whops[store.whop_profile];
      const outcome=await configureProductionRelease(env,{store,profile,body});
      return reply(outcome.result,outcome.status);
    }
    // Bind an existing provider-verified Plan without changing financial switches.
    if(u.pathname==='/admin/production-plan-bind'&&req.method==='POST'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      if(!credentialWriteReady(env))return reply({error:'Secure credential editing not configured'},503);
      if(!String(req.headers.get('Content-Type')||'').toLowerCase().startsWith('application/json'))
        return reply({error:'JSON required'},415);
      let b;
      try{const raw=await req.text();if(raw.length>1000)throw Error('large');b=JSON.parse(raw);}catch{return reply({error:'Invalid JSON'},400);}
      if(!b||typeof b!=='object'||Object.keys(b).sort().join(',')!=='confirm,plan_id,store_id'||
         !/^[A-Za-z0-9_-]{1,64}$/.test(b.store_id||'')||b.confirm!==b.store_id||
         !/^plan_[A-Za-z0-9]{1,100}$/.test(b.plan_id||''))return reply({error:'Invalid Plan or confirmation'},400);
      const cfg=config(env),store=own(cfg.stores,b.store_id)?cfg.stores[b.store_id]:null;
      const profile=store&&cfg.whops[store.whop_profile];
      if(!store?.enabled||!profile?.enabled||checkoutEnvironment(profile)!=='production')
        return reply({error:'Explicit Production store required'},409);
      if(store.enable_order_import===true||store.enable_webhook_order_sync===true)
        return reply({error:'Disable store order import and webhook sync before changing the bound Plan'},409);
      const base=whopApiBase(profile,'production')+'/variants';
      const headers={Authorization:'Bearer '+profile.api_key,Accept:'application/json','Api-Version-Date':'2026-11-23-3'};
      let p=null,verificationSource='variant_detail',detailStatus='not_checked';
      try{
        const r=await fetch(base+'/'+encodeURIComponent(b.plan_id),{
          method:'GET',redirect:'manual',signal:AbortSignal.timeout(20000),headers});
        detailStatus='http_'+r.status;
        if(r.ok){p=await r.json();if(!p||typeof p!=='object'||!p.id){p=null;detailStatus='unexpected_response';}}
      }catch(error){detailStatus=['TimeoutError','AbortError'].includes(error?.name)?'provider_timeout':'network_or_response_error';}
      // The account/product-filtered list is an independent read-only source
      // of Plan identity. No fallback on explicit denial or missing Plan.
      if(!p&&detailStatus!=='http_401'&&detailStatus!=='http_403'&&detailStatus!=='http_404'){
        verificationSource='account_product_plan_list';
        let listStatus='not_checked';
        try{
          const r=await fetch(base+'?'+new URLSearchParams({account_id:profile.account_id,product_ids:profile.product_id}),{
            method:'GET',redirect:'manual',signal:AbortSignal.timeout(20000),headers});
          listStatus='http_'+r.status;
          if(r.ok){
            const listing=await r.json();
            if(Array.isArray(listing?.data)){
              const matches=listing.data.filter(v=>v?.id===b.plan_id);
              if(matches.length===1)p=matches[0];
              else listStatus=matches.length?'ambiguous_plan':'plan_not_in_verified_list';
            }else listStatus='unexpected_response';
          }
        }catch(error){listStatus=['TimeoutError','AbortError'].includes(error?.name)?'provider_timeout':'network_or_response_error';}
        if(!p)return reply({error:'Plan verification unavailable',detail_status:detailStatus,list_status:listStatus},502);
      }
      if(!p)return reply({error:'Plan API verification failed',detail_status:detailStatus},409);
      if(p.id!==b.plan_id||p.account?.id!==profile.account_id||p.product?.id!==profile.product_id||
         p.billing_type!=='one_time'||String(p.currency||'').toLowerCase()!=='usd'||
         p.visibility==='archived'||p.active===false||p.available===false)
        return reply({error:'Plan identity, billing, currency or availability mismatch',verification_source:verificationSource},409);
      const result=await updateCredential(env,{kind:'shopify',id:b.store_id,confirm:b.store_id,
        patch:{whop_embed_test_plan_id:b.plan_id}});
      return reply({...result.result,verification_source:verificationSource,detail_status:detailStatus},result.status);
    }
    if (u.pathname === '/admin/credentials/whop-discover' && req.method==='POST') {
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      if(!String(req.headers.get('Content-Type')||'').toLowerCase().startsWith('application/json'))return reply({error:'JSON required'},415);
      let body;
      try{const raw=await req.text();if(raw.length>1500)return reply({error:'Payload too large'},413);body=JSON.parse(raw);}
      catch{return reply({error:'Invalid JSON'},400);}
      if(typeof body?.saved_id==='string'){
        let records;
        try{records=JSON.parse(env.WHOP_ACCOUNTS);}catch{return reply({error:'Stored configuration unavailable'},503);}
        const id=body.saved_id;
        if(!Object.hasOwn(records||{},id))return reply({error:'Account not found'},404);
        const profile=records[id];
        if(typeof profile.sandbox!=='boolean')return reply({error:'Explicit environment required'},400);
        body={environment:profile.sandbox?'sandbox':'production',api_key:profile.api_key,account_id:profile.account_id};
      }
      const discovered=await discoverWhopAccount(body);
      return reply(discovered.result,discovered.status);
    }
    if(u.pathname==='/admin/credentials/whop-templates'&&req.method==='POST'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      if(!String(req.headers.get('Content-Type')||'').toLowerCase().startsWith('application/json'))return reply({error:'JSON required'},415);
      let body,records;
      try{const raw=await req.text();if(raw.length>1000)return reply({error:'Payload too large'},413);body=JSON.parse(raw);}
      catch{return reply({error:'Invalid JSON'},400);}
      if(!/^[A-Za-z0-9_-]{1,64}$/.test(body?.saved_id||'')||!/^prod_[A-Za-z0-9]+$/.test(body?.product_id||''))return reply({error:'Invalid template request'},400);
      try{records=JSON.parse(env.WHOP_ACCOUNTS);}catch{return reply({error:'Stored configuration unavailable'},503);}
      if(!Object.hasOwn(records||{},body.saved_id))return reply({error:'Account not found'},404);
      const profile=records[body.saved_id];
      const result=await discoverProductionTemplates(profile,body.product_id);
      return reply(result.result,result.status);
    }
    if(u.pathname==='/admin/credentials/shopify-discover'&&req.method==='POST'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      if(!String(req.headers.get('Content-Type')||'').toLowerCase().startsWith('application/json'))return reply({error:'JSON required'},415);
      let body;
      try{const raw=await req.text();if(raw.length>2500)return reply({error:'Payload too large'},413);body=JSON.parse(raw);}
      catch{return reply({error:'Invalid JSON'},400);}
      if(typeof body?.saved_id==='string'){
        let records;
        try{records=JSON.parse(env.SHOPIFY_STORES);}catch{return reply({error:'Stored configuration unavailable'},503);}
        if(!Object.hasOwn(records||{},body.saved_id))return reply({error:'Store not found'},404);
        const record=records[body.saved_id];
        body={domain:record.domain,client_id:record.client_id,client_secret:record.client_secret};
      }
      const discovered=await discoverShopifyStore(body);
      return reply(discovered.result,discovered.status);
    }
    if (u.pathname === '/admin/credentials/upsert' && req.method==='POST') {
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      if(!credentialWriteReady(env))return reply({error:'Secure credential editing not configured'},503);
      const type=req.headers.get('Content-Type')||'';
      if(!type.toLowerCase().startsWith('application/json'))return reply({error:'JSON required'},415);
      let body;
      try{
        const raw=await req.text();
        if(raw.length>104000) return reply({error:'Payload too large'},413);
        body=JSON.parse(raw);
        if(raw.length>5000&&!(body?.kind==='shopify'&&body.create!==true&&Object.keys(body.patch||{}).length===1&&typeof body.patch?.checkout_logo==='string'&&Object.keys(body).every(k=>['kind','id','confirm','expected_revision','patch'].includes(k))))return reply({error:'Payload too large'},413);
      }catch{return reply({error:'Invalid JSON'},400);}
      let deploymentName=null, deploymentValue=null;
      if(body?.kind==='shopify'&&body.create===true&&body.deployment_token!==undefined){
        const value=typeof body.deployment_token==='string'?body.deployment_token.trim():'';
        const app=String(body.patch?.client_id||'');
        if(body.confirm!==body.id||! /^[a-zA-Z0-9_-]{16,128}$/.test(app)||value.length<20||value.length>3000||/\s/.test(value))
          return reply({error:'Invalid deployment token or application identity'},400);
        const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(app));
        deploymentName='SHOPIFY_DEPLOY_'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
        if(typeof env[deploymentName]!=='string'||!env[deploymentName])deploymentValue=value;
        delete body.deployment_token;
      }
      let storefrontStatus=null;
      if(body?.kind==='shopify'&&body.create===true&&body.auto_storefront===true&&body.patch&&
         typeof body.patch==='object'&&!Array.isArray(body.patch)&&!body.patch.storefront_access_token){
        // Reuse only the current application's uniquely suitable token on new
        // store creation; create only after a successful empty inventory. No secret readback.
        let records;
        try{records=JSON.parse(env.SHOPIFY_STORES);}catch{return reply({error:'Stored configuration unavailable'},503);}
        if(!/^[A-Za-z0-9_-]{1,64}$/.test(body.id||'')||body.confirm!==body.id||
           typeof body.patch.enabled!=='boolean'||Object.hasOwn(records||{},body.id))
          return reply({error:'New store confirmation required'},409);
        const found=await discoverShopifyStore(body.patch,fetch,{internalToken:true,createToken:true});
        if(found.status===200&&found.internal_storefront_token){
          body.patch.storefront_access_token=found.internal_storefront_token;
          storefrontStatus=found.result.storefront_status==='created'?'created':'reused_existing';
        }else{
          // Missing Storefront token is a deferred onboarding step, never a verified checkout.
          storefrontStatus='manual_required';
        }
      }
      const result=await updateCredential(env,body);
      let deploymentStatus=deploymentName?'existing':null;
      if(result.ok&&deploymentValue){
        deploymentStatus='unconfirmed';
        try{
          const res=await fetch('https://api.cloudflare.com/client/v4/accounts/'+env.CLOUDFLARE_ACCOUNT_ID+'/workers/scripts/whop-to-shopify/secrets',{method:'PUT',redirect:'manual',signal:AbortSignal.timeout(45000),headers:{Authorization:'Bearer '+env.CLOUDFLARE_MANAGEMENT_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({name:deploymentName,type:'secret_text',text:deploymentValue})});
          const data=await res.json();
          if(res.ok&&data.success===true)deploymentStatus='saved';
        }catch{}
      }
      return reply({...result.result,...(storefrontStatus&&result.ok?{storefront_status:storefrontStatus}:{}),...(deploymentStatus&&result.ok?{deployment_status:deploymentStatus}:{})},result.status);
    }
    // Read-only inspection of Shopify scopes granted to the installed app.
    // TOML scopes alone are not proof of installed permissions.
    if(u.pathname==='/admin/shopify-scope-diagnostic' && req.method==='POST'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      let payload;
      try{
        const raw=await req.text();
        if(raw.length>512)throw Error('too large');
        payload=JSON.parse(raw);
      }catch{return reply({error:'Invalid request'},400);}
      const id=String(payload?.store_id||'');
      const cfg=config(env),shop=cfg.stores[id];
      if(!/^[A-Za-z0-9_-]{1,64}$/.test(id)||!shop?.enabled)
        return reply({error:'Unknown or disabled store'},404);
      try{
        const tr=await fetch('https://'+shop.domain+'/admin/oauth/access_token',{
          method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
          headers:{'Content-Type':'application/json'},
          body:JSON.stringify({grant_type:'client_credentials',
            client_id:shop.client_id,client_secret:shop.client_secret})
        });
        if(!tr.ok)return reply({ok:false,reason:'SHOPIFY_TOKEN_HTTP_'+tr.status},502);
        const token=(await tr.json()).access_token;
        if(!token)return reply({ok:false,reason:'SHOPIFY_TOKEN_EMPTY'},502);
        const qr=await fetch('https://'+shop.domain+'/admin/api/2026-10/graphql.json',{
          method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
          headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
          body:JSON.stringify({query:'query{currentAppInstallation{accessScopes{handle}}}'})
        });
        if(!qr.ok)return reply({ok:false,reason:'SHOPIFY_SCOPES_HTTP_'+qr.status},502);
        const data=await qr.json();
        if(data.errors?.length||!Array.isArray(data.data?.currentAppInstallation?.accessScopes))
          return reply({ok:false,reason:'SHOPIFY_SCOPES_QUERY_FAILED'},502);
        const granted=data.data.currentAppInstallation.accessScopes
          .map(x=>x.handle).filter(x=>typeof x==='string').sort();
        const required=['write_draft_orders','write_orders','read_orders','read_products'];
        const missing=required.filter(x=>!granted.includes(x)&&!(x.startsWith('read_')&&granted.includes('write_'+x.slice(5))));
        return reply({ok:true,store:id,domain:shop.domain,
          granted_scopes:granted,required_for_current_workflow:required,
          missing_scopes:missing,draft_calculation_scope_granted:granted.includes('write_draft_orders'),
          dynamic_whop_checkout_enabled:false,order_created:false,
          note:missing.length?'SHOPIFY_APP_SCOPE_APPROVAL_REQUIRED':'REQUIRED_SCOPES_GRANTED_RECHECK_DRAFT_CALCULATION'});
      }catch{return reply({ok:false,reason:'SHOPIFY_SCOPE_INSPECTION_UNAVAILABLE'},502);}
    }
    // Explicit admin-only receipt reconciliation: provider GETs + one
    // Shopify CAS write. No payment capture, orderCreate or queue submission.
    if(u.pathname==='/admin/production-order-recovery'&&req.method==='POST'){
      if(!await authorized(req,env))return reply({ok:false,reason:'UNAUTHORIZED'},401);
      let body;
      try{const raw=await req.text();if(raw.length>1000)throw Error('size');body=JSON.parse(raw);}catch{return reply({ok:false,reason:'INVALID_REQUEST'},400);}
      const storeId=String(body?.store_id||''),paymentId=String(body?.payment_id||'');
      const action=body?.action;
      if(!/^[A-Za-z0-9_-]{1,64}$/.test(storeId)||!/^pay_[A-Za-z0-9]{1,100}$/.test(paymentId)||!['diagnose','recover'].includes(action))
        return reply({ok:false,reason:'INVALID_REQUEST'},400);
      const cfg=config(env),store=cfg.stores[storeId],profile=cfg.whops[store?.whop_profile];
      if(!store?.enabled||profile?.sandbox!==false||!profile.enabled)return reply({ok:false,reason:'ACTIVE_PRODUCTION_BINDING_REQUIRED'},409);
      if(action==='recover'&&(body.confirm!==paymentId||!productionPaymentReleaseReady(store,profile,env)))
        return reply({ok:false,reason:'PRODUCTION_RECOVERY_CONFIRMATION_OR_RELEASE_REQUIRED'},409);
      const args={config:cfg,env,profileId:store.whop_profile,paymentId,accountId:profile.account_id,expectedStoreId:storeId};
      const diagnostic=await processProductionVariantWebhookReceipt({...args,diagnosticOnly:true},fetch,admitProductionVariantReceipt);
      if(action==='diagnose'||!diagnostic.ok||diagnostic.shopify_order_created)return reply({...diagnostic,payment_attempted:false},diagnostic.ok?200:409);
      const admitted=await processProductionVariantWebhookReceipt(args,fetch,admitProductionVariantReceipt);
      if(!admitted.ok||admitted.store_id!==storeId||admitted.intent_id!==diagnostic.intent_id)
        return reply({...admitted,payment_attempted:false},409);
      const order=await createProductionShopifyOrder({env,storeId,store,profile,intentId:admitted.intent_id,paymentId});
      return reply({ok:order.ok===true,reason:order.reason||null,stage:order.stage||null,shopify_order_created:order.shopify_order_created===true,manual_reconciliation_required:order.manual_reconciliation_required===true,payment_attempted:false},order.ok?200:409);
    }
    if(u.pathname==='/admin/sandbox-variant-receipt-admit' && req.method==='POST'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      let body;
      try{
        const raw=await req.text();
        if(raw.length>950)throw Error('Payload too large');
        body=JSON.parse(raw);
      }catch{return reply({error:'Invalid receipt identifiers'},400);}
      const storeId=String(body?.store_id||'');
      const intentId=String(body?.intent_id||'');
      const paymentId=String(body?.payment_id||'');
      if(body?.confirm!=='RECORD_VERIFIED_SANDBOX_RECEIPT_ONLY'||
         !/^[A-Za-z0-9_-]{1,64}$/.test(storeId)||
         !/^ci_[a-f0-9]{56}$/.test(intentId)||
         !/^pay_[A-Za-z0-9]{1,100}$/.test(paymentId))
        return reply({ok:false,reason:'SANDBOX_RECEIPT_EXPLICIT_CONFIRM_REQUIRED',
          shopify_order_created:false},400);
      const cfg=config(env),store=cfg.stores[storeId];
      const profile=cfg.whops[store?.whop_profile];
      if(!store?.enabled||!store?.whop_embed_test_enabled||
         !profile?.enabled||profile.sandbox!==true)
        return reply({ok:false,reason:'ACTIVE_SANDBOX_BINDING_REQUIRED',
          shopify_order_created:false},409);
      const result=await admitSandboxVariantReceipt({
        storeId,store,profile,intentId,paymentId
      });
      return reply(result,result.status);
    }
    // Admin-only and strictly read-only paid receipt evidence for Variant flow.
    if(u.pathname==='/admin/sandbox-variant-payment-inspect' && req.method==='POST'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      let data;
      try{
        const raw=await req.text();
        if(raw.length>900)throw Error('Too long');
        data=JSON.parse(raw);
      }catch{return reply({error:'Invalid JSON'},400);}
      const storeId=String(data.store_id||''),intentId=String(data.intent_id||'');
      const paymentId=String(data.payment_id||'');
      if(!/^[A-Za-z0-9_-]{1,64}$/.test(storeId)||
         !/^ci_[a-f0-9]{56}$/.test(intentId)||
         !/^pay_[A-Za-z0-9]{1,100}$/.test(paymentId))
        return reply({error:'Invalid Sandbox identifiers'},400);
      const cfg=config(env),store=cfg.stores[storeId];
      const profile=cfg.whops[store?.whop_profile];
      if(!store?.enabled||profile?.sandbox!==true||!profile.enabled)
        return reply({ok:false,reason:'ACTIVE_SANDBOX_BINDING_REQUIRED'},409);
      try{
        const auth=await fetch('https://'+store.domain+'/admin/oauth/access_token',{
          method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
          headers:{'Content-Type':'application/json'},
          body:JSON.stringify({grant_type:'client_credentials',
            client_id:store.client_id,client_secret:store.client_secret})
        });
        if(!auth.ok)return reply({ok:false,reason:'SHOPIFY_AUTH_FAILED'},502);
        const token=(await auth.json()).access_token;
        if(!token)return reply({ok:false,reason:'SHOPIFY_TOKEN_MISSING'},502);
        const ledger=await fetch('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
          method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
          headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
          body:JSON.stringify({
            query:'query($key:String!){shop{metafield(namespace:"whop_checkout",key:$key){value}}}',
            variables:{key:intentId}
          })
        });
        if(!ledger.ok)return reply({ok:false,reason:'SHOPIFY_LEDGER_READ_FAILED'},502);
        const ledgerData=await ledger.json();
        if(ledgerData.errors?.length)return reply({ok:false,reason:'SHOPIFY_LEDGER_GRAPHQL_FAILED'},502);
        const raw=ledgerData.data?.shop?.metafield?.value;
        if(!raw)return reply({ok:false,reason:'INTENT_NOT_FOUND'},404);
        const record=JSON.parse(raw);
        if(record.profile!==store.whop_profile)
          return reply({ok:false,reason:'INTENT_PROFILE_MISMATCH'},409);
        if(record.state!=='variant_created')
          return reply({ok:false,reason:'VARIANT_INTENT_NOT_CREATED',
            state:record.state,read_only:true,shopify_order_created:false},409);
        // Re-read the immutable provider Plan. A payment's metadata may be
        // empty; trusted Plan metadata plus an exact variant ID is required.
        if(!/^plan_[A-Za-z0-9]+$/.test(String(record.variant_id||'')))
          return reply({ok:false,read_only:true,
            reason:'SHOPIFY_STORED_PLAN_ID_INVALID',
            shopify_order_created:false},409);
        const variantRes=await fetch(
          'https://sandbox-api.whop.com/api/v1/variants/'+encodeURIComponent(record.variant_id),{
          method:'GET',redirect:'manual',signal:AbortSignal.timeout(15000),
          headers:{Authorization:'Bearer '+profile.api_key,Accept:'application/json',
            'Api-Version-Date':'2026-11-25'}
        });
        if(!variantRes.ok)return reply({ok:false,read_only:true,
          reason:'WHOP_SANDBOX_VARIANT_READ_HTTP_'+variantRes.status,
          shopify_order_created:false},variantRes.status===403?403:502);
        const variant=await variantRes.json();
        const paymentRes=await fetch('https://sandbox-api.whop.com/api/v1/payments/'+paymentId,{
          method:'GET',redirect:'manual',signal:AbortSignal.timeout(15000),
          headers:{Authorization:'Bearer '+profile.api_key,Accept:'application/json',
            'Api-Version-Date':'2026-11-25'}
        });
        if(!paymentRes.ok)return reply({ok:false,read_only:true,
          reason:'WHOP_SANDBOX_PAYMENT_READ_HTTP_'+paymentRes.status,
          shopify_order_created:false},paymentRes.status===403?403:502);
        const payment=await paymentRes.json();
        const out=inspectSandboxVariantPayment({
          payment,variant,record,profile,intentId,storeId,paymentId
        });
        const order_readiness=inspectSandboxShopifyOrderReadiness({
          record,receiptEvidence:out
        });
        const redacted_order_evidence=await prepareSandboxPaidOrderEvidence(env,{
          record,receiptEvidence:out,storeId,profile:store.whop_profile
        });
        const order_claim_preview=planSandboxShopifyOrderClaim({
          record,orderEvidence:redacted_order_evidence,storeId,
          intentId,paymentId
        });
        return reply({...out,order_readiness,redacted_order_evidence,
          order_claim_preview},200);
      }catch{
        return reply({ok:false,reason:'VARIANT_PAYMENT_READONLY_INSPECTION_FAILED',
          read_only:true,shopify_order_created:false},503);
      }
    }
    // Admin only: create a hidden one-time Sandbox Plan. Never charges or
    // enables Shopify order sync. A locked or ambiguous ci_ is not retried.
    if(u.pathname==='/admin/sandbox-variant-create' && req.method==='POST'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      let data;
      try{
        const raw=await req.text();
        if(raw.length>750)throw Error('Too long');
        data=JSON.parse(raw);
      }catch{return reply({error:'Invalid JSON'},400);}
      if(data.confirm!=='CREATE_SANDBOX_VARIANT_ONLY'||
         !/^[A-Za-z0-9_-]{1,64}$/.test(String(data.store_id||''))||
         !/^ci_[a-f0-9]{56}$/.test(String(data.intent_id||'')))
        return reply({error:'Explicit Sandbox-only confirmation required'},400);
      const cfg=config(env),store=cfg.stores[data.store_id];
      const profile=cfg.whops[store?.whop_profile];
      if(!store?.enabled||!store.whop_embed_test_enabled||
         !profile?.enabled||profile.sandbox!==true)
        return reply({ok:false,reason:'SANDBOX_VARIANT_BINDING_REQUIRED'},409);
      const out=await createSandboxCartVariant({
        storeId:data.store_id,store,profile,intentId:data.intent_id
      });
      return reply(out,out.status);
    }
    // Deprecated checkout-configurations creation is denied on purpose.
    // This endpoint formerly locked ci_ before a Whop API that returned 403.
    // Never route a new cart through it; use /admin/sandbox-variant-create.
    if(u.pathname==='/admin/sandbox-dynamic-checkout-create' && req.method==='POST'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      return reply({ok:false,read_only:true,
        reason:'LEGACY_SANDBOX_CHECKOUT_CONFIGURATION_DISABLED',
        next_endpoint:'/admin/sandbox-variant-create',
        no_checkout_create_attempted:true,
        shopify_order_created:false,payment_attempted:false},410);
    }
    // Authorized receipt reconciliation: Sandbox only, never creates a Shopify order.
    if(u.pathname==='/admin/sandbox-dynamic-receipt-verify' && req.method==='POST'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      let body;
      try{
        const raw=await req.text();if(raw.length>800)throw Error('too large');
        body=JSON.parse(raw);
      }catch{return reply({error:'Invalid JSON'},400);}
      if(!/^[A-Za-z0-9_-]{1,64}$/.test(String(body.store_id||''))||
         !/^ci_[a-f0-9]{56}$/.test(String(body.intent_id||''))||
         !/^pay_[A-Za-z0-9]{1,100}$/.test(String(body.payment_id||'')))
        return reply({error:'Invalid Sandbox payment identifiers'},400);
      const cfg=config(env),store=cfg.stores[body.store_id];
      const profile=cfg.whops[store?.whop_profile];
      if(!store?.enabled||store.whop_embed_test_enabled!==true||
         !profile?.enabled||profile.sandbox!==true)
        return reply({error:'Enabled Sandbox checkout association required'},409);
      const result=await verifySandboxDynamicReceipt({
        storeId:body.store_id,store,profile,
        intentId:body.intent_id,paymentId:body.payment_id
      });
      return reply(result,result.status);
    }
    // Admin only, read-only locked Sandbox checkout reconciliation.
    if(u.pathname==='/admin/sandbox-locked-checkout-inspect' && req.method==='POST'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      let data;
      try{
        const raw=await req.text();
        if(raw.length>450)throw Error('Too long');
        data=JSON.parse(raw);
      }catch{return reply({error:'Invalid JSON'},400);}
      if(!/^[A-Za-z0-9_-]{1,64}$/.test(String(data.store_id||''))||
         !/^ci_[a-f0-9]{56}$/.test(String(data.intent_id||'')))
        return reply({error:'Invalid Shopify checkout intent'},400);
      const cfg=config(env),store=cfg.stores[data.store_id];
      const profile=cfg.whops[store?.whop_profile];
      if(!store?.enabled||profile?.sandbox!==true||!profile.enabled)
        return reply({error:'Active Sandbox association required'},409);
      const result=await inspectLockedSandboxCheckout({
        storeId:data.store_id,store,profile,intentId:data.intent_id
      });
      return reply(result,result.status);
    }
    // Authorized, read-only dynamic Sandbox Checkout preflight. Builds the exact
    // Whop request from a trusted Shopify metafield; never posts to Whop.
    if(u.pathname==='/admin/dynamic-checkout-preflight' && req.method==='POST'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      let body;
      try {
        const raw=await req.text();
        if(raw.length>1000)throw Error('too long');
        body=JSON.parse(raw);
      }catch{return reply({error:'Invalid input'},400);}
      const storeId=String(body?.store_id||'');
      const intentId=String(body?.intent_id||'');
      if(!/^[A-Za-z0-9_-]{1,64}$/.test(storeId)||
         !/^ci_[a-f0-9]{56}$/.test(intentId))
        return reply({error:'Invalid store or intent ID'},400);
      const cfg=config(env),store=cfg.stores[storeId],profile=cfg.whops[store?.whop_profile];
      if(!store?.enabled||!profile?.enabled||profile.sandbox!==true)
        return reply({error:'Active Sandbox binding required'},409);
      try{
        const tokenResponse=await fetch('https://'+store.domain+'/admin/oauth/access_token',{
          method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
          headers:{'Content-Type':'application/json'},
          body:JSON.stringify({grant_type:'client_credentials',
            client_id:store.client_id,client_secret:store.client_secret})
        });
        if(!tokenResponse.ok)throw Error('SHOPIFY_AUTH_FAILED');
        const access=(await tokenResponse.json()).access_token;
        if(!access)throw Error('SHOPIFY_AUTH_FAILED');
        const g=await fetch('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
          method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
          headers:{'Content-Type':'application/json','X-Shopify-Access-Token':access},
          body:JSON.stringify({query:'query($key:String!){shop{metafield(namespace:"whop_checkout",key:$key){value}}}',variables:{key:intentId}})
        });
        if(!g.ok)throw Error('SHOPIFY_QUERY_FAILED');
        const payload=await g.json();
        const raw=payload?.data?.shop?.metafield?.value;
        if(typeof raw!=='string')return reply({error:'Checkout intent not found'},404);
        const record=JSON.parse(raw);
        if(record.store!==storeId||record.profile!==store.whop_profile ||
           !intentId.endsWith(record.quote_hash?.slice(0,56)))
          return reply({error:'Checkout intent binding mismatch'},409);
        if(record.state!=='quoted'){
          const reason=record.state==='checkout_preparing'?
            'CHECKOUT_INTENT_LOCKED_AFTER_WHOP_CREATE_ATTEMPT':
            record.state==='checkout_created'?
            'SANDBOX_CHECKOUT_ALREADY_CREATED':
            record.state==='payment_verified'?
            'SANDBOX_PAYMENT_ALREADY_VERIFIED':
            'SHOPIFY_INTENT_STATE_NOT_PREPARABLE';
          return reply({ok:false,read_only:true,sandbox:true,
            intent_id:intentId,intent_state:String(record.state||'unknown'),
            amount_cents:record.total_cents,currency:record.currency,
            reason,do_not_retry_payment:true,
            shopify_order_created:false},409);
        }
        const proposed=buildSandboxCheckoutConfiguration({intentId,record,profile});
        const variantPreview=previewSandboxVariant({
          storeId,store,profile,intentId,record
        });
        return reply({ok:true,read_only:true,sandbox:true,
          variant_create_preview:variantPreview,
          intent_id:intentId,amount_cents:record.total_cents,
          currency:record.currency,items:record.items?.length||0,
          dynamic_checkout_created:false,shopify_order_created:false,
          whop_request_preview:{
            account_id:proposed.account_id,
            variant:proposed.variant,
            mode:proposed.mode,
            metadata:proposed.metadata
          },
          reason:'PREVIEW_ONLY_WAITS_FOR_PAYMENT_ORDER_CORRELATION'});
      }catch(error){
        return reply({ok:false,read_only:true,
          reason:String(error?.message||'DYNAMIC_CHECKOUT_PREFLIGHT_FAILED').slice(0,120)},409);
      }
    }
    // Shared address lookup, independent of payment release. Prefer configured
    // Geoapify. Photon fallback is best-effort, low-volume only (no SLA).
    // The same conservative limiter applies in either checkout environment.
    if(u.pathname==='/proxy/address-suggestions'&&req.method==='POST'){
      const checked=await proxyCheck(u,env);
      if(!checked.ok)return checked;
      const info=await checked.json();
      if(info.proxy_verified!==true)return reply({error:'Unauthorized proxy'},401);
      const geo=typeof env.GEOAPIFY_API_KEY==='string'&&env.GEOAPIFY_API_KEY.length>0;
      const supported=info.sandbox_checkout_ready===true||info.production_checkout_navigation_ready===true;
      if(!supported||(!geo&&env.PHOTON_ADDRESS_FALLBACK_DISABLED==='true')||typeof env.ADDRESS_LOOKUP_LIMITER?.limit!=='function')
        return reply({enabled:false,suggestions:[]});
      try{
        if(Number(req.headers.get('content-length')||0)>1000)return reply({error:'Invalid address lookup'},400);
        const raw=await req.text();
        if(raw.length>1000)return reply({error:'Invalid address lookup'},400);
        const body=JSON.parse(raw),original=typeof body?.input==='string'?body.input:'',input=original.trim().replace(/\s+/g,' ');
        if(input.length<5||input.length>160||!/^\d+[A-Za-z]?(?:[-/]\d+)?\s+\S/.test(input)||/[@\r\n]/.test(original))
          return reply({enabled:true,suggestions:[]});
        const limit=await env.ADDRESS_LOOKUP_LIMITER.limit({key:'address-search'});
        if(!limit.success)return reply({error:'Address lookup busy'},429);
        const url=new URL(geo?'https://api.geoapify.com/v1/geocode/autocomplete':'https://photon.komoot.io/api/');
        if(geo){
          url.searchParams.set('text',input);url.searchParams.set('format','json');
          url.searchParams.set('filter','countrycode:us');url.searchParams.set('apiKey',env.GEOAPIFY_API_KEY);
        }else{
          url.searchParams.set('q',input);url.searchParams.set('countrycode','US');url.searchParams.set('layer','house');
        }
        url.searchParams.set('limit','8');url.searchParams.set('lang','en');
        const res=await fetch(url.toString(),{redirect:'error',signal:AbortSignal.timeout(4500),headers:{Accept:'application/json','User-Agent':'ShopifyWhopCheckout/1.0 (address suggestions)'}});
        if(!res.ok)return reply({error:'Address lookup unavailable'},502);
        const json=await res.json();
        const states='Alabama:AL|Alaska:AK|Arizona:AZ|Arkansas:AR|California:CA|Colorado:CO|Connecticut:CT|Delaware:DE|District of Columbia:DC|Florida:FL|Georgia:GA|Hawaii:HI|Idaho:ID|Illinois:IL|Indiana:IN|Iowa:IA|Kansas:KS|Kentucky:KY|Louisiana:LA|Maine:ME|Maryland:MD|Massachusetts:MA|Michigan:MI|Minnesota:MN|Mississippi:MS|Missouri:MO|Montana:MT|Nebraska:NE|Nevada:NV|New Hampshire:NH|New Jersey:NJ|New Mexico:NM|New York:NY|North Carolina:NC|North Dakota:ND|Ohio:OH|Oklahoma:OK|Oregon:OR|Pennsylvania:PA|Rhode Island:RI|South Carolina:SC|South Dakota:SD|Tennessee:TN|Texas:TX|Utah:UT|Vermont:VT|Virginia:VA|Washington:WA|West Virginia:WV|Wisconsin:WI|Wyoming:WY';
        const stateMap=new Map(states.split('|').map(s=>s.split(':')));
        const validStates=new Set(stateMap.values()),seen=new Set(),suggestions=[];
        const rows=geo?json.results:(json.features||[]).map(f=>f.properties);
        for(const p of Array.isArray(rows)?rows:[]){
          if(String(p?.country_code||p?.countrycode||'').toUpperCase()!=='US')continue;
          const number=String(p.housenumber||'').trim(),road=String(p.street||'').trim();
          const street=(number+' '+road).trim(),city=String(p.city||p.town||p.village||'').trim();
          const rawState=String(p.state_code||p.statecode||p.state||'');
          const state=stateMap.get(rawState)||rawState.replace(/^US-/,'').toUpperCase();
          const zip=String(p.postcode||'').trim();
          if(!number||!road||!city||!validStates.has(state)||!/^\d{5}(?:-\d{4})?$/.test(zip)||street.length>150||city.length>100)continue;
          const label=street+', '+city+', '+state+' '+zip;
          if(seen.has(label.toLowerCase()))continue;
          seen.add(label.toLowerCase());suggestions.push({address:{street,city,state,zip,unit:''},label,source:geo?'geoapify':'photon'});
          if(suggestions.length===5)break;
        }
        return reply({enabled:true,suggestions,source:geo?'geoapify':'photon'});
      }catch{return reply({error:'Address lookup unavailable'},502);}
    }
    // Only explicitly allowlisted authenticated onboarding writes continue to the admin router.
    const onboardingWrite=req.method==='POST'&&['/admin/theme-compatibility','/admin/onboarding-storefront-token','/admin/shopify-deployment-token','/admin/shopify-deployment-verify','/admin/shopify-onboarding-evidence','/admin/payment-component-deploy'].includes(u.pathname);
    if (req.method !== 'GET') {
      if(!onboardingWrite)return reply({
        error: 'Method not allowed'
      },405);
    }
    // Isolated configuration switches exercise readiness only, not actual events or writes.
    if(u.pathname==='/admin/order-sync-qa'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      const keys=['store_id','global','import','webhook'];
      if([...u.searchParams.keys()].some(k=>!keys.includes(k))||keys.some(k=>u.searchParams.getAll(k).length!==1))
        return reply({error:'Invalid synthetic input'},400);
      const cfg=config(env),id=u.searchParams.get('store_id'),store=own(cfg.stores,id)?cfg.stores[id]:null;
      const profile=store&&cfg.whops[store.whop_profile];
      if(!store?.enabled||!profile?.enabled||checkoutEnvironment(profile)!=='production')return reply({error:'Production binding required'},409);
      const values=Object.fromEntries(keys.slice(1).map(k=>[k,u.searchParams.get(k)]));
      if(Object.values(values).some(v=>v!=='true'&&v!=='false'))return reply({error:'Invalid synthetic switch'},400);
      const checks={global:values.global==='true',import:values.import==='true',webhook:values.webhook==='true',
        plan:/^plan_[A-Za-z0-9]+$/.test(String(store.whop_embed_test_plan_id||profile.embed_test_plan_id||'')),
        queue:typeof env.WHOP_ORDER_QUEUE?.send==='function',
        unique_mapping:Object.values(cfg.stores).filter(s=>s.enabled===true&&s.whop_profile===store.whop_profile).length===1};
      return reply({simulation_only:true,store_id:id,checks,simulated_ready:Object.values(checks).every(Boolean),
        actual_configuration_changed:false,queue_message_sent:false,payment_attempted:false,order_created:false});
    }
    // Synthetic checkout submission accepts no buyer data or payment token.
    if(u.pathname==='/admin/production-qa-simulate'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      const storeId=u.searchParams.get('store_id')||'';
      const cfg=config(env),store=own(cfg.stores,storeId)?cfg.stores[storeId]:null;
      const profile=store&&cfg.whops[store.whop_profile];
      if(!store?.enabled||!profile?.enabled||checkoutEnvironment(profile)!=='production')
        return reply({ok:false,reason:'PRODUCTION_STORE_BINDING_REQUIRED'},409);
      const input={};
      const keys=['subtotal_cents','shipping_cents','tax_cents','discount_cents','expected_total_cents'];
      if([...u.searchParams.keys()].some(k=>k!=='store_id'&&!keys.includes(k))||
         u.searchParams.getAll('store_id').length!==1)
        return reply({ok:false,reason:'INVALID_SYNTHETIC_INPUT'},400);
      for(const k of keys){
        const values=u.searchParams.getAll(k);
        if(values.length!==1||!/^\d{1,8}$/.test(values[0]))return reply({ok:false,reason:'INVALID_SYNTHETIC_INPUT'},400);
        input[k]=Number(values[0]);
      }
      const quote=productionQaQuote(input);
      if(!quote)return reply({ok:false,reason:'SYNTHETIC_AMOUNT_MISMATCH'},409);
      return reply({ok:true,simulation_only:true,environment:'production',store_id:storeId,...quote,
        simulated_outcome:'accepted',provider_payment_verified:false,payment_attempted:false,
        order_created:false,production_checkout_enabled:false});
    }
    // Authenticated launch link for the separate, zero-charge Whop Sandbox
    // PaymentElement preview. Uses the store's bound Whop account ID only;
    // never exposes API keys, webhook secrets or customer details.
    if(u.pathname==='/admin/payment-element-preview-link' && req.method==='GET'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      const storeId=String(u.searchParams.get('store_id')||'');
      if(!/^[A-Za-z0-9_-]{1,64}$/.test(storeId))
        return reply({ok:false,reason:'STORE_ID_INVALID'},400);
      const cfg=config(env),store=cfg.stores[storeId];
      const profile=cfg.whops[store?.whop_profile];
      if(u.searchParams.get('mode')==='production_preview'){
        if(!store?.enabled||!profile?.enabled||checkoutEnvironment(profile)!=='production')
          return reply({ok:false,reason:'PRODUCTION_STORE_BINDING_REQUIRED'},409);
        const proof=await test('whop',profile);
        if(!proof.connected||!proof.account_ownership_verified)
          return reply({ok:false,reason:'PRODUCTION_ACCOUNT_NOT_VERIFIED'},409);
        const preview=new URL(paymentComponentOrigin(env.WHOP_PAYMENT_COMPONENT_ORIGIN)+'/');
        preview.searchParams.set('account',profile.account_id);
        preview.searchParams.set('production_preview','1');
        const rawAmount=u.searchParams.get('amount_cents')||'5699';
        if(!/^\d{1,8}$/.test(rawAmount)||Number(rawAmount)<100||Number(rawAmount)>10000000)
          return reply({ok:false,reason:'INVALID_PREVIEW_AMOUNT'},400);
        preview.searchParams.set('amount',String(Number(rawAmount)));
        return reply({ok:true,preview_url:preview.toString(),environment:'production',preview_amount_cents:Number(rawAmount),
          read_only:true,payment_attempted:false,shopify_order_created:false,
          shopify_cart_bound:false,payment_submission_enabled:false});
      }
      if(!store?.enabled||!store.whop_embed_test_enabled||
         !profile?.enabled||profile.sandbox!==true)
        return reply({ok:false,reason:'SANDBOX_STORE_BINDING_REQUIRED'},409);
      const preview=new URL(paymentComponentOrigin(env.WHOP_PAYMENT_COMPONENT_ORIGIN)+'/');
      preview.searchParams.set('account',profile.account_id);
      preview.searchParams.set('amount','5699');
      return reply({ok:true,preview_url:preview.toString(),
        account_id:profile.account_id,
        sandbox:true,read_only:true,payment_attempted:false,
        shopify_order_created:false,
        note:'Real Whop-hosted card field preview. Payment submission is disabled.'});
    }
    // No D1/KV: shop-owned metafields persist a CAS-guarded checkout intent.
    if(u.pathname==='/admin/checkout-pipeline-status' && req.method==='GET'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      const cfg=config(env),queue=typeof env.WHOP_ORDER_QUEUE?.send==='function';
      const candidates=Object.entries(cfg.stores).map(([id,store])=>{
        const profile=cfg.whops[store.whop_profile];
        const sandbox=store.enabled===true&&store.whop_embed_test_enabled===true&&
          profile?.enabled===true&&profile.sandbox===true;
        const order=sandbox&&queue&&env.WHOP_SANDBOX_ORDER_WRITE_ENABLED==='true'&&
          store.whop_sandbox_order_write_enabled===true;
        const token=sandbox&&env.WHOP_SANDBOX_TOKEN_PAYMENTS_ENABLED==='true'&&
          store.whop_token_payment_enabled===true;
        return {store_id:id,sandbox_binding_ready:sandbox,order_write_armed:order,
          token_payment_armed:token,configuration_ready_for_payment_test:order&&token,
          actual_payment_verified:false};
      });
      return reply({database_required:false,d1_required:false,
        sandbox_stores:candidates,
        ledger:'shopify_shop_metafields_compare_digest',
        quote_preflight_available:true,
        sandbox_variant_creation_available:true,
        sandbox_buyer_plan_readiness_available:true,
        sandbox_receipt_cas_recording_available:true,
        sandbox_receipt_queue_configured:typeof env.WHOP_ORDER_QUEUE?.send==='function',
        sandbox_checkout_requires_explicit_buyer_action:true,
        sandbox_payment_live_test_verified:false,
        automatic_shopify_paid_order_creation_enabled:candidates.some(x=>x.order_write_armed),
        payment_webhook_order_sync_enabled:candidates.some(x=>x.order_write_armed),
        reason:'SANDBOX_PAYMENT_AND_ORDER_CHAIN_REQUIRES_ACTUAL_BUYER_PAYMENT_TEST'});
    }
    // Retired storefront QA links never fall through into a payment page.
    if(u.pathname==='/proxy/checkout'&&u.searchParams.has('production_qa'))
      return reply({error:'Storefront QA retired'},410);
    // V26 signed cart preview. App Proxy performs HMAC verification first.
    if (u.pathname === '/proxy/checkout' && u.searchParams.has('signature')) {
      const verification = await proxyCheck(u,env);
      if (!verification.ok) return verification;
      try {
        const status = await verification.json();
        if (status.proxy_verified !== true) return reply({error:'Proxy not verified'},401);
        const c = config(env), s = c.stores[status.store];
        if (!s?.enabled) return reply({error:'Store unavailable'},404);
        const cart = v26ParseCart(u.searchParams.get('data'));
        const nativeBody=u.searchParams.get('checkout_frame')==='1';
        const nativeTheme=u.searchParams.get('native_theme')==='1';
        const sandboxThemeAllowed=checkoutReleaseState(c.whops[s.whop_profile],s).sandbox_ready;
        if((nativeBody||nativeTheme)&&!sandboxThemeAllowed)return reply({error:'Theme checkout preview is sandbox-only'},409);
        if(nativeTheme&&!nativeBody){
          // Shopify renders this fragment using the published theme, including native header/footer.
          // Only the validated base64 cart payload is included in the HTML; no active Liquid input.
          const payload=u.searchParams.get('data');
          const src='/a/checkouts/proxy/checkout?checkout_frame=1&data='+encodeURIComponent(payload);
          return new Response(nativeCheckoutThemeFragment(src),{headers:{
            'Content-Type':'application/liquid; charset=utf-8','Cache-Control':'no-store',
            'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'
          }});
        }
        const verified = await v26CartSnapshot(s,cart,{readPrimaryOrigin:true});
        // The buyer Checkout must never mount the legacy independent $1
        // Sandbox test Plan. Only a Shopify-verified ci_ may identify its
        // own saved per-cart plan; that flow stays non-payable for now.
        const sandboxProfile=c.whops[s.whop_profile];
        const release=checkoutReleaseState(sandboxProfile,s);
        const productionLive=productionPaymentReleaseReady(s,sandboxProfile,env);
        const firstPaintAccount=release.sandbox_ready||productionLive?sandboxProfile.account_id:null;
        // Read the saved template for display only. Never release a payment
        // or create a Plan before the final signed quote.
        let firstPaintPolicy=null,firstPaintPolicyStatus='not_configured';
        if(productionLive&&sandboxProfile.official_payment_element!==false){
          try{const template=await readProductionTemplatePolicy(sandboxProfile);
            if(template.configured){firstPaintPolicy=template.policy;firstPaintPolicyStatus='verified';}
          }catch{firstPaintPolicyStatus='unavailable';}
        }
        return new Response(v26RenderCartPreview(verified,null,null,{
          name:s.name,domain:s.domain,checkoutLogo:s.checkout_logo,primaryOrigin:verified.primaryOrigin,paymentPreviewAccount:firstPaintAccount,nativeBody,officialPaymentElement:sandboxProfile?.official_payment_element!==false,
          paymentComponentOrigin:paymentComponentOrigin(env.WHOP_PAYMENT_COMPONENT_ORIGIN),
          liveCheckoutUnavailable:release.environment!=='sandbox'&&!productionLive,
          productionLive,firstPaintPolicy,firstPaintPolicyStatus,
          expressPilot:productionLive&&env.WHOP_PRODUCTION_EXPRESS_ENABLED==='true'&&s.production_express_enabled!==false,
          productionQuoteOnly:release.environment==='production'&&sandboxProfile?.enabled===true&&!productionLive,
          productionPreviewAccount:release.environment==='production'&&sandboxProfile?.enabled===true?sandboxProfile.account_id:null,
          tokenPayEnabled:env.WHOP_SANDBOX_TOKEN_PAYMENTS_ENABLED==='true'&&
            s.whop_token_payment_enabled===true
        }),{
          headers:{
            'Content-Type':'text/html; charset=utf-8',
            'Cache-Control':'no-store',
            'X-Content-Type-Options':'nosniff',
            'Referrer-Policy':'no-referrer',
            'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline' https://js.whop.com https://cdn.whop.com; style-src 'unsafe-inline' https:; font-src https: data:; img-src https: data:; frame-src https:; connect-src 'self' https:; frame-ancestors "+(nativeBody?"'self'":"'none'")+"; base-uri 'none'; form-action 'none'"
          }
        });
      } catch(e) {
        return reply({error:'Checkout preview unavailable',reason:e.message},400);
      }
    }
    // V12.1.0 App Proxy 诊断路由
    if (
      u.pathname === '/proxy/diagnostic' ||
      (
        u.pathname === '/' &&
        u.searchParams.has('signature')
      )
    ) {
      return proxyCheck(u,env,{diagnosticOnly:req.method==='GET'&&u.pathname==='/proxy/diagnostic'});
    }
    // US ZIP city/state suggestion; the upstream service receives ZIP only.
    if(u.pathname==='/proxy/zip' && req.method==='GET') {
      const proxy=await proxyCheck(u,env);
      if(!proxy.ok)return proxy;
      const zip=u.searchParams.get('zip')||'';
      if(!/^\d{5}$/.test(zip))return reply({error:'Valid five-digit ZIP required'},400);
      try{
        const upstream=await fetch('https://api.zippopotam.us/us/'+zip,{
          redirect:'manual',signal:AbortSignal.timeout(4500),
          headers:{Accept:'application/json'}
        });
        if(!upstream.ok)return reply({error:'ZIP unavailable'},404);
        const data=await upstream.json(),first=data?.places?.[0];
        const city=String(first?.['place name']||'').slice(0,100);
        const state=String(first?.['state abbreviation']||'');
        if(!city||!/^[A-Z]{2}$/.test(state))return reply({error:'ZIP unavailable'},404);
        return reply({zip,city,state,source:'US ZIP directory',street_verified:false});
      }catch{return reply({error:'ZIP lookup failed'},502);}
    }
    if (u.pathname === '/checkout-preview') {
      return new Response(checkoutPreviewHtml(), {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'no-referrer',
          'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
        }
      });
    }
    if(u.pathname==='/admin/credentials/status') {
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      return reply({
        write_enabled:credentialWriteReady(env),
        credential_values_exposed:false,
        d1_binding_ready:!!env.MANAGER_DB,
        d1_key_configured:!!env.MANAGER_CREDENTIAL_KEY,
        d1_key_format_valid:!env.MANAGER_CREDENTIAL_KEY||/^[0-9a-f]{64}$/i.test(env.MANAGER_CREDENTIAL_KEY),
        d1_active:env.MANAGER_STORAGE_MODE==='d1',
        d1_snapshot_readable:env.MANAGER_STORAGE_MODE==='d1'&&Number.isSafeInteger(env.MANAGER_CREDENTIAL_REVISION)&&env.MANAGER_CREDENTIAL_REVISION>0,
        d1_revision:env.MANAGER_STORAGE_MODE==='d1'?env.MANAGER_CREDENTIAL_REVISION:null,
        d1_counts:env.MANAGER_STORAGE_MODE==='d1'?{shopify:Object.keys(JSON.parse(env.SHOPIFY_STORES)).length,whop:Object.keys(JSON.parse(env.WHOP_ACCOUNTS)).length}:null,
        migration_available:env.MANAGER_STORAGE_MODE!=='d1'&&!!env.MANAGER_DB&&(!env.MANAGER_CREDENTIAL_KEY||/^[0-9a-f]{64}$/i.test(env.MANAGER_CREDENTIAL_KEY)),
        mode:env.MANAGER_STORAGE_MODE==='d1'?'d1':credentialWriteReady(env)?'secure_cloudflare_write':'read_only',
        allowed_kinds:['shopify','whop']
      });
    }
    // Health 健康检测接口
    if (u.pathname === '/health') {
      // Validate encrypted Cloudflare secret JSON without returning any secret.
      // Keep 200 so Shopify/CDN error-page substitution cannot obscure the
      // health verdict; monitoring reads status/configuration_valid.
      let configuration_valid = false;
      try { config(env); configuration_valid = true; } catch {}
      return reply({
        status: configuration_valid ? 'ok' : 'configuration_error',
        configuration_valid,
        version: VERSION,
        database_required: false,
        payment_enabled: false,
        automatic_order_sync: false
      });
    }
    // Unsigned root is the admin entrance; signed root remains Shopify App Proxy.
    if (u.pathname === '/') {
      return Response.redirect(u.origin + '/dashboard',302);
    }
    // 双管理界面
    if (
      u.pathname === '/manager' ||
      u.pathname === '/dashboard'
    ) {
      return new Response(
        enhanceAdminHtml(u.pathname === '/dashboard' ? DASHBOARD : PAGE,VERSION),
        {
          headers: {
            'Content-Type':
              'text/html; charset=utf-8',
            'Cache-Control':
              'no-store',
            'X-Content-Type-Options':
              'nosniff',
            'Referrer-Policy':
              'no-referrer',
            'Content-Security-Policy':
              "default-src 'none'; " +
              "script-src 'unsafe-inline'; " +
              "style-src 'unsafe-inline'; " +
              "img-src 'self' data: https:; " +
              "connect-src 'self'; " +
              "frame-src 'none'; " +
              "frame-ancestors 'none'; " +
              "base-uri 'none'; " +
              "form-action 'none'"
          }
        }
      );
    }
    // 未知路径
    if (!u.pathname.startsWith('/admin/')) {
      return reply({
        error: 'Diagnostic worker only'
      },404);
    }
    // 管理员身份验证
    if (!await authorized(req,env)) {
      return reply({
        error: 'Unauthorized'
      },401);
    }
    let c;
    try {
      c = config(env);
    } catch (e) {
      return reply({
        error: e.message
      },400);
    }
    // Standalone Whop checks also support accounts not linked to any store.
    if(u.pathname==='/admin/whop-onboarding-selfcheck'&&req.method==='GET'){
      const id=u.searchParams.get('id'),w=own(c.whops,id)?c.whops[id]:null;
      if(!w)return reply({error:'Whop account not found'},404);
      const environment=checkoutEnvironment(w);
      const checks=[],add=(key,state,detail)=>checks.push({key,state,detail});
      add('credentials',valid(w.api_key)&&valid(w.webhook_secret)?'pass':'pending','API Key 与 Webhook Secret 配置状态');
      add('identity',/^biz_[A-Za-z0-9]+$/.test(w.account_id||'')&&/^prod_[A-Za-z0-9]+$/.test(w.product_id||'')?'pass':'pending','账户及产品标识配置状态');
      let verified=null;try{verified=await test('whop',w);}catch{}
      add('whop',verified?.connected&&verified?.account_ownership_verified?'pass':'unknown',verified?.connected&&verified?.account_ownership_verified?'已核实产品属于当前 Whop 账户':'无法核实产品归属或 API 连接，HTTP '+(verified?.http_status||'未知'));
      add('environment',['sandbox','production'].includes(environment)?'pass':'pending',environment==='sandbox'?'Sandbox 测试环境':environment==='production'?'Production 正式环境（不代表真实付款已验证）':'请选择明确的账户环境');
      add('binding',w.enabled===true?'pass':'pending',w.enabled===true?'账户已启用':'账户尚未启用');
      const webhookUrl=u.origin+'/webhook/'+encodeURIComponent(id);
       const webhookEvidence={configuration:'unverified',delivery:'unverified',signature:'unverified',http_status:null,delivery_http_status:null};
       if(environment==='production'&&verified?.connected&&verified?.account_ownership_verified&&valid(w.api_key)){
         // Official current API: GET /webhooks and GET /webhooks/{id}/deliveries.
         // Never return provider objects: they may contain secrets and customer data.
         const base=whopApiBase(w,environment);
         const read=async path=>{
           const response=await fetch(base+path,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(8000),headers:{Authorization:'Bearer '+w.api_key,Accept:'application/json','Api-Version-Date':'2026-11-23-3'}});
           return {status:response.status,body:response.ok?await response.json():null};
         };
         try{
           const query=new URLSearchParams({account_id:w.account_id,first:'100'});
           const listed=await read('/webhooks?'+query);
           webhookEvidence.http_status=listed.status;
           if([401,403].includes(listed.status))webhookEvidence.configuration='permission_denied';
           else if(Array.isArray(listed.body?.data)){
             const matches=listed.body.data.filter(h=>h?.resource_id===w.account_id&&h.url===webhookUrl&&/^hook_[A-Za-z0-9]+$/.test(h.id||''));
             if(matches.length===1){
               const h=matches[0];
               webhookEvidence.configuration=h.enabled!==true?'disabled':!Array.isArray(h.events)||!h.events.includes('payment.succeeded')?'required_event_missing':'matched';
               if(h.enabled===true&&Array.isArray(h.events)&&h.events.includes('payment.succeeded')){
                 const deliveries=await read('/webhooks/'+encodeURIComponent(h.id)+'/deliveries?first=20');
                 webhookEvidence.delivery_http_status=deliveries.status;
                 if([401,403].includes(deliveries.status))webhookEvidence.delivery='permission_denied';
                 else if(Array.isArray(deliveries.body?.data)){
                   const rows=deliveries.body.data;
                   const latest=rows[0];
                   webhookEvidence.delivery=latest?(latest.success===true&&latest.response_code>=200&&latest.response_code<300?'latest_success':'latest_not_confirmed'):'no_recent_delivery';
                   if(latest&&typeof latest.sent_at==='string'&&Number.isFinite(Date.parse(latest.sent_at)))webhookEvidence.last_delivery_at=new Date(latest.sent_at).toISOString();
                   // Historical provider response is not a fresh local signature check.
                   const proof=rows.find(d=>d?.success===true&&d.response_code>=200&&d.response_code<300&&d.response_body?.verified===true&&d.response_body?.success===true&&typeof d.sent_at==='string'&&Number.isFinite(Date.parse(d.sent_at)));
                   if(proof){webhookEvidence.signature='historical_receiver_ack';webhookEvidence.signature_ack_at=new Date(proof.sent_at).toISOString();}
                 }
               }
             }else webhookEvidence.configuration=matches.length>1?'ambiguous':listed.body.page_info?.has_next_page===false?'not_found':'incomplete_listing';
           }
         }catch{}
       }
       const configLabels={matched:'地址及 payment.succeeded 订阅已核对',disabled:'接收端点已停用',required_event_missing:'缺少 payment.succeeded 订阅',permission_denied:'Webhook 读取权限不足',not_found:'未找到当前地址',ambiguous:'多个匹配端点，需核对',incomplete_listing:'列表未完整核对',unverified:'接收地址及订阅未验证'};
       const deliveryLabels={latest_success:'最近投递成功',latest_not_confirmed:'最近投递未确认成功',no_recent_delivery:'暂无近期投递',permission_denied:'投递记录读取权限不足',unverified:'投递记录未验证'};
       add('webhook',!valid(w.webhook_secret)||['disabled','required_event_missing','not_found','permission_denied'].includes(webhookEvidence.configuration)?'pending':'manual',
         (valid(w.webhook_secret)?'签名密钥已配置':'请配置 Webhook 签名密钥')+'；'+configLabels[webhookEvidence.configuration]+'；'+deliveryLabels[webhookEvidence.delivery]+(webhookEvidence.signature==='historical_receiver_ack'?'；历史接收端返回签名通过（非本次独立签名验证）':'；当前签名投递未验证'));
      // Read-only permission probes; never infer write permissions from GET.
      const probes=[];
      if(['sandbox','production'].includes(environment)&&valid(w.api_key)&&/^biz_[A-Za-z0-9]+$/.test(w.account_id||'')&&/^prod_[A-Za-z0-9]+$/.test(w.product_id||'')){
        const base=whopApiBase(w,environment);
        const targets=[['Plan 读取','/variants?'+new URLSearchParams({account_id:w.account_id,product_ids:w.product_id})],['付款读取','/payments?'+new URLSearchParams({account_id:w.account_id,first:'1'})]];
        await Promise.all(targets.map(async ([label,path])=>{
          let state='unknown',http_status=null;
          try{
            const response=await fetch(base+path,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(10000),headers:{Authorization:'Bearer '+w.api_key,Accept:'application/json','Api-Version-Date':'2026-11-23-3'}});
            http_status=response.status;
            if(response.ok){const body=await response.json();if(Array.isArray(body?.data))state='pass';}
            else if([401,403].includes(http_status))state='denied';
          }catch{}
          probes.push({label,state,http_status});
        }));
      }
      add('api_permission_review',probes.some(p=>p.state==='denied')?'pending':'manual',
        (probes.length?probes.map(p=>p.label+'：'+(p.state==='pass'?'通过':p.state==='denied'?'认证或权限不足':'未确认')+(p.http_status?' (HTTP '+p.http_status+')':'')).join('；'):'读取权限尚未验证')+'；创建 Plan、扣款及其他权限尚未验证。');
      let walletOrigin=null;try{walletOrigin=paymentComponentOrigin(env.WHOP_PAYMENT_COMPONENT_ORIGIN);}catch{}
      const wallet=await walletDomainChecks({origin:walletOrigin,profile:w,readTemplate:verified?.connected&&verified?.account_ownership_verified?readProductionTemplatePolicy:async()=>null,expectedFile:"7b2276657273696f6e223a312c227073704964223a2236343641384242363234393134464232453835354239443531364642353530333338314132444446383545414643463630323336443830413044434235334632222c22637265617465644f6e223a313736303636343737373433327d"});
      checks.push(...wallet.checks);
      return reply({read_only:true,whop_id:id,environment,checks,checked_at:new Date().toISOString(),webhook_url:webhookUrl,webhook_evidence:webhookEvidence,wallet_domain_hostname:wallet.hostname,payment_attempted:false,order_created:false});
    }
    // Explicitly requested repair for an existing store; never expose the token.
    if(u.pathname==='/admin/onboarding-storefront-token'&&req.method==='POST'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      if(!credentialWriteReady(env))return reply({error:'Secure configuration writing unavailable'},503);
      if(!String(req.headers.get('Content-Type')||'').toLowerCase().startsWith('application/json'))return reply({error:'JSON required'},415);
      let body;try{const raw=await req.text();if(raw.length>512)throw Error('size');body=JSON.parse(raw);}catch{return reply({error:'Invalid request'},400);}
      const id=body?.store_id;
      if(typeof id!=='string'||!/^[A-Za-z0-9_-]{1,64}$/.test(id)||body.confirm!==id)return reply({error:'Explicit store confirmation required'},400);
      const store=own(c.stores,id)?c.stores[id]:null;
      if(!store)return reply({error:'Store not found'},404);
      if(valid(store.storefront_access_token)){
        let current=await verifyStorefrontToken(store.domain,store.storefront_access_token);
        if(current.verified)current=await verifyStorefrontCart(store.domain,store.storefront_access_token);
        if(current.verified)return reply({success:true,storefront_status:'existing_verified',read_verified:true,cart_verified:true});
        if(![401,403].includes(current.provider_http_status))return reply({error:'Current token verification inconclusive; no replacement attempted',...current},409);
      }
      const found=await discoverShopifyStore(store,fetch,{internalToken:true,createToken:true});
      const token=found.internal_storefront_token;
      if(found.status!==200||!token)return reply({error:'无法自动获取 Storefront Token；请检查应用 Storefront API 权限，或手动配置。',stage:found.result?.stage||null,storefront_status:found.result?.storefront_status||null,provider_http_status:found.result?.provider_http_status||null,reason:found.result?.reason||null,missing_storefront_scopes:found.result?.missing_storefront_scopes||[]},422);
      const verification=await verifyStorefrontToken(store.domain,token);
      if(!verification.verified)return reply({error:'Storefront Token 未通过读取验证',...verification},verification.provider_http_status===null?502:422);
      const cartVerification=await verifyStorefrontCart(store.domain,token);
      if(!cartVerification.verified)return reply({error:'Storefront cart API verification failed',...cartVerification},422);
      const saved=await updateCredential(env,{kind:'shopify',id,confirm:id,patch:{storefront_access_token:token}});
      return reply(saved.ok?{success:true,storefront_status:found.result.storefront_status,read_verified:true,cart_verified:true,note:'配置写入已接受，重新自检确认生效'}:saved.result,saved.status);
    }
    // Onboarding checks are read-only and support newly saved, disabled profiles.
    // Store deployment credentials in dedicated encrypted Worker bindings, never SHOPIFY_STORES.
    if(u.pathname==='/admin/shopify-deployment-token'&&['GET','POST'].includes(req.method)){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      const id=u.searchParams.get('id'),store=own(c.stores,id)?c.stores[id]:null;
      if(!store)return reply({error:'Store not found'},404);
      const app=String(store.client_id||'');
      if(!/^[a-zA-Z0-9_-]{16,128}$/.test(app))return reply({error:'Invalid Shopify app identity'},400);
      const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(app));
      const name='SHOPIFY_DEPLOY_'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
      if(req.method==='GET')return reply({configured:typeof env[name]==='string'&&env[name].length>0,store_id:id,authorization_verified:false,publication_available:false});
      if(!credentialWriteReady(env))return reply({error:'Secure credential writing unavailable'},503);
      if(!String(req.headers.get('Content-Type')||'').toLowerCase().startsWith('application/json'))return reply({error:'JSON required'},415);
      let body;try{const raw=await req.text();if(raw.length>4096)return reply({error:'Payload too large'},413);body=JSON.parse(raw);}catch{return reply({error:'Invalid JSON'},400);}
      const token=typeof body?.token==='string'?body.token.trim():'';
      if(body?.confirm!==id||token.length<20||token.length>3000||/\s/.test(token))return reply({error:'Invalid token or confirmation'},400);
      const endpoint='https://api.cloudflare.com/client/v4/accounts/'+env.CLOUDFLARE_ACCOUNT_ID+'/workers/scripts/whop-to-shopify/secrets';
      const headers={Authorization:'Bearer '+env.CLOUDFLARE_MANAGEMENT_TOKEN,'Content-Type':'application/json',Accept:'application/json'};
      let res;
      try{
        res=await fetch(endpoint,{method:'PUT',redirect:'manual',signal:AbortSignal.timeout(45000),headers,body:JSON.stringify({name,type:'secret_text',text:token})});
      }catch(e){
        const reason=['TimeoutError','AbortError'].includes(e?.name)?'CLOUDFLARE_WRITE_TIMEOUT':'CLOUDFLARE_WRITE_TRANSPORT_ERROR';
        return reply({error:'Cloudflare 保存结果未知，请重新自检确认，不要重复提交',reason,save_status:'unknown'},502);
      }
      let data=null;try{data=await res.json();}catch{}
      const codes=Array.isArray(data?.errors)?data.errors.map(e=>Number(e?.code)).filter(Number.isSafeInteger).slice(0,5):[];
      if(!res.ok||data?.success!==true){
        const reason=res.status===401?'CLOUDFLARE_AUTH_FAILED':res.status===403?'CLOUDFLARE_PERMISSION_DENIED':res.status===404?'CLOUDFLARE_WORKER_NOT_FOUND':res.status===429?'CLOUDFLARE_RATE_LIMIT':res.status>=300&&res.status<400?'CLOUDFLARE_UNEXPECTED_REDIRECT':!data?'CLOUDFLARE_RESPONSE_NOT_JSON':'CLOUDFLARE_SECRET_WRITE_REJECTED';
        return reply({error:'Cloudflare 加密保存未确认',reason,provider_http_status:res.status,provider_error_codes:codes,save_status:res.status>=400&&res.status<500?'rejected':'unknown'},502);
      }
      return reply({success:true,store_id:id,authorization_verified:false,publication_available:false});
    }
    if(u.pathname==='/admin/shopify-onboarding-evidence'&&['GET','POST'].includes(req.method)){
      const id=u.searchParams.get('id'),store=own(c.stores,id)?c.stores[id]:null;
      if(!store)return reply({error:'Store not found'},404);
      const proxy=await onboardingEvidence(env,id,store,'proxy'),publish=await onboardingEvidence(env,id,store,'publish');
      if(!proxy||!publish)return reply({error:'Evidence unavailable'},503);
      if(req.method==='GET')return reply({proxy:await proxy.read(),publication:await publish.read()});
      if(!String(req.headers.get('Content-Type')||'').toLowerCase().startsWith('application/json'))return reply({error:'JSON required'},415);
      let body;try{const raw=await req.text();if(raw.length>2048)throw Error('size');body=JSON.parse(raw);}catch{return reply({error:'Invalid request'},400);}
      const proof=await proxy.decode(body.evidence);
      if(body.confirm!==id||!proof||proof.verified!==true||proof.saved===true||!Number.isFinite(proof.at)||Math.abs(Date.now()-proof.at)>600000)return reply({error:'Invalid or expired proxy evidence'},400);
      const saved=await proxy.save({verified:true});
      return reply({success:saved},saved?200:502);
    }
    if(u.pathname==='/admin/shopify-deployment-verify'&&req.method==='POST'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      const id=u.searchParams.get('id'),store=own(c.stores,id)?c.stores[id]:null;
      if(!store)return reply({error:'Store not found'},404);
      if(!String(req.headers.get('Content-Type')||'').toLowerCase().startsWith('application/json'))return reply({error:'JSON required'},415);
      let body;try{const raw=await req.text();if(raw.length>2048)throw Error('size');body=JSON.parse(raw);}catch{return reply({error:'Invalid request'},400);}
      const checked=await shopifyVerification({env,store,id,body});
      if(body.action==='status'&&body.mode==='publish'&&checked.result.publication_verified===true){
        const evidence=await onboardingEvidence(env,id,store,'publish');
        const existing=await evidence?.read();
        checked.result.evidence_saved=existing?.run_id===checked.result.run_id||await evidence?.save({verified:true,run_id:checked.result.run_id})===true;
      }
      return reply(checked.result,checked.status);
    }
    if(u.pathname==='/admin/payment-component-deploy'&&['GET','POST'].includes(req.method)){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      const repo=String(env.GITHUB_REPOSITORY||'').trim().toLowerCase();
      if(repo!=='propensityvchristie6027-ux/shopify-whop-manager'||!env.GITHUB_DEPLOY_TOKEN)return reply({ok:false,reason:'DEPLOYMENT_CONFIGURATION_INVALID'},503);
      const base='https://api.github.com/repos/'+repo, wf='/actions/workflows/validate-payment-element.yml';
      let stage='run_lookup', phase='configuration';
      const failure=(reason,http)=>{console.warn('payment_component_deploy',JSON.stringify({stage,phase,reason,http_status:http||null}));return reply({ok:false,reason,stage,phase,http_status:http||null},502);};
      const call=async(path,method='GET',body)=>{
        stage=path.includes('/dispatches')?'dispatch':path.includes('/variables/')?'readiness':path.includes('/jobs?')?'jobs':'run_lookup';
        phase='request_headers';
        const token=String(env.GITHUB_DEPLOY_TOKEN).trim();
        if(!token||/[^\x21-\x7e]/.test(token))throw new TypeError('invalid token format');
        const headers=new Headers({Authorization:'Bearer '+token,Accept:'application/vnd.github+json','User-Agent':'Shopify-Whop-Manager','X-GitHub-Api-Version':'2022-11-28'});
        if(body!==undefined)headers.set('Content-Type','application/json');
        phase='request_build';
        const controller=new AbortController();
        const request=new Request(base+path,{method,redirect:'manual',signal:controller.signal,headers,...(body!==undefined?{body:JSON.stringify(body)}:{})});
        const timer=setTimeout(()=>controller.abort(),15000);
        try{
          phase='network_fetch';
          const response=await fetch(request);
          phase='response_parse';
          return {ok:response.ok,http:response.status,data:response.status===204?null:await response.json().catch(()=>null)};
        }finally{clearTimeout(timer);}
      };
      try{
        const list=await call(wf+'/runs?per_page=30');
        const classify=http=>http>=300&&http<400?'GITHUB_UNEXPECTED_REDIRECT':http===401?'GITHUB_AUTH_FAILED':http===403?'GITHUB_PERMISSION_OR_RATE_LIMIT':http===404?'GITHUB_RESOURCE_NOT_FOUND':http===429?'GITHUB_RATE_LIMIT':http>=500?'GITHUB_UPSTREAM_ERROR':'GITHUB_REQUEST_REJECTED';
        if(!list.ok)return failure(classify(list.http),list.http);
        if(!Array.isArray(list.data?.workflow_runs))return failure('GITHUB_INVALID_RESPONSE',list.http);
        const runs=(list.data?.workflow_runs||[]).filter(x=>x.head_branch==='main'&&x.event!=='pull_request');
        const active=runs.find(x=>x.status!=='completed');
        if(req.method==='POST'){
          if(active)return reply({ok:true,state:'running',run_id:active.id});
          const ready=await call('/actions/variables/PORTABLE_DEPLOY_READY');
          if(!ready.ok)return failure(ready.http===403||ready.http===404?'GITHUB_READINESS_VARIABLE_UNAVAILABLE':classify(ready.http),ready.http);
          if(ready.data?.value!=='true')return reply({ok:false,reason:'DEPLOY_READY_NOT_VERIFIED',stage:'readiness',http_status:ready.http},409);
          const requestId=crypto.randomUUID();
          const dispatched=await call(wf+'/dispatches','POST',{ref:'main',inputs:{request_id:requestId}});
          if(!dispatched.ok)return failure(dispatched.http===403||dispatched.http===404?'GITHUB_DISPATCH_PERMISSION_OR_WORKFLOW_UNAVAILABLE':classify(dispatched.http),dispatched.http);
          return reply({ok:true,state:'pending',request_id:requestId,http_status:dispatched.http});
        }
        const requestId=u.searchParams.get('request_id');
        const run=requestId?runs.find(x=>x.display_title==='PaymentElement '+requestId):active||runs[0];
        if(requestId&&!run)return reply({ok:true,state:'pending',request_id:requestId});
        if(!run)return reply({ok:true,state:'not_started'});
        if(run.status!=='completed')return reply({ok:true,state:'running',run_id:run.id});
        const jobs=await call('/actions/runs/'+run.id+'/jobs?per_page=100');
        if(!jobs.ok)return failure(classify(jobs.http),jobs.http);
        const deployed=jobs.ok&&jobs.data?.jobs?.some(j=>j.name==='preview'&&j.conclusion==='success');
        let health='not_checked',health_reason=null,health_http_status=null;
        const health_paths={};
        let health_transport=null;
        if(run.conclusion==='success'&&deployed){
          let phase='origin_config',timer;
          try{
            const origin=new URL(String(env.WHOP_PAYMENT_COMPONENT_ORIGIN||'').trim());
            if(origin.protocol!=='https:'||origin.username||origin.password||origin.pathname!=='/'||origin.search||origin.hash||origin.port||!/^whop-payment-element-preview\.[a-z0-9-]+\.workers\.dev$/.test(origin.hostname)||origin.hostname!==new URL(env.WORKER_BASE_URL).hostname.replace(/^whop-to-shopify\./,'whop-payment-element-preview.'))throw Error('invalid origin');
            phase='service_binding';
            const service=env.WHOP_COMPONENT_HEALTH;
            if(typeof service?.fetch!=='function')throw Error('service binding missing');
            health_transport='service_binding';
            const read=request=>service.fetch(request);
            phase='request_build';
            const controller=new AbortController();
            const request=new Request(origin.href,{redirect:'manual',signal:controller.signal});
            timer=setTimeout(()=>controller.abort(),10000);
            phase='network_fetch';
            let response=await read(request);
            health_paths.root=response.status;
            if(response.status===404){await response.body?.cancel();response=await read(new Request(new URL('/index.html',origin),{redirect:'manual',signal:controller.signal}));health_paths.index=response.status;
              if(response.status===301||response.status===308){const target=new URL(response.headers.get('location')||'/index.html',origin);if(target.origin===origin.origin&&target.pathname==='/'&&!target.search&&!target.hash){await response.body?.cancel();response=await read(new Request(target,{redirect:'manual',signal:controller.signal}));health_paths.canonical=response.status;}}}
            health_http_status=response.status;
            phase='response_parse';
            if(!response.ok)health_reason=response.status>=300&&response.status<400?'unexpected_redirect':'http_error';
            else if(!/text\/html/i.test(response.headers.get('content-type')||''))health_reason='not_html';
            else{
              const html=(await response.text()).slice(0,65536);
              health_reason=/Hello World!/i.test(html)?'placeholder_html':!/<script\b[^>]*\bsrc=["']\/main\.js["']/i.test(html)?'script_missing':!/<div\b[^>]*\bid=["']root["']/i.test(html)?'root_missing':null;
              if(!health_reason){
                const asset=await read(new Request(new URL('/main.js',origin),{redirect:'manual',signal:controller.signal}));
                health_paths.javascript=asset.status;
                if(!asset.ok||!/javascript|ecmascript/i.test(asset.headers.get('content-type')||''))health_reason='asset_unavailable';
                if(!health_reason){if((await asset.arrayBuffer()).byteLength===0)health_reason='asset_empty';}
                else await asset.body?.cancel();
              }
            }
            health=health_reason?'failed':'html_available';
          }catch(e){health='failed';health_reason=e?.name==='AbortError'?'timeout':phase;}
          finally{if(timer!==undefined)clearTimeout(timer);}
          if(health==='failed')console.warn('payment_component_health',JSON.stringify({health_reason,health_http_status,health_paths}));
        }
        return reply({ok:true,state:run.conclusion==='success'&&deployed?'deployed':'not_deployed',run_id:run.id,conclusion:run.conclusion,health,health_reason,health_http_status,health_paths,health_transport});
      }catch(e){return failure(['TimeoutError','AbortError'].includes(e?.name)?'GITHUB_TIMEOUT':e?.name==='TypeError'?'GITHUB_FETCH_ERROR':'DEPLOYMENT_REQUEST_FAILED');}
    }
    if(u.pathname==='/admin/shopify-deployment-authorization'&&req.method==='GET'||u.pathname==='/admin/github-token-diagnostic'&&req.method==='GET'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      const id=u.searchParams.get('id'),store=own(c.stores,id)?c.stores[id]:null;
      if(u.pathname!=='/admin/github-token-diagnostic'&&!store)return reply({error:'Store not found'},404);
      const token=typeof env.GITHUB_DEPLOY_TOKEN==='string'?env.GITHUB_DEPLOY_TOKEN.trim():'';
      if(!token)return reply({ok:false,reason:'GITHUB_DEPLOY_TOKEN_MISSING',read_only:true},503);
      const repository=String(env.GITHUB_REPOSITORY||'').trim();
      if(!/^[A-Za-z0-9][A-Za-z0-9-]*\/[A-Za-z0-9_.-]+$/.test(repository)||repository.toLowerCase()!=='n327915941-gif/shopify-whop-manager')return reply({ok:false,reason:'INDEPENDENT_GITHUB_REPOSITORY_INVALID',read_only:true,write_permissions_verified:false,publication_available:false},503);
      const base='https://api.github.com/repos/'+repository;
      const headers={Authorization:'Bearer '+token,Accept:'application/vnd.github+json','User-Agent':'Shopify-Whop-Manager','X-GitHub-Api-Version':'2022-11-28'};
      const check=async path=>{
        for(let attempt=0;attempt<2;attempt++){
          try{
            const res=await fetch(base+path,{headers,redirect:'manual',signal:AbortSignal.timeout(18000)});
            const h=res.headers;
            const permissions=h.get('x-accepted-github-permissions')||'';
            const remaining=h.get('x-ratelimit-remaining')||'';
            const sso=h.get('x-github-sso')||'';
            let message='';
            if(!res.ok){try{const data=await res.json();message=typeof data.message==='string'?data.message:'';}catch{}}
            else if(res.body)await res.body.cancel().catch(()=>{});
            const reason=res.ok?'OK':res.status===401?'GITHUB_TOKEN_INVALID':remaining==='0'||res.status===429||/rate limit/i.test(message)?'GITHUB_RATE_LIMIT':sso.startsWith('required')?'GITHUB_SSO_REQUIRED':/resource not accessible by (personal access token|integration)/i.test(message)?'GITHUB_TOKEN_PERMISSION_INSUFFICIENT':res.status===403?'GITHUB_PERMISSION_DENIED':res.status===404?'GITHUB_REPOSITORY_OR_PERMISSION_NOT_FOUND':res.status>=300&&res.status<400?'GITHUB_UNEXPECTED_REDIRECT':'GITHUB_HTTP_ERROR';
            return {ok:res.ok,http_status:res.status,reason,required_permissions:/^[a-z_ =,;]+$/.test(permissions)&&permissions.length<256?permissions:null,rate_limit_remaining:/^\d+$/.test(remaining)?Number(remaining):null,sso_required:sso.startsWith('required')};
          }catch(e){
            if(attempt===1)return {ok:false,http_status:null,reason:['TimeoutError','AbortError'].includes(e?.name)?'GITHUB_REQUEST_TIMEOUT':'GITHUB_NETWORK_ERROR'};
          }
        }
      };
      const [actions,secrets,workflow]=await Promise.all([check('/actions/workflows?per_page=1'),check('/actions/secrets/public-key'),check('/actions/workflows/shopify-isolated-verify.yml')]);
      if(u.pathname==='/admin/github-token-diagnostic'){
        const [contents,metadata]=await Promise.all([check('/contents?ref=deploy%2Flegacy-manager-backup'),check('')]);
        return reply({ok:actions.ok&&secrets.ok&&contents.ok&&metadata.ok,read_only:true,actions_read:actions,secrets_public_key_read:secrets,contents_read:contents,metadata_read:metadata,verification_workflow:workflow,write_permissions_verified:false,publication_available:false});
      }
      return reply({ok:actions.ok&&secrets.ok,read_only:true,store_id:id,actions_read:actions,secrets_public_key_read:secrets,verification_workflow:workflow,write_permissions_verified:false,publication_available:false});
    }
    if(u.pathname==='/admin/association-selfcheck'&&req.method==='GET'){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      const id=u.searchParams.get('id'),s=own(c.stores,id)?c.stores[id]:null;
      if(!s)return reply({error:'Store not found'},404);
      const w=c.whops[s.whop_profile],environment=checkoutEnvironment(w),checks=[];
      const add=(key,state,detail)=>checks.push({key,state,detail});
      const state=v=>v?'pass':'pending';
      add('association',state(!!w),w?'已绑定 '+s.whop_profile:'未关联有效 Whop 配置');
      add('store_enabled',state(s.enabled===true),s.enabled?'Shopify 已启用':'Shopify 未启用');
      add('whop_enabled',state(w?.enabled===true),w?.enabled?'Whop 已启用':'Whop 未启用或未关联');
      const probe=async fn=>{try{return await fn();}catch{return null;}};
      const [installation,whop]=await Promise.all([probe(()=>installationTest(s)),w?probe(()=>test('whop',w)):null]);
      add('installation',installation?.installation_verified?'pass':'pending',installation?.installation_verified?'店铺身份及应用连接已验证':'店铺身份未验证');
      add('whop',whop?.connected&&whop?.account_ownership_verified?'pass':'pending',whop?.connected&&whop?.account_ownership_verified?'关联产品及账户归属已验证':'关联产品或账户归属未验证');
      const plan=String(s.whop_embed_test_plan_id||w?.embed_test_plan_id||'');
      if(plan&&w&&['sandbox','production'].includes(environment)){
        const match=await probe(async()=>{
          if(!/^plan_[A-Za-z0-9]+$/.test(plan))return false;
          const res=await fetch(whopApiBase(w,environment)+'/variants/'+encodeURIComponent(plan),{headers:{Authorization:'Bearer '+w.api_key,Accept:'application/json','Api-Version-Date':'2026-11-25'},redirect:'manual',signal:AbortSignal.timeout(10000)});
          if(!res.ok)return false;
          const p=await res.json();return p.id===plan&&p.account?.id===w.account_id&&p.product?.id===w.product_id;
        });
        add('plan',state(match===true),match?'固定 Plan 归属已核对':'固定 Plan 未通过归属检查');
      }else add('plan','manual','未配置固定 Plan；动态订单 Plan 需要按实际购物车验证');
      const route=checkoutRouteReadiness(s,w,env);
      add('routing','manual','当前路由配置：'+route.entry+'；实际浏览器跳转需验证');
      add('environment',state(environment==='production'?route.productionCheckoutEnabled:route.sandboxExecutionReady),'当前环境 '+environment+'；仅检查发布及运行配置，不验证实际付款');
      add('queue',state(typeof env.WHOP_ORDER_QUEUE?.send==='function'),'仅检查 Queue 绑定是否存在，不发送消息');
      add('webhook',valid(w?.webhook_secret)?'manual':'pending',valid(w?.webhook_secret)?'已配置签名密钥；实际投递及路由需验证':'缺少签名密钥');
      add('sync',state(s.enable_order_import===true&&s.enable_webhook_order_sync===true&&env.WHOP_AUTO_ORDER_SYNC_ENABLED==='true'),'检查全局及店铺订单同步开关；未执行建单');
      add('isolation','manual','实际付款归属与跨店铺防重复建单需独立联调验证');
      return reply({read_only:true,store_id:id,whop_id:w?s.whop_profile:null,environment,checks,webhook_url:w?u.origin+'/webhook/'+encodeURIComponent(s.whop_profile):null,payment_attempted:false,order_created:false});
    }
    if(u.pathname==='/admin/onboarding-selfcheck'&&req.method==='GET'){
      const id=u.searchParams.get('id'),s=own(c.stores,id)?c.stores[id]:null;
      if(!s)return reply({error:'Store not found'},404);
      const w=c.whops[s.whop_profile],environment=checkoutEnvironment(w);
      const checks=[];
      const add=(key,state,detail)=>checks.push({key,state,detail});
      const state=(value)=>value?'pass':'pending';
      const probe=async(fn)=>{try{return await fn();}catch{return null;}};
      const storefront=async()=>{
        if(!valid(s.storefront_access_token))return {missing:true};
        return verifyStorefrontToken(s.domain,s.storefront_access_token);
      };
      const proxy=async()=>{
        const res=await fetch('https://'+s.domain+'/a/checkouts/proxy/diagnostic',{redirect:'manual',signal:AbortSignal.timeout(10000),headers:{Accept:'application/json'}});
        let d=null;try{if(res.headers.get('content-type')?.includes('application/json'))d=await res.json();}catch{}
        const reason=d?.diagnostic_source==='worker_proxy'&&['SIGNED_PARAMETERS_MISSING','SIGNATURE_FORMAT_OR_TIMESTAMP_INVALID','SHOP_NOT_CONFIGURED','SIGNATURE_MISMATCH'].includes(d.reason)?d.reason:res.status===401?'UPSTREAM_AUTH_REQUIRED':res.status>=300&&res.status<400?'UPSTREAM_REDIRECT':res.status===404?'PROXY_PATH_NOT_FOUND':'PROXY_RESPONSE_UNVERIFIED';
        return {http_status:res.status,reason,verified:res.ok&&d?.proxy_verified===true&&d.store===id&&d.shop===s.domain&&d.version===VERSION};
      };
      const [installation,token,appProxy]=await Promise.all([probe(()=>installationTest(s)),probe(storefront),probe(proxy)]);
      add('installation',installation?.installation_verified?'pass':'pending',installation?.installation_verified?'Installed application and shop identity verified':'Check installation and Client ID/Secret; HTTP '+(installation?.http_status||'unknown'));
      const required=['read_products','read_orders','write_orders','write_draft_orders','write_app_proxy','read_themes'];
      const scopes=installation?.installation_verified&&Array.isArray(installation.scopes)?installation.scopes:null;
      const missing=scopes?required.filter(x=>!scopes.includes(x)&&!(x.startsWith('read_')&&scopes.includes('write_'+x.slice(5)))):null;
      add('scopes',missing===null?'unknown':state(missing.length===0),missing===null?'Installed permissions unavailable':missing.length?'Missing: '+missing.join(', '):'Required permissions granted');
      add('storefront',token?.verified?'pass':token?.missing?'pending':'unknown',token?.verified?'Storefront product query verified; cart writes not tested':token?.missing?'Storefront token missing':'Storefront read not verified; HTTP '+(token?.provider_http_status||'unknown')+' · '+(token?.reason||'unknown'));
      const previousProxy=await (await onboardingEvidence(env,id,s,'proxy'))?.read();
      add('proxy',appProxy?.verified||((appProxy?.reason==='UPSTREAM_AUTH_REQUIRED'||appProxy?.reason==='UPSTREAM_REDIRECT')&&previousProxy?.verified===true)?'pass':'unknown',appProxy?.verified?'Signed App Proxy response verified independently of Whop':((appProxy?.reason==='UPSTREAM_AUTH_REQUIRED'||appProxy?.reason==='UPSTREAM_REDIRECT')&&previousProxy?.verified===true)?'浏览器签名验证已通过（历史记录；服务器访问受限）':'App Proxy /a/checkouts; HTTP '+(appProxy?.http_status||'unknown')+' · '+(appProxy?.reason||'TRANSPORT_UNCONFIRMED'));
      add('store_enabled',state(s.enabled===true),s.enabled===true?'Shopify 店铺已启用':'Shopify 店铺未启用，请在账户配置中开启 enabled');
      return reply({read_only:true,store_id:id,environment,checked_at:new Date().toISOString(),checks,webhook_url:u.origin+'/webhook/'+encodeURIComponent(s.whop_profile),payment_attempted:false,order_created:false});
    }
    // Read-only published storefront compatibility snapshot. No theme API writes.
    if(u.pathname==='/admin/theme-compatibility' && ['GET','POST'].includes(req.method)){
      if(!await authorized(req,env))return reply({error:'Unauthorized'},401);
      const confirming=req.method==='POST';
      if(confirming){if(!String(req.headers.get('Content-Type')||'').toLowerCase().startsWith('application/json'))return reply({error:'JSON required'},415);try{const raw=await req.text();if(raw.length>512||JSON.parse(raw)?.confirm!==true)return reply({error:'Explicit confirmation required'},400);}catch{return reply({error:'Invalid confirmation'},400);}}
      const storeId=u.searchParams.get('id'),store=own(c.stores,storeId)?c.stores[storeId]:null;
      if(!store)return reply({error:'Store unavailable'},404);
      const inspect=async path=>{
        try{
          const res=await fetch('https://'+store.domain+path,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(10000),headers:{Accept:'text/html'}});
          if(!res.ok||!res.headers.get('content-type')?.includes('text/html'))
            return {path,http_status:res.status,available:false};
          const reader=res.body?.getReader();if(!reader)return {path,available:false};
          let html='',bytes=0;const decoder=new TextDecoder();
          try{while(true){const next=await reader.read();if(next.done)break;bytes+=next.value.byteLength;if(bytes>3000000){await reader.cancel();return {path,available:false,reason:'HTML_LIMIT'};}html+=decoder.decode(next.value,{stream:true});}html+=decoder.decode();}finally{reader.releaseLock();}
          return {path,http_status:res.status,available:true,
            app_embed_present:/data-storefront-manager(?:\s|=|>)/i.test(html),
            compatibility_embed_present:/data-storefront-theme-compatibility(?:\s|=|>)/i.test(html),
            native_header_markers:/shopify-section-group-header-group/i.test(html),
            native_cart_markers:/cart-drawer|name=["']checkout["']/i.test(html),
            accelerated_checkout_markers:/shopify-accelerated-checkout|shopify-payment-button/i.test(html)};
        }catch{return {path,available:false,reason:'STOREFRONT_UNAVAILABLE'};}
      };
      const pages=await Promise.all(['/', '/cart'].map(inspect));
      // A denied storefront request is not a failed theme. Use the authorized
      // Admin API for metadata only; do not circumvent storefront restrictions.
      let themeCheck={status:'not_needed'}, embedState='unknown';
      if(true){
        try{
          const auth=await fetch('https://'+store.domain+'/admin/oauth/access_token',{
            method:'POST',redirect:'manual',signal:AbortSignal.timeout(10000),
            headers:{'Content-Type':'application/json'},
            body:JSON.stringify({grant_type:'client_credentials',client_id:store.client_id,client_secret:store.client_secret})});
          if(!auth.ok)themeCheck={status:'shopify_auth_unavailable',http_status:auth.status};
          else{
            const grant=await auth.json();
            const token=grant.access_token;
            if(typeof token!=='string'||!token)themeCheck={status:'shopify_auth_unavailable'};
            else{
              const query=async query=>{
                const r=await fetch('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
                  method:'POST',redirect:'manual',signal:AbortSignal.timeout(10000),
                  headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
                  body:JSON.stringify({query})});
                return {http_status:r.status,body:r.ok?await r.json():null};
              };
              const scopes=await query('query{currentAppInstallation{accessScopes{handle}}}');
              const identity=await query('query{currentAppInstallation{app{apiKey handle}}}').catch(()=>null);
              const installedApp=identity?.body?.data?.currentAppInstallation?.app;
              const appHandle=installedApp?.apiKey===store.client_id&&/^[a-z0-9][a-z0-9-]*$/i.test(installedApp?.handle||'')?installedApp.handle:null;
              const handles=scopes.body?.data?.currentAppInstallation?.accessScopes;
              if(!Array.isArray(handles))themeCheck={status:'scope_check_unavailable',http_status:scopes.http_status};
              else if(!handles.some(x=>x.handle==='read_themes'||x.handle==='write_themes'))
                themeCheck={status:'permission_required',required_scope:'read_themes'};
              else{
                const result=await query('query{themes(first:2,roles:[MAIN]){nodes{id name role processing processingFailed updatedAt}}}');
                const nodes=result.body?.data?.themes?.nodes;
                themeCheck=Array.isArray(nodes)&&nodes.length===1&&nodes[0].role==='MAIN'&&!result.body?.errors?.length?
                  {status:'published_theme_verified',theme:{id:nodes[0].id,name:nodes[0].name,role:nodes[0].role,updated_at:nodes[0].updatedAt,processing:nodes[0].processing,processing_failed:nodes[0].processingFailed}}:
                  {status:'published_theme_unavailable',http_status:result.http_status};
                if(themeCheck.status==='published_theme_verified'){
                  // Authorized theme configuration read: report markers only, never raw file content.
                  try{
                    const gid=themeCheck.theme.id;
                    if(!/^gid:\/\/shopify\/OnlineStoreTheme\/\d+$/.test(gid))throw Error('invalid_theme_id');
                    const filenames=['config/settings_data.json','templates/product.json','templates/index.json','templates/collection.json','sections/header-group.json','sections/footer-group.json'];
                    const filesResult=await query('query{theme(id:'+JSON.stringify(gid)+'){id role files(first:6,filenames:'+JSON.stringify(filenames)+'){nodes{filename body{... on OnlineStoreThemeFileBodyText{content}}}}}}');
                    const theme=filesResult.body?.data?.theme;
                    const files=theme?.files?.nodes;
                    if(theme?.id!==gid||theme?.role!=='MAIN'||!Array.isArray(files)||filesResult.body?.errors?.length)throw Error('theme_files_unavailable');
                    const summaries=[];
                    for(const file of files){
                      if(!filenames.includes(file.filename))continue;
                      const body=file.body?.content;
                      if(typeof body!=='string'||body.length>1000000){summaries.push({filename:file.filename,parsed:false});continue;}
                      let parsed;
                      try{parsed=JSON.parse(body.replace(/^\s*\/\*[\s\S]*?\*\/\s*/,''));}catch{summaries.push({filename:file.filename,parsed:false});continue;}
                      const embeds=[],features=[];
                      if(file.filename==='config/settings_data.json'&&parsed.current&&typeof parsed.current==='object'){
                        const blocks=Object.values(parsed.current.blocks||{});
                        // Only identify the app by an explicitly configured extension URI, never by a generic block handle.
                        const uri=store.storefront_manager_embed_type;
                        if(appHandle){
                          const prefix='shopify://apps/'+appHandle+'/blocks/app-embed/';
                          const matches=blocks.filter(b=>typeof b?.type==='string'&&b.type.startsWith(prefix)&&/^[a-f0-9-]{16,64}$/i.test(b.type.slice(prefix.length)));
                          if(matches.length===1)embedState=matches[0].disabled===true||matches[0].settings?.enabled===false?'pending':'pass';
                        }
                        if(typeof uri==='string'&&/^shopify:\/\/apps\/[^/]+\/blocks\/app-embed\/[a-f0-9-]+$/i.test(uri)){
                          const matched=blocks.filter(b=>b?.type===uri);
                          if(matched.length===1)embedState=matched[0].disabled===true||matched[0].settings?.enabled===false?'pending':matched[0].disabled===false?'pass':'unknown';
                          else if(matched.length===0)embedState='pending';
                        }
                      }
                      let visited=0;
                      function walk(value,depth=0){
                        if(!value||typeof value!=='object'||depth>24||++visited>20000)return;
                        if(typeof value.type==='string'&&/^shopify:\/\/apps\/[^/]+\/blocks\/(?:app-embed|theme-compatibility)\//.test(value.type)){
                          embeds.push({block:value.type.includes('/blocks/theme-compatibility/')?'theme-compatibility':'app-embed',disabled:value.disabled===true,identity_verified:false});
                        }
                        for(const [key,v] of Object.entries(value)){
                          if(typeof v==='boolean'&&/^(show_dynamic_checkout|show_dynamic_checkout_button|enable_dynamic_checkout|show_payment_button|enable_quick_view|enable_quick_add|quick_add|quick_view)$/.test(key))
                            features.push({setting:key,value:v});
                          else if(v&&typeof v==='object')walk(v,depth+1);
                        }
                      }
                      walk(file.filename==='config/settings_data.json'?parsed.current:parsed);
                      summaries.push({filename:file.filename,parsed:true,app_block_candidates:embeds.slice(0,30),known_boolean_settings:features.slice(0,80),scan_truncated:visited>20000||embeds.length>30||features.length>80});
                    }
                    themeCheck.configuration={status:summaries.some(x=>x.parsed)?'read_only_scan_completed':'no_parseable_files',files:summaries,coverage:'selected_json_files_known_markers_only',dynamic_behavior_verified:false};
                  }catch{themeCheck.configuration={status:'theme_files_unavailable'};}
                }

              }
            }
          }
        }catch{themeCheck={status:'admin_api_unavailable'};}
      }
      const marker=pages.some(p=>p.available===true&&p.app_embed_present===true);
      if(embedState==='unknown'&&marker)embedState='pass';
      const current=themeCheck.theme, saved=store.theme_confirmation;
      const same=!!current?.updated_at&&saved?.theme_id===current.id&&saved?.theme_updated_at===current.updated_at&&saved?.domain===store.domain&&saved?.client_id===store.client_id;
      if(confirming){
        if(embedState!=='unknown')return reply({error:'Automatic result available; manual confirmation not required',state:embedState},409);
        if(themeCheck.status!=='published_theme_verified'||!current?.updated_at)return reply({error:'Current published theme identity unavailable'},409);
        const result=await saveThemeConfirmation(env,storeId,current);
        return reply(result.result,result.status);
      }
      return reply({theme_embed_state:embedState,theme_manual_confirmed:embedState==='unknown'&&same,theme_confirmed_at:embedState==='unknown'&&same?saved.confirmed_at:null,
        ok:pages.some(p=>p.available)||themeCheck.status==='published_theme_verified',store_id:storeId,shop:store.domain,
        read_only:true,coverage:'server_rendered_html_markers_only',
        storefront_access_denied:pages.some(p=>p.http_status===403),admin_theme_check:themeCheck,
        dynamic_quick_view_verified:false,pages,theme_modified:false,payment_attempted:false});
    }
    // Read-only preflight for the currently linked account. Distinguish real API
    // access evidence from formal payment approval, which no GET can establish.
    if(u.pathname==='/admin/production-preflight'&&req.method==='GET'){
      const storeId=u.searchParams.get('id');
      const store=own(c.stores,storeId)?c.stores[storeId]:null;
      const profile=store&&c.whops[store.whop_profile];
      if(!store?.enabled||!profile?.enabled)return reply({error:'Store or account unavailable'},404);
      const environment=checkoutEnvironment(profile);
      const [shopify,whop]=await Promise.all([test('shopify',store),test('whop',profile)]);
      // Independently verify Payment API read permission using the current
      // server-side key. Discard payment contents and never attempt a charge.
      let paymentRead={status:'not_checked',http_status:null,verified:false,diagnostic:null,api_version:'2026-11-25'};
      let paymentDetail={status:'not_checked',http_status:null,verified:false};
      if(environment==='production'&&whop.connected&&whop.account_ownership_verified){
        try{
          const url=whopApiBase(profile,'production')+'/payments?'+new URLSearchParams({account_id:profile.account_id,first:'1'});
          const r=await fetch(url,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(15000),headers:{
            Authorization:'Bearer '+profile.api_key,Accept:'application/json','Api-Version-Date':paymentRead.api_version}});
          paymentRead.http_status=r.status;
          if(r.ok){
            const data=await r.json();
            paymentRead.verified=Array.isArray(data?.data);
            paymentRead.status=paymentRead.verified?'verified':'unexpected_response';
            // Historical payments prove read access only, never a new checkout's payment.
            // Do not return any payment ID, buyer information or payment client secret.
            if(paymentRead.verified){
              const item=data.data.find(p=>p?.account_id===profile.account_id&&p?.product_id===profile.product_id&&/^pay_[A-Za-z0-9]{1,100}$/.test(String(p.id||'')));
              if(!item)paymentDetail.status='no_matching_payment_available';
              else{
                try{
                  const detail=await fetch(whopApiBase(profile,'production')+'/payments/'+encodeURIComponent(item.id),{
                    method:'GET',redirect:'manual',signal:AbortSignal.timeout(15000),headers:{
                    Authorization:'Bearer '+profile.api_key,Accept:'application/json','Api-Version-Date':paymentRead.api_version}});
                  paymentDetail.http_status=detail.status;
                  if(detail.ok){
                    const p=await detail.json();
                    paymentDetail.verified=p?.id===item.id&&p?.account_id===profile.account_id&&p?.product_id===profile.product_id&&
                      p?.sandbox!==true&&p?.test!==true&&p?.livemode!==false;
                    paymentDetail.status=paymentDetail.verified?'verified':'identity_mismatch';
                  }else paymentDetail.status='http_'+detail.status;
                }catch{paymentDetail.status='unavailable';}
              }
            }
          }else{
            paymentRead.status=r.status===401?'unauthorized':r.status===403?'permission_denied':'http_'+r.status;
            // Classify upstream errors without returning raw messages, credentials, or payment data.
            const data=await r.json().catch(()=>null);
            const error=data?.error;
            const hint=[error?.code,error?.type,error?.message,typeof error==='string'?error:''].filter(x=>typeof x==='string').join(' ').slice(0,2000);
            paymentRead.diagnostic=/scope|permission|not permitted|not allowed/i.test(hint)?'PROVIDER_PERMISSION_DENIED':
              /api.version|unsupported.version|invalid.version/i.test(hint)?'PROVIDER_API_VERSION_REJECTED':
              /invalid.api.key|invalid.token|expired.token|revoked|invalid.credential/i.test(hint)?'PROVIDER_CREDENTIAL_REJECTED':
              /account_id.*required|account.*not found|account.*mismatch/i.test(hint)?'PROVIDER_ACCOUNT_REJECTED':
              'PROVIDER_ERROR_UNCLASSIFIED';
          }
        }catch{paymentRead.status='unavailable';paymentRead.diagnostic='PROVIDER_READ_UNAVAILABLE';}
      }
      const required=['read_products','read_orders','write_orders','write_draft_orders'];
      const scopes=typeof shopify.scope==='string'?shopify.scope.split(',').map(x=>x.trim()):null;
      // Shopify write scopes include the corresponding read scope.
      const missing=scopes?required.filter(x=>!scopes.includes(x)&&!(x.startsWith('read_')&&scopes.includes('write_'+x.slice(5)))):null;
      const blockers=[];
      if(environment!=='production')blockers.push('EXPLICIT_PRODUCTION_PROFILE_REQUIRED');
      if(!shopify.connected)blockers.push('SHOPIFY_CONNECTION_UNVERIFIED');
      if(missing===null)blockers.push('SHOPIFY_SCOPE_EVIDENCE_UNAVAILABLE');
      else if(missing.length)blockers.push('SHOPIFY_SCOPES_MISSING');
      if(!whop.connected)blockers.push('WHOP_PRODUCT_ACCESS_UNVERIFIED');
      if(!whop.account_ownership_verified)blockers.push('WHOP_PRODUCT_OWNERSHIP_UNVERIFIED');
      return reply({store_id:storeId,whop_profile:store.whop_profile,environment,
        read_only:true,shopify_connected:shopify.connected,shopify_http_status:shopify.http_status??null,
        required_shopify_scopes:required,missing_shopify_scopes:missing,
        whop_product_access:whop.connected,whop_http_status:whop.http_status??null,
        whop_ownership_status:whop.ownership_status??'unknown',technical_preflight_passed:blockers.length===0,
        whop_payment_read_verified:paymentRead.verified,whop_payment_read_http_status:paymentRead.http_status,
        whop_payment_read_status:paymentRead.status,whop_payment_read_diagnostic:paymentRead.diagnostic,
        whop_payment_read_api_version:paymentRead.api_version,
        whop_payment_detail_read_verified:paymentDetail.verified,whop_payment_detail_read_http_status:paymentDetail.http_status,
        whop_payment_detail_read_status:paymentDetail.status,whop_payment_charge_verified:false,
        technical_blockers:blockers,formal_payment_authorization:'not_verified',
        production_release_configured:checkoutReleaseState(profile,store,env).production_release_configured===true,
          production_release_requested:checkoutReleaseState(profile,store,env).production_release_requested===true,
          production_release_blockers:checkoutReleaseState(profile,store,env).production_release_blockers,
        production_queue_configured:typeof env.WHOP_ORDER_QUEUE?.send==='function',
        production_checkout_enabled:productionPaymentReleaseReady(store,profile,env),payment_attempted:false,order_created:false});
    }
    // Merchant-facing order/payment integration status: no tokens returned.
    if (u.pathname === '/admin/payment-sync/status') {
      const armed=env.WHOP_AUTO_ORDER_SYNC_ENABLED==='true';
      const queue=typeof env.WHOP_ORDER_QUEUE?.send==='function';
      const storeRows=await Promise.all(Object.entries(c.stores).map(async ([id,s])=>{
        const account=c.whops[s.whop_profile];
        const peers=Object.values(c.stores).filter(x=>
          x?.enabled===true&&x.whop_profile===s.whop_profile).length;
        const storeEnabled=s.enabled===true&&account?.enabled===true;
        const environment=checkoutEnvironment(account);
        const plan=String(s.whop_embed_test_plan_id||account?.embed_test_plan_id||'');
        const planBound=/^plan_[A-Za-z0-9]+$/.test(plan);
        const syncChecks={
          store_and_account_enabled:storeEnabled,
          explicit_production_environment:environment==='production',
          global_auto_sync_enabled:armed,queue_configured:queue,
          unique_whop_mapping:peers===1,enable_order_import:s.enable_order_import===true,
          enable_webhook_order_sync:s.enable_webhook_order_sync===true,
          whop_embed_plan_bound:planBound
        };
        const syncBlockers=Object.keys(syncChecks).filter(key=>!syncChecks[key]);
        const ready=syncBlockers.length===0;
        return {id,shop:s.domain,whop_profile:s.whop_profile,
          account_connected_configured:storeEnabled,
          checkout_environment:checkoutEnvironment(account),
          sandbox_payment_configured:storeEnabled&&account?.sandbox===true&&s.whop_embed_test_enabled===true&&
            env.WHOP_SANDBOX_TOKEN_PAYMENTS_ENABLED==='true'&&s.whop_token_payment_enabled===true,
          sandbox_order_configured:storeEnabled&&account?.sandbox===true&&s.whop_embed_test_enabled===true&&queue&&
            env.WHOP_SANDBOX_ORDER_WRITE_ENABLED==='true'&&s.whop_sandbox_order_write_enabled===true,
          production_checkout_enabled:productionPaymentReleaseReady(s,account,env),
          production_release_configured:checkoutReleaseState(account,s,env).production_release_configured===true,
          production_release_requested:checkoutReleaseState(account,s,env).production_release_requested===true,
          production_release_blockers:checkoutReleaseState(account,s,env).production_release_blockers,
          production_release_editable:credentialWriteReady(env),
          production_express_enabled:s.production_express_enabled!==false,
          production_express_global_enabled:env.WHOP_PRODUCTION_EXPRESS_ENABLED==='true',
          production_express_editable:env.MANAGER_STORAGE_MODE==='d1'&&credentialWriteReady(env),
          production_express_revision:await credentialRecordRevision(env,'shopify',id,s),
          production_checkout_blockers:[
            ...(account?.sandbox!==false?['PRODUCTION_PROFILE_REQUIRED']:[]),
            ...(!productionPaymentReleaseReady(s,account,env)?['PRODUCTION_PAYMENT_PATH_NOT_RELEASED']:[]),
            'PRODUCTION_PAYMENT_PERMISSION_NOT_VERIFIED',
            'PRODUCTION_ORDER_READBACK_NOT_VERIFIED',
            'MERCHANT_LIVE_ACCEPTANCE_REQUIRED'
          ],
          whop_embed_plan_bound:planBound,
          whop_embed_plan_id:planBound?plan:null,
          whop_embed_plan_source:planBound?(s.whop_embed_test_plan_id?'store':'account_default'):null,
          whop_embed_plan_ownership_verified:false,
          webhook_order_sync_checks:syncChecks,
          webhook_order_sync_blockers:syncBlockers,
          actual_order_sync_verified:false,
          whop_embed_test_enabled:s.whop_embed_test_enabled===true,
          webhook_order_sync_armed:ready,
          unique_whop_mapping:peers===1,
          manual_payment_test_required:true,
          full_checkout_verified:false,
          paid_order_write_test_verified:false};
      }));
      return reply({version:VERSION,read_only:true,
        checkout_entry:'shopify_theme_cart_app_proxy',
        webhook_mode:'signed_whop_payment_succeeded',
        queue_configured:queue,global_auto_sync_enabled:armed,
        global_auto_sync_variable:'WHOP_AUTO_ORDER_SYNC_ENABLED',
        stores:storeRows,credentials_exposed:false});
    }
    // Authorized safe inventory: never return plaintext credentials or
    // original value suffixes. HMAC fingerprint lets merchants distinguish
    // which credential changed without disclosing its value.
    if (u.pathname === '/admin/credentials/inventory') {
      const sensitive=new Set([
        'client_id','client_secret','storefront_access_token',
        'api_key','webhook_secret'
      ]);
      const fields={
        shopify:['name','note','domain','client_id','client_secret',
          'storefront_access_token','whop_profile','enabled',
          'whop_embed_test_enabled','whop_embed_test_plan_id',
          'enable_order_import','enable_webhook_order_sync','variant_mapping','checkout_logo','production_express_enabled'],
        whop:['name','note','account_id','product_id','api_key',
          'webhook_secret','embed_test_plan_id','enabled','sandbox','template_product_id','template_plan_id','official_payment_element']
      };
      const key=await crypto.subtle.importKey('raw',
        new TextEncoder().encode(env.ADMIN_TOKEN),
        {name:'HMAC',hash:'SHA-256'},false,['sign']);
      async function snapshot(kind,recordId,data) {
        const values={};
        for(const field of fields[kind]){
          const value=field==='official_payment_element'?data[field]!==false:data[field];
          const set=value!==undefined&&value!==null&&value!=='';
          if(sensitive.has(field)){
            if(!set){values[field]={configured:false};continue;}
            const msg=kind+':'+recordId+':'+field+':'+String(value);
            const bytes=new Uint8Array(await crypto.subtle.sign('HMAC',key,
              new TextEncoder().encode(msg)));
            values[field]={configured:true,
              fingerprint:Array.from(bytes.slice(0,5),x=>
                x.toString(16).padStart(2,'0')).join('')};
          }else if(field==='variant_mapping'){
            values[field]={configured:!!value&&Object.keys(value).length>0,
              count:value&&typeof value==='object'&&!Array.isArray(value)?
                Object.keys(value).length:0};
          }else{
            values[field]={configured:set,value:
              typeof value==='string'||typeof value==='boolean'?value:null};
          }
        }
        return {id:recordId,name:data.name||recordId,fields:values,revision:await credentialRecordRevision(env,kind,recordId,data)};
      }
      const stores=await Promise.all(Object.entries(c.stores).map(
        ([id,data])=>snapshot('shopify',id,data)));
      const whops=await Promise.all(Object.entries(c.whops).map(
        ([id,data])=>snapshot('whop',id,data)));
      return reply({read_only:true,credential_values_exposed:false,
        fingerprint_type:'account_scoped_hmac_short',
        stores,whops});
    }
    // 管理账户配置
    if (u.pathname === '/admin/config') {
      return reply({
        version: VERSION,
        stores: Object.entries(c.stores)
          .map(([id,s]) => ({
            id,
            name:
              typeof s.name === 'string'
                ? s.name
                : id,
            domain: s.domain,
            note: typeof s.note==='string'?s.note:'',
            whop_profile: s.whop_profile,
            enabled: s.enabled
          })),
        whops: Object.entries(c.whops)
          .map(([id,w]) => ({
            id,
            name:
              typeof w.name === 'string'
                ? w.name
                : id,
            enabled: w.enabled,
            sandbox: w.sandbox===true,
            account_id: w.account_id,
            note: typeof w.note==='string'?w.note:''
          }))
      });
    }
    if(u.pathname === '/admin/whop-plan-check') {
      const id=u.searchParams.get('id');
      const store=c.stores[id];
      if(!store?.enabled)return reply({error:'Store not available'},404);
      const profile=c.whops[store.whop_profile];
      if(!profile?.enabled)return reply({error:'Whop account not enabled'},404);
      const plan=String(store.whop_embed_test_plan_id||profile.embed_test_plan_id||'');
      if(!/^plan_[A-Za-z0-9]+$/.test(plan)){
        const environment=checkoutEnvironment(profile);
        const result={configured:false,store:id,profile:store.whop_profile,environment,
          reason:'NO_WHOP_PLAN_CONFIGURED',candidate_plans:[],candidates_check:'not_checked'};
        if(environment==='unclassified')return reply(result);
        try{
          const url=whopApiBase(profile,environment)+'/variants?'+
            new URLSearchParams({account_id:profile.account_id,product_ids:profile.product_id});
          const response=await fetch(url,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(20000),
            headers:{Authorization:'Bearer '+profile.api_key,Accept:'application/json','Api-Version-Date':'2026-11-23-3'}});
          result.candidates_http_status=response.status;
          result.candidates_check=response.ok?'listed':response.status>=300&&response.status<400?'provider_redirect_blocked':'http_'+response.status;
          if(response.ok){
            let listing;
            try{listing=await response.json();}catch{result.candidates_check='invalid_json';return reply(result);}
            if(Array.isArray(listing?.data)){
              result.candidate_plans=listing.data.filter(v=>
                /^plan_[A-Za-z0-9]+$/.test(String(v?.id||''))&&
                v?.account?.id===profile.account_id&&v?.product?.id===profile.product_id
              ).slice(0,20).map(v=>({id:v.id,billing_type:v.billing_type||null,currency:v.currency||null,
                initial_price:Number.isFinite(Number(v.initial_price))?Number(v.initial_price):null}));
            }else result.candidates_check='unexpected_response';
          }
        }catch(error){result.candidates_check=['TimeoutError','AbortError'].includes(error?.name)?'provider_timeout':'network_error';}
        return reply(result);
      }
      try {
        const resp=await fetch((profile.sandbox===true?'https://sandbox-api.whop.com/api/v1/variants/':'https://api.whop.com/api/v1/variants/')+encodeURIComponent(plan),{
          method:'GET',redirect:'manual',signal:AbortSignal.timeout(12000),
          headers:{Authorization:'Bearer '+profile.api_key,Accept:'application/json','Api-Version-Date':'2026-11-23-3'}
        });
        // On 404, compare against the provider's actual Sandbox variants.
        // Read-only; only report IDs and safe metadata for the configured
        // merchant + product, never return API credentials or raw provider data.
        let candidatePlans=[];
        let candidatesCheck='not_checked';
        if(resp.status===404 && profile.sandbox===true){
          try{
            const url='https://sandbox-api.whop.com/api/v1/variants?'+
              new URLSearchParams({account_id:profile.account_id,product_ids:profile.product_id});
            const listResp=await fetch(url,{
              method:'GET',redirect:'manual',signal:AbortSignal.timeout(12000),
              headers:{Authorization:'Bearer '+profile.api_key,Accept:'application/json','Api-Version-Date':'2026-11-23-3'}
            });
            candidatesCheck=listResp.ok?'listed':'http_'+listResp.status;
            if(listResp.ok){
              const listing=await listResp.json();
              if(Array.isArray(listing?.data)){
                candidatePlans=listing.data.filter(v=>
                  /^plan_[A-Za-z0-9]+$/.test(String(v?.id||'')) &&
                  v?.account?.id===profile.account_id &&
                  v?.product?.id===profile.product_id
                ).slice(0,20).map(v=>({
                  id:v.id,billing_type:v.billing_type||null,
                  currency:v.currency||null,
                  initial_price:Number.isFinite(Number(v.initial_price))?Number(v.initial_price):null,
                  matches_saved_plan:v.id===plan
                }));
              }else candidatesCheck='unexpected_response';
            }
          }catch{candidatesCheck='network_error';}
        }
        if(!resp.ok)return reply({
          configured:true,connected:false,http_status:resp.status,
          error:'Whop variant unavailable',
          saved_plan_id:plan,candidate_plans:candidatePlans,candidates_check:candidatesCheck,
          reason:resp.status===401?'SANDBOX_KEY_UNAUTHORIZED':
            resp.status===403?'PLAN_READ_PERMISSION_DENIED':
            resp.status===404?'PLAN_NOT_FOUND_OR_INACCESSIBLE':
            resp.status===429?'API_RATE_LIMITED':'PLAN_API_REJECTED',
          recommended_action:resp.status===401?'Verify the Sandbox API key, not the production key':
            resp.status===403?'Grant plan:basic:read to the Sandbox API key':
            resp.status===404?'Verify the plan belongs to this Sandbox account and product':
            'Review the returned HTTP status'
        });
        const p=await resp.json();
        const account_match=p.account?.id===profile.account_id;
        const product_match=p.product?.id===profile.product_id;
        // The provider's own hosted purchase page is distinct from a Shopify
        // cart checkout. Only expose a verified live plan URL to administrators.
        let productionPurchaseUrl=null;
        if(checkoutEnvironment(profile)==='production'&&p.id===plan&&account_match&&product_match&&
          p.billing_type==='one_time'&&p.release_method==='buy_now'&&
          p.visibility!=='archived'&&p.active!==false&&p.available!==false&&
          (p.unlimited_stock===true||(typeof p.stock==='number'&&p.stock>0))){
          try{
            const url=new URL(p.purchase_url);
            if(url.protocol==='https:'&&url.hostname==='whop.com'&&!url.username&&!url.password&&!url.port&&
              !url.search&&!url.hash&&url.pathname.split('/').filter(Boolean).slice(-2).join('/')==='checkout/'+plan)
              productionPurchaseUrl=url.href;
          }catch{}
        }
        return reply({
          configured:true,connected:true,plan_id:plan,store:id,profile:store.whop_profile,
          account_match,product_match,one_time:p.billing_type==='one_time',
          production_hosted_purchase_url:productionPurchaseUrl,
          production_hosted_purchase_url_verified:productionPurchaseUrl!==null,
          shopify_cart_checkout_bound:false,
          currency:p.currency||null,base_price:p.initial_price??null,
          provider_variant_status:typeof p.status==='string'?p.status:null,
          provider_variant_visibility:typeof p.visibility==='string'?p.visibility:null,
          provider_release_method:typeof p.release_method==='string'?p.release_method:null,
          provider_purchase_url_available:typeof p.purchase_url==='string' && /^https:\/\//.test(p.purchase_url),
          provider_stock_available:p.unlimited_stock===true?true:(typeof p.stock==='number'?p.stock>0:null),
          provider_variant_active:typeof p.active==='boolean'?p.active:null,
          provider_variant_available:typeof p.available==='boolean'?p.available:null,
          provider_variant_metadata_present:{
            status:Object.hasOwn(p,'status'),visibility:Object.hasOwn(p,'visibility'),
            active:Object.hasOwn(p,'active'),available:Object.hasOwn(p,'available')
          },
          test_enabled:store.whop_embed_test_enabled===true,
          can_quote_payment:account_match&&product_match&&p.billing_type==='one_time'&&p.currency==='usd',
          provider_checkout_preconditions:{
            visibility:typeof p.visibility==='string'?p.visibility:'not_returned',
            release_method:typeof p.release_method==='string'?p.release_method:'not_returned',
            plan_type:typeof p.plan_type==='string'?p.plan_type:'not_returned',
            unlimited_stock:p.unlimited_stock===true,
            stock:typeof p.stock==='number'?p.stock:null
          },
          note:'Informational only. Final Shopify shipping/tax/discount and Whop tax must still match. No order will be created.'
        });
      }catch{return reply({configured:true,connected:false,error:'Whop variant API could not be reached'},502);}
    }
    if (u.pathname === '/admin/simulation') {
      const id = u.searchParams.get('id');
      if (!own(c.stores,id) || !c.stores[id].enabled) return reply({error:'Unknown or disabled store'},404);
      if (!c.whops[c.stores[id].whop_profile].enabled) return reply({error:'Whop profile disabled'},404);
      return reply({version:VERSION,store:id,...runSimulation()});
    }
    if (u.pathname === '/admin/payment-diagnostic') {
      const id = u.searchParams.get('id');
      const payment = u.searchParams.get('payment_id') || '';
      if (!own(c.stores,id) || !c.stores[id].enabled) return reply({error:'Unknown or disabled store'},404);
      const store = c.stores[id], w = c.whops[store.whop_profile];
      if (!w.enabled) return reply({error:'Whop profile disabled'},404);
      if (!/^pay_[A-Za-z0-9]{1,100}$/.test(payment)) return reply({error:'Invalid payment ID'},400);
      try {
        const r = await fetch((w.sandbox===true?'https://sandbox-api.whop.com/api/v1/payments/':'https://api.whop.com/api/v1/payments/')+encodeURIComponent(payment),{
          redirect:'manual',signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+w.api_key,Accept:'application/json','Api-Version-Date':'2026-11-23-3'}
        });
        if (!r.ok) return reply({error:'Whop payment lookup failed',http_status:r.status},502);
        const d = await r.json();
        if (d.id !== payment) return reply({error:'Unexpected payment response'},502);
        const owner = d.company?.id ?? d.company_id ?? d.account_id ?? null;
        if (owner !== w.account_id) return reply({version:VERSION,read_only:true,account_ownership_verified:false,ownership_status:owner?'mismatch':'not_returned',payment_enabled:false,automatic_order_sync:false});
        const audit = await orderRead(store,true,payment);
        const scalar = v => typeof v === 'string' || typeof v === 'number' ? v : null;
        const money = v => {
          if (!v || typeof v !== 'object' || typeof v.amount !== 'string' || !/^-?\d+(?:\.\d+)?$/.test(v.amount)) return null;
          return {amount:v.amount,currency:scalar(v.currency),decimals:scalar(v.decimals)};
        };
        const total = money(d.total), charged = money(d.amount_charged), refunded = money(d.refunded_amount);
        const lines = Array.isArray(d.line_items) ? d.line_items.map(x=>({product_id:scalar(x.product_id),product_title:scalar(x.product_title),variant_id:scalar(x.variant_id),sku:scalar(x.sku),quantity:scalar(x.quantity),subtotal:money(x.subtotal),discount_amount:money(x.discount_amount)})) : null;
        const present = x => typeof x === 'string' && x.trim().length > 0;
        const addressPresent = x => !!(x && present(x.line1) && present(x.country) && present(x.city));
        const successful = d.status === 'paid' && d.substatus === 'succeeded';
        const unrefunded = refunded !== null && /^0+(?:\.0+)?$/.test(refunded.amount);
        const blockers = ['external_order_totals_unverified','persistent_deduplication_unavailable'];
        if (!successful) blockers.push('payment_not_successful');
        if (!unrefunded) blockers.push('refund_status_not_clear');
        const shippingPresent = addressPresent(d.shipping_address);
        const billingPresent = addressPresent(d.billing_address);
        const reuseEnabled = store.use_billing_as_shipping === true;
        const explicitShipping = d.shipping_address && typeof d.shipping_address === 'object' && Object.values(d.shipping_address).some(present);
        const useCandidate = !explicitShipping && reuseEnabled && billingPresent;
        const address = shippingPresent ? d.shipping_address : useCandidate ? d.billing_address : null;
        const addressSource = shippingPresent ? 'shipping_address' : useCandidate ? 'billing_address' : null;
        const fields = {name:address?.name || [address?.first_name,address?.last_name].filter(present).join(' '),line1:address?.line1,city:address?.city,state:address?.state || address?.province,postal_code:address?.postal_code || address?.zip,country:address?.country};
        const missingFields = Object.keys(fields).filter(k=>!present(fields[k]));
        const fulfillmentBlockers = [];
        if (!address) fulfillmentBlockers.push('shipping_address_unverified');
        if (address && missingFields.length) fulfillmentBlockers.push('shipping_address_fields_incomplete');
        if (useCandidate) fulfillmentBlockers.push('billing_as_shipping_confirmation_required');
        const addressDiagnostic = {billing_as_shipping_enabled:reuseEnabled,shipping_address_source:addressSource,shipping_address_confirmation_required:useCandidate,address_fields_present:Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,present(v)])),missing_fields:missingFields,field_check_scope:'conservative_presence_only',shipping_address_verified:false};
        const mapping = store.variant_mapping;
        const mapped = (lines || []).map(line => {
          const key = line.variant_id;
          const target = typeof key === 'string' && mapping && own(mapping,key) ? mapping[key] : null;
          return {...line,shopify_variant_id:typeof target === 'string' && /^\d{1,20}$/.test(target) ? target : null};
        });
        const mappingRequested = mapped.some(x=>x.shopify_variant_id !== null || (mapping && own(mapping,x.variant_id)));
        const mappingConfigured = mapped.length > 0 && mapped.every(x=>x.shopify_variant_id && Number.isSafeInteger(x.quantity) && x.quantity>0);
        let mappingVerified = false, mappingSnapshot = null;
        if (mappingRequested && !mappingConfigured) blockers.push('shopify_variant_mapping_missing');
        if (mappingConfigured) {
          const quantities = new Map();
          for (const line of mapped) {
            const gid = 'gid://shopify/ProductVariant/'+line.shopify_variant_id;
            quantities.set(gid,(quantities.get(gid)||0)+line.quantity);
          }
          if (quantities.size > 20 || [...quantities.values()].some(q=>!Number.isSafeInteger(q)||q>999)) {
            blockers.push('mapping_quantity_limit');
          } else try {
            mappingSnapshot = await mappedVariantSnapshot(store, quantities);
            mappingVerified = mappingSnapshot.rows.every(x=>x.found && x.product_status==='ACTIVE');
            if (mappingSnapshot.rows.some(x=>x.stock_status!=='aggregate_sufficient')) blockers.push('aggregate_stock_not_confirmed');
            if (mappingSnapshot.currency.toLowerCase() !== String(d.currency).toLowerCase()) blockers.push('shop_currency_mismatch');
          } catch { blockers.push('shopify_mapping_lookup_failed'); }
        }
        if (mappingRequested && !mappingVerified) blockers.push('shopify_variant_mapping_unverified');
        const itemsValid = mapped.length > 0 && mapped.every(x=>present(x.product_title) && Number.isSafeInteger(x.quantity) && x.quantity>0 && x.subtotal && x.discount_amount);
        if (!itemsValid) blockers.push('external_line_items_unverified');
        const currency = String(d.currency || '').toLowerCase();
        const minor = m => {
          if (!m || String(m.currency).toLowerCase()!==currency || m.decimals!==2 || !/^\d{1,15}(?:\.\d{1,2})?$/.test(m.amount)) return null;
          const [a,b=''] = m.amount.split('.'); return BigInt(a)*100n+BigInt(b.padEnd(2,'0'));
        };
        const t=minor(total), cAmount=minor(charged), sub=minor(money(d.subtotal)), tax=minor(money(d.tax_amount));
        const parts = mapped.map(x=>[minor(x.subtotal),minor(x.discount_amount)]);
        const zeroDiscount = parts.length>0 && parts.every(([a,b])=>a!==null && b===0n);
        const arithmeticMatch = successful && itemsValid && currency==='usd' && t!==null && t>0n && cAmount===t && sub!==null && tax!==null && zeroDiscount && parts.reduce((a,p)=>a+p[0],0n)===sub && sub+tax===t;
        const totalsDiagnostic = {arithmetic_match:arithmeticMatch,scope:'usd_zero_discount_subtotal_plus_tax',shipping_amount_verified:false,full_totals_verified:false};
        if (!audit.connected) blockers.push('order_audit_unavailable');
        if (audit.exact_payment_candidates?.length) blockers.push('existing_order_candidate');
        const emailPresent = [d.customer_email,d.customer?.email,d.user?.email].some(present);
        if (!emailPresent) blockers.push('customer_email_unverified');
        return reply({version:VERSION,store:id,whop_profile:store.whop_profile,read_only:true,preview_only:true,
          payment_id:payment,account_ownership_verified:true,status:scalar(d.status),substatus:scalar(d.substatus),
          total:total?.amount ?? scalar(d.total),currency:scalar(d.currency),refunded_amount:refunded?.amount ?? scalar(d.refunded_amount),
          amounts:{total,charged,refunded,presentment_total:money(d.presentment_total),presentment_refunded_amount:money(d.presentment_refunded_amount),subtotal:money(d.subtotal),tax:money(d.tax_amount),net:money(d.amount_after_fees)},
          product_id:scalar(d.product_id),variant_id:scalar(d.variant_id),line_items:lines,
          metadata_present:!!(d.metadata && typeof d.metadata==='object' && Object.keys(d.metadata).length),
          customer_email_present:emailPresent,billing_address_present:addressPresent(d.billing_address),shipping_address_present:addressPresent(d.shipping_address),
          order_preview:{source:'whop_payment_snapshot',order_mode:mappingRequested?'mapped':'custom_line_items',custom_line_items_preview:!mappingRequested && itemsValid ? mapped.map(x=>({title:x.product_title,quantity:x.quantity,subtotal:x.subtotal,discount_amount:x.discount_amount})) : null,totals_diagnostic:{...totalsDiagnostic,v25:{...v25Totals(d),rows:undefined}},address_diagnostic:addressDiagnostic,fulfillment_blockers:fulfillmentBlockers,fulfillment_ready:false,payment_success_verified:successful,refund_clear:unrefunded,shopify_variant_mapping_configured:mappingConfigured,shopify_variant_mapping_verified:mappingVerified,mapping_snapshot:mappingSnapshot,inventory_verified:false,mapped_items:mapped,order_import_ready:false,order_created:false,blockers},
          order_audit:audit,order_link_verified:false,amount_match_verified:false,deduplication:false,payment_enabled:false,automatic_order_sync:false});
      } catch { return reply({error:'Payment diagnostic failed'},502); }
    }
    if (u.pathname === '/admin/cart-diagnostic' || u.pathname === '/admin/order-preview') {
      const id = u.searchParams.get('id');
      if (!own(c.stores,id) || !c.stores[id].enabled) return reply({error:'Unknown or disabled store'},404);
      const raw = u.searchParams.get('items') || '';
      if (raw.length > 600) return reply({error:'Input too long'},400);
      const lines = raw.split(';');
      if (lines.length > 20 || lines.some(x=>!/^\d{1,20},[1-9]\d{0,2}$/.test(x))) return reply({error:'Invalid items'},400);
      const items = new Map();
      for (const line of lines) {
        const [variant,q] = line.split(',');
        const gid = 'gid://shopify/ProductVariant/'+variant;
        const n = (items.get(gid)||0)+Number(q);
        if (n>999) return reply({error:'Quantity exceeds limit'},400);
        items.set(gid,n);
      }
      const p = c.stores[id];
      try {
        const r = await fetch('https://'+p.domain+'/admin/oauth/access_token',{
          method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'Content-Type':'application/json'},
          body:JSON.stringify({grant_type:'client_credentials',client_id:p.client_id,client_secret:p.client_secret})
        });
        if (!r.ok) return reply({error:'Shopify token request failed',http_status:r.status},502);
        const t = await r.json();
        if (typeof t.access_token !== 'string' || !t.access_token) return reply({error:'Missing token'},502);
        const g = await fetch('https://'+p.domain+'/admin/api/2026-10/graphql.json',{
          method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'Content-Type':'application/json','X-Shopify-Access-Token':t.access_token},
          body:JSON.stringify({query:'query($ids:[ID!]!){shop{currencyCode} nodes(ids:$ids){... on ProductVariant{id title price inventoryQuantity inventoryPolicy product{title status}}}}',variables:{ids:[...items.keys()]}})
        });
        if (!g.ok) return reply({error:'Shopify query failed',http_status:g.status},502);
        const j = await g.json();
        if (j.errors?.length || !Array.isArray(j.data?.nodes) || !j.data?.shop?.currencyCode) return reply({error:'Invalid Shopify query response'},502);
        const nodes = new Map(j.data.nodes.filter(n=>n?.id).map(n=>[n.id,n]));
        const rows = [...items].map(([gid,quantity])=>{
          const n = nodes.get(gid);
          const stock = Number.isSafeInteger(n?.inventoryQuantity) ? n.inventoryQuantity : null;
          const policy = n?.inventoryPolicy ?? null;
          const stock_status = !n ? 'not_found' : n.product?.status !== 'ACTIVE' ? 'inactive' : stock === null ? 'unknown' : stock >= quantity ? 'aggregate_sufficient' : policy === 'CONTINUE' ? 'oversell_policy' : 'aggregate_insufficient';
          return {variant_id:gid,quantity,found:!!n,product:n?.product?.title??null,variant:n?.title??null,product_status:n?.product?.status??null,base_unit_price:n?.price??null,inventory_quantity:stock,inventory_policy:policy,stock_status};
        });
        // Exact decimal arithmetic, independent of currency minor-unit conventions.
        let subtotal = null;
        if (rows.every(x => x.found && typeof x.base_unit_price === 'string' && /^[0-9]{1,18}(?:\.[0-9]{1,6})?$/.test(x.base_unit_price))) {
          const scale = Math.max(0,...rows.map(x => (x.base_unit_price.split('.')[1] || '').length));
          const factor = 10n ** BigInt(scale);
          const sum = rows.reduce((acc,x) => {
            const [whole,frac=''] = x.base_unit_price.split('.');
            return acc + (BigInt(whole)*factor + BigInt(frac.padEnd(scale,'0') || '0'))*BigInt(x.quantity);
          },0n);
          subtotal = String(sum/factor) + (scale ? '.' + String(sum%factor).padStart(scale,'0') : '');
        }
        if (u.pathname === '/admin/order-preview') {
          const blockers = ['final_checkout_amount_unverified','payment_authorization_unverified','persistent_deduplication_unavailable'];
          if (subtotal === null) blockers.push('invalid_or_missing_price');
          if (rows.some(x=>!x.found || x.product_status !== 'ACTIVE')) blockers.push('missing_or_inactive_variant');
          if (rows.some(x=>x.stock_status !== 'aggregate_sufficient')) blockers.push('aggregate_stock_not_confirmed');
          const profile = c.whops[p.whop_profile];
          if (!profile?.enabled) blockers.push('whop_profile_disabled');
          return reply({version:VERSION,store:id,read_only:true,preview_only:true,source:'shopify_admin_variant_snapshot',whop_profile:p.whop_profile,binding_enabled:profile?.enabled===true,account_ownership_verified:false,currency:j.data.shop.currencyCode,base_subtotal:subtotal,discount:null,shipping:null,tax:null,final_total:null,items:rows,blockers,inventory_verified:false,final_amount_verified:false,order_created:false,payment_enabled:false,automatic_order_sync:false,deduplication:false});
        }
        return reply({version:VERSION,store:id,read_only:true,base_subtotal:subtotal,inventory_snapshot_available:rows.every(x=>x.found && x.inventory_quantity!==null),inventory_scope:'aggregate_only_not_channel_availability',discount_verified:false,shipping_verified:false,tax_verified:false,all_variants_found:rows.every(x=>x.found),shop_currency:j.data.shop.currencyCode,items:rows,quantity_input_valid:true,inventory_verified:false,final_amount_verified:false,payment_enabled:false,automatic_order_sync:false});
      } catch { return reply({error:'Shopify diagnostic failed'},502); }
    }
    if (u.pathname === '/admin/health') {
      const id = u.searchParams.get('id');
      if (!own(c.stores,id) || !c.stores[id].enabled) {
        return reply({error:'Unknown or disabled store'},404);
      }
      const s = c.stores[id], w = c.whops[s.whop_profile];
      const started = Date.now();
      const proxyUrl = 'https://'+s.domain+'/a/checkouts/proxy/diagnostic';
      const proxyRead = async () => {
        try {
          const res = await fetch(proxyUrl,{method:'GET',redirect:'manual',
            signal:AbortSignal.timeout(10000),headers:{Accept:'application/json'}});
          if(!res.ok){
            let d=null;try{if(res.headers.get('content-type')?.includes('application/json'))d=await res.json();}catch{}
            const signedFailure=d?.diagnostic_source==='worker_proxy'&&['SIGNED_PARAMETERS_MISSING','SIGNATURE_FORMAT_OR_TIMESTAMP_INVALID','SHOP_NOT_CONFIGURED','SIGNATURE_MISMATCH'].includes(d.reason);
            const reason=signedFailure?d.reason:res.status===401?'UPSTREAM_AUTH_REQUIRED':res.status>=300&&res.status<400?'UPSTREAM_REDIRECT':res.status===404?'PROXY_PATH_NOT_FOUND':'PROXY_RESPONSE_UNVERIFIED';
            const evidence=await (await onboardingEvidence(env,id,s,'proxy'))?.read();
            return {status:'manual_verification_required',http_status:res.status,reason,proxy_verified:false,historical_browser_signature_verified:evidence?.verified===true,historical_browser_verified_at:evidence?.verified===true?evidence.at:null,test_url:proxyUrl};
          }
          if(!res.headers.get('content-type')?.includes('application/json'))
            return {status:'manual_verification_required',http_status:res.status,reason:'NOT_JSON',test_url:proxyUrl};
          const d=await res.json();
          const verified=d.proxy_verified===true&&d.store===id&&d.shop===s.domain&&d.version===VERSION;
          return {status:verified?'verified':'response_mismatch',http_status:res.status,
            proxy_verified:verified,reported_version:typeof d.version==='string'?d.version.slice(0,40):null,
            sandbox_checkout_ready:verified&&typeof d.sandbox_checkout_ready==='boolean'?d.sandbox_checkout_ready:null,
            test_url:proxyUrl};
        }catch{return {status:'manual_verification_required',reason:'PROXY_REQUEST_UNAVAILABLE',test_url:proxyUrl};}
      };
      const [shopify, whop, installation, app_proxy] = await Promise.all([
        test('shopify',s),
        w.enabled ? test('whop',w) : {connected:false,diagnostic:'PROFILE_DISABLED'},
        installationTest(s),proxyRead()
      ]);
      const routing=checkoutRouteReadiness(s,w,env);
      const checks=routing.checks,missing=routing.blockers;
      const scopes=Array.isArray(installation.scopes)?installation.scopes:[];
      const required=['read_products','write_orders','write_app_proxy'];
      const missingScopes=required.filter(x=>!scopes.includes(x));
      const plan=String(s.whop_embed_test_plan_id||w.embed_test_plan_id||'');
      const credentialPresence={shopify_client_id:valid(s.client_id),shopify_client_secret:valid(s.client_secret),
        whop_api_key:valid(w.api_key),whop_webhook_secret:valid(w.webhook_secret)};
      const peers=Object.values(c.stores).filter(x=>x.enabled===true&&x.whop_profile===s.whop_profile).length;
      return reply({version:VERSION,checked_at:new Date().toISOString(),duration_ms:Date.now()-started,
        read_only:true,credentials_exposed:false,payment_attempted:false,order_created:false,
        store:{id,domain:s.domain,whop_profile:s.whop_profile},
        shopify,whop,installation,
        binding:{configured:true,enabled:w.enabled,store_enabled:s.enabled,unique_enabled_mapping:peers===1},
        credentials_configured:credentialPresence,
        shopify_permissions:{evidence_available:installation.installation_verified===true,
          checked_scopes:required,missing_scopes:installation.installation_verified===true?missingScopes:null,
          installed_scopes:scopes},
        checkout_routing:{environment:routing.environment,entry:routing.entry,production_checkout_enabled:routing.productionCheckoutEnabled,production_reason:routing.productionReason},
        sandbox:{applicable:routing.environment==='sandbox',configuration_ready:routing.sandboxExecutionReady,sandbox_checkout_ready:routing.sandboxReady,
          checks,blockers:missing,plan_id_configured:/^plan_[A-Za-z0-9]+$/.test(plan),
          actual_payment_verified:false,actual_order_verified:false,
          proxy_configuration_consistent:app_proxy.proxy_verified===true&&typeof app_proxy.sandbox_checkout_ready==='boolean'?
            app_proxy.sandbox_checkout_ready===routing.sandboxReady:null},
        webhook:{secret_configured:credentialPresence.whop_webhook_secret,
          queue_binding_configured:typeof env.WHOP_ORDER_QUEUE?.send==='function',
          signature_delivery_status:'not_verified',queue_delivery_status:'not_verified'},
        app_proxy,
        storefront:{expected_version:'12.1.0',runtime_status:'not_verified'},
        production:{database_required:false,payment_enabled:routing.productionCheckoutEnabled,automatic_order_sync:null,payment_authorization_verified:false,deduplication:null,deduplication_verified:false,order_sync_config:{store_order_import:s.enable_order_import===true,store_webhook_sync:s.enable_webhook_order_sync===true,global_sync:env.WHOP_AUTO_ORDER_SYNC_ENABLED==='true'},dynamic_plan_per_checkout:routing.productionCheckoutEnabled,payment_attempted:false,order_created:false}
      });
    }
    const id = u.searchParams.get('id');
    // Shopify 订单只读接口
    if (
      u.pathname === '/admin/orders' ||
      u.pathname === '/admin/order-audit'
    ) {
      if (
        !own(c.stores,id) ||
        !c.stores[id].enabled
      ) {
        return reply({
          error: 'Unknown or disabled profile'
        },404);
      }
      return reply({
        version: VERSION,
        id,
        ...await orderRead(
          c.stores[id],
          u.pathname === '/admin/order-audit'
        )
      });
    }
    // Shopify 应用安装检测
    if (u.pathname === '/admin/installation') {
      if (
        !own(c.stores,id) ||
        !c.stores[id].enabled
      ) {
        return reply({
          error: 'Unknown or disabled profile'
        },404);
      }
      return reply({
        id,
        ...await installationTest(c.stores[id])
      });
    }
    // Shopify / Whop API 检测
    const kind =
      u.pathname === '/admin/test/shopify'
        ? 'shopify'
        : u.pathname === '/admin/test/whop'
          ? 'whop'
          : null;
    if (!kind) {
      return reply({
        error: 'Unknown route'
      },404);
    }
    const profiles = kind === 'shopify'
      ? c.stores
      : c.whops;
    if (
      !own(profiles,id) ||
      !profiles[id].enabled
    ) {
      return reply({
        error: 'Unknown or disabled profile'
      },404);
    }
    return reply({
      id,
      ...await test(kind,profiles[id])
    });
  }
};

// V26: isolated checkout layout preview, intentionally not a payment integration.
export function checkoutPreviewHtml() {
  return String.raw`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Checkout UI demonstration — no payments</title>
<style>
:root{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;color:#242424;font-size:14px}
*{box-sizing:border-box}
body{margin:0;background:#fff}
.top{height:78px;border-bottom:1px solid #e5e5e5;display:flex;justify-content:center;align-items:center}
.brand{font-weight:750;letter-spacing:.02em;font-size:30px}
[hidden]{display:none!important}
.preview{background:#fff5df;color:#705114;text-align:center;padding:11px 16px;font-size:12px;border-bottom:1px solid #f0dbad}
.shell{display:grid;grid-template-columns:minmax(0,576px) minmax(0,464px);justify-content:center;min-height:calc(100vh - 118px)}
.left{padding:28px 48px 46px 18px}
.right{background:#f6f6f6;border-left:1px solid #e4e4e4;padding:33px 16px 46px 40px}
h2{font-size:21px;font-weight:650;letter-spacing:-.025em;margin:28px 0 15px}
h2:first-child{margin-top:0}
p{margin:8px 0;line-height:1.5}
.express{margin-bottom:22px}
.express-label{text-align:center;color:#555;font-size:12px;margin-bottom:10px}
.wallet{width:100%;height:48px;border:0;border-radius:6px;background:#101010;color:#fff;font-size:18px;font-weight:650;cursor:not-allowed}
.wallet small{font-size:11px;font-weight:500}
.split{display:flex;align-items:center;gap:15px;color:#656565;font-size:12px;margin:22px 0}
.split:before,.split:after{content:"";height:1px;background:#dedede;flex:1}
.row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.row-three{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px}
.field{display:block;position:relative;margin:0 0 12px}
.field span{display:block;font-size:12px;color:#626262;margin-bottom:6px}
.field input,.field select{width:100%;height:51px;background:#fff;border:1px solid #b7b7b7;border-radius:5px;padding:11px 13px;font:inherit;color:#252525;outline-color:#1773b0}
.field input::placeholder{color:#777}
.check{display:flex;align-items:center;gap:9px;margin:9px 0;font-size:13px}
.check input{width:17px;height:17px;accent-color:#1773b0}
.between{display:flex;align-items:center;justify-content:space-between;gap:15px}
.between a{color:#1773b0;font-size:12px;text-decoration:none}
.ship{padding:17px 15px;border:1px solid #d5d5d5;background:#f8f8f8;color:#737373;border-radius:5px;font-size:13px}
.desc{color:#717171;font-size:13px;margin-top:-5px}
.payment-slot{border:1px solid #d3d3d3;border-radius:6px;overflow:hidden;margin-top:13px}
.payment-choice{background:#f1f6fa;padding:16px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #c9d9e4}
/* The static UI demo is not a credit-card processor. Render a Whop-only slot. */
.payment-choice,.secondary-choice,button.pay{display:none!important}
.payment-choice label{font-weight:550}
.payment-choice input{accent-color:#1773b0}
.brands{font-size:11px;color:#555}
.embed{height:184px;background:#fafafa;display:flex;align-items:center;justify-content:center;padding:20px;text-align:center;color:#666}
.embed strong{display:block;color:#333;font-size:15px;margin-bottom:8px}
.embed small{display:block;line-height:1.6}
.secondary-choice{padding:15px 16px;border-top:1px solid #dedede}
.secondary-choice label{display:flex;align-items:center;gap:9px}
.secondary-choice input{accent-color:#1773b0}
.pay{width:100%;height:56px;margin-top:18px;border:0;border-radius:6px;background:#1773b0;color:white;font-size:17px;font-weight:650;opacity:.55;cursor:not-allowed}
.terms{font-size:11px;text-align:center;color:#737373;margin:12px 0 0}
.footer{display:flex;flex-wrap:wrap;justify-content:space-between;gap:14px;font-size:12px;margin-top:26px}
.footer a{color:#1773b0}
.cartlink{display:inline-block;margin-top:20px;color:#1773b0;text-decoration:none;font-size:13px}
.items{display:flex;flex-direction:column;gap:19px;margin-bottom:26px}
.item{display:grid;grid-template-columns:64px 1fr auto;align-items:center;gap:13px}
.thumb{position:relative;width:64px;height:64px;background:#fff;border:1px solid #dedede;border-radius:7px;display:flex;align-items:center;justify-content:center;font-size:23px}
.qty{position:absolute;right:-9px;top:-10px;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;background:#777;color:white;font-size:11px}
.itemname{font-size:13px;font-weight:600}
.variant{color:#777;font-size:12px;margin-top:5px}
.price{white-space:nowrap;font-size:13px}
.discount{display:flex;gap:10px}
.discount input{height:49px;padding:10px;border:1px solid #b7b7b7;border-radius:5px;min-width:0;flex:1;font:inherit;background:white}
.discount button{border:1px solid #d8d8d8;background:#ededed;color:#8b8b8b;padding:0 18px;border-radius:5px;font-weight:600}
.totals{margin-top:24px;border-top:1px solid #dedede;padding-top:16px}
.totalrow{display:flex;justify-content:space-between;gap:10px;margin:14px 0}
.muted{color:#666}
.grand{font-size:21px;font-weight:700;border-top:1px solid #dedede;padding-top:20px;margin-top:18px}
.currency{font-size:12px;color:#777;font-weight:400;margin-right:9px}
@media(max-width:900px){.shell{grid-template-columns:minmax(0,1fr)}.top{height:68px}.left{padding:25px 20px 38px;max-width:640px;margin:auto;width:100%}.right{grid-row:1;border-left:0;border-bottom:1px solid #e1e1e1;padding:25px 20px}.right>*{max-width:640px;margin-left:auto;margin-right:auto}}
@media(max-width:440px){.brand{font-size:25px}.row-three{grid-template-columns:1fr 1fr}.item{grid-template-columns:58px 1fr auto}.thumb{width:58px;height:58px}.itemname{font-size:12px}}
</style>
</head>
<body>
<header class="top"><div class="brand">Your store</div></header>
<div class="preview"><strong>V26 layout preview only.</strong> Customer fields can be edited for visual testing; data is not submitted or saved. Payments and orders remain disabled.</div>
<div class="shell">
<main class="left">
<section class="express">
<div class="express-label">Express checkout</div>
<button class="wallet" type="button" disabled>G <small>Pay</small></button>
<div class="split">Or continue below</div>
</section>
<section>
<div class="between"><h2>Contact</h2><a href="#" onclick="return false">Log in</a></div>
<label class="field"><span>Email</span><input type="email" autocomplete="email" placeholder="Email"></label>
<label class="check"><input type="checkbox"> Email me with news and offers</label>
</section>
<section>
<h2>Delivery</h2>
<label class="field"><span>Country/Region</span><select><option>United States</option></select></label>
<div class="row">
<label class="field"><span>First name (optional)</span><input placeholder="First name"></label>
<label class="field"><span>Last name</span><input placeholder="Last name"></label>
</div>
<label class="field"><span>Address</span><input placeholder="Address"></label>
<label class="field"><span>Apartment, suite, etc. (optional)</span><input placeholder="Apartment, suite, etc."></label>
<div class="row-three">
<label class="field"><span>City</span><input placeholder="City"></label>
<label class="field"><span>State</span><select aria-label="State"><option value="">Select</option><option value="AL">AL</option><option value="AK">AK</option><option value="AZ">AZ</option><option value="AR">AR</option><option value="CA">CA</option><option value="CO">CO</option><option value="CT">CT</option><option value="DE">DE</option><option value="FL">FL</option><option value="GA">GA</option><option value="HI">HI</option><option value="IA">IA</option><option value="ID">ID</option><option value="IL">IL</option><option value="IN">IN</option><option value="KS">KS</option><option value="KY">KY</option><option value="LA">LA</option><option value="MA">MA</option><option value="MD">MD</option><option value="ME">ME</option><option value="MI">MI</option><option value="MN">MN</option><option value="MO">MO</option><option value="MS">MS</option><option value="MT">MT</option><option value="NC">NC</option><option value="ND">ND</option><option value="NE">NE</option><option value="NH">NH</option><option value="NJ">NJ</option><option value="NM">NM</option><option value="NV">NV</option><option value="NY">NY</option><option value="OH">OH</option><option value="OK">OK</option><option value="OR">OR</option><option value="PA">PA</option><option value="RI">RI</option><option value="SC">SC</option><option value="SD">SD</option><option value="TN">TN</option><option value="TX">TX</option><option value="UT">UT</option><option value="VA">VA</option><option value="VT">VT</option><option value="WA">WA</option><option value="WI">WI</option><option value="WV">WV</option><option value="WY">WY</option></select></label>
<label class="field"><span>ZIP code</span><input placeholder="ZIP code"></label>
</div>
<label class="field"><span>Phone</span><input placeholder="+1"></label>
</section>
<section><h2>Shipping method</h2><div class="ship">Shipping methods are not calculated in this preview.</div></section>
<section>
<h2>Payment</h2><p class="desc">All transactions are secure and encrypted.</p>
<div class="payment-slot">
<div class="payment-choice"><label><input type="radio" checked disabled> Credit card</label><div class="brands">VISA · Mastercard · AMEX</div></div>
<div class="embed"><div><strong>Whop official payment component</strong><small>Reserved embed region. No card information is collected on this preview.<br>Activation requires a valid Whop plan and verified order total.</small></div></div>
<div class="secondary-choice"><label><input type="radio" disabled> Google Pay</label></div>
</div>
<button type="button" class="pay" disabled>Pay now</button>
<p class="terms">Payment powered by Whop (integration pending verification)</p>
</section>
<div class="footer"><a href="/policies/refund-policy">Refund policy</a><a href="/policies/privacy-policy">Privacy policy</a><a href="/policies/terms-of-service">Terms of service</a></div>
<a class="cartlink" href="/cart">← Return to cart</a>
</main>
<aside class="right">
<div class="items">
<div class="item"><div class="thumb">▣<span class="qty">1</span></div><div><div class="itemname">Odorless Garlic Extract Capsules</div><div class="variant">Example item</div></div><div class="price">$29.99</div></div>
<div class="item"><div class="thumb">▣<span class="qty">1</span></div><div><div class="itemname">Amla Superfruit Capsules</div><div class="variant">Example item</div></div><div class="price">$29.99</div></div>
</div>
<div class="discount"><input aria-label="Discount code" placeholder="Discount code"><button disabled>Apply</button></div>
<div class="totals">
<div class="totalrow"><span>Subtotal · 2 items</span><span>$59.98</span></div>
<div class="totalrow"><span>Shipping</span><span class="muted">Enter shipping address</span></div>
<div class="totalrow"><span>Estimated taxes</span><span>$0.00</span></div>
<div class="totalrow grand"><span>Total</span><span><span class="currency">USD</span>$59.98</span></div>
</div>
</aside>
</div>
</body>
</html>`;
}


function v26Escape(v) {
  return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

async function v26VerifyWhopEmbedPlan(profile,totalCents,profileId,storePlan) {
  if (profile.sandbox!==true) throw Error('TEST_ONLY_REQUIRES_WHOP_SANDBOX_ACCOUNT');
  const plan=String(storePlan||profile.embed_test_plan_id||'');
  if(!/^plan_[A-Za-z0-9]+$/.test(plan)) throw Error('Bound Whop embed test plan missing');
  const response=await fetch('https://sandbox-api.whop.com/api/v1/variants/'+encodeURIComponent(plan),{
    method:'GET',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{
      'Authorization':'Bearer '+profile.api_key,
      'Api-Version-Date':'2026-11-23-3',
      'Accept':'application/json'
    }
  });
  if(!response.ok) {
    // Only expose HTTP status. Never reflect upstream bodies, auth headers or keys.
    const hint=response.status===401?'WHOP_SANDBOX_KEY_UNAUTHORIZED':
      response.status===403?'WHOP_SANDBOX_PLAN_READ_PERMISSION_DENIED':
      response.status===404?'WHOP_SANDBOX_PLAN_NOT_FOUND_OR_INACCESSIBLE':
      response.status===429?'WHOP_SANDBOX_API_RATE_LIMITED':
      'WHOP_SANDBOX_PLAN_HTTP_ERROR';
    throw Error(hint+'_HTTP_'+response.status);
  }
  const result=await response.json();
  const expectedPrice=totalCents===null?null:totalCents/100;
  if(result.id!==plan ||
     result.account?.id!==profile.account_id ||
     result.product?.id!==profile.product_id ||
     result.currency?.toLowerCase()!=='usd' ||
     result.billing_type!=='one_time' ||
     result.billing_period!=null ||
     !Number.isFinite(Number(result.initial_price)) ||
     Number(result.initial_price)<0 ||
     (expectedPrice!==null && Number(result.initial_price)!==expectedPrice) ||
     Number(result.renewal_price||0)!==0) {
    throw Error('Whop plan ownership, currency, billing or subtotal mismatch');
  }
  // A readable Plan is not necessarily a purchasable Checkout Plan.
  // A hidden link may still be directly purchasable, so don't reject visibility.
  if(result.release_method && result.release_method!=='buy_now')
    throw Error('WHOP_SANDBOX_PLAN_NOT_BUY_NOW');
  if(result.active===false || result.available===false ||
     (result.unlimited_stock===false && Number.isFinite(Number(result.stock)) &&
      Number(result.stock)<=0))
    throw Error('WHOP_SANDBOX_PLAN_UNAVAILABLE');
  return {plan,profile:profileId,price:Number(result.initial_price)};
}

// Isolate checkout CSS in a same-origin frame; the surrounding theme is rendered by Shopify.
function nativeCheckoutThemeFragment(src){
  return '<div id="native-shopify-checkout" style="width:100%;max-width:none;margin:0 auto">'+
    '<iframe id="native-shopify-checkout-frame" title="Secure checkout powered by Whop" src="'+v26Escape(src)+'" allow="payment *" referrerpolicy="no-referrer" style="display:block;width:100%;height:1250px;max-width:100%;border:0;background:white"></iframe></div>'+
    String.raw`<script>(()=>{const f=document.getElementById("native-shopify-checkout-frame");if(!f)return;const shopName=(document.querySelector('meta[property="og:site_name"]')?.content||document.querySelector('header img[class*="logo"]')?.alt||'').trim().slice(0,160);if(shopName)document.title='Checkout · '+shopName;
    const refreshNativeCart=async()=>{
      try{
        const target=document.getElementById('cart-icon-bubble');
        if(target){
          const r=await fetch('/?sections=cart-icon-bubble',{credentials:'same-origin',cache:'no-store'});
          if(r.ok){
            const sections=await r.json(),markup=sections['cart-icon-bubble'];
            if(typeof markup==='string'&&markup.length<100000){
              const t=document.createElement('template');t.innerHTML=markup;
              const source=t.content.querySelector('#cart-icon-bubble');
              const section=t.content.querySelector('#shopify-section-cart-icon-bubble');
              if(source||section)target.replaceChildren(...(source||section).childNodes);
            }
          }
        }
        document.dispatchEvent(new CustomEvent('cart:refresh',{bubbles:true}));
        document.dispatchEvent(new CustomEvent('cart:updated',{bubbles:true}));
      }catch{}
    };
    window.addEventListener("message",e=>{if(e.origin!==location.origin||e.source!==f.contentWindow)return;
      const d=e.data;if(d?.kind==="native-checkout-height-v1"&&Number.isFinite(d.height)&&d.height>=200&&d.height<=10000)f.style.height=Math.ceil(d.height)+"px";
      if(d?.kind==="native-checkout-cart-updated-v1")void refreshNativeCart();
      if(d?.kind==="native-checkout-shop-name-v1"&&typeof d.name==="string"&&d.name.trim().length>0&&d.name.length<=160)document.title="Checkout · "+d.name.trim();
    });})();</script>`;
}
function v26RenderCartPreview(cart, whop = null, whopStartStatus = null, storeBrand = null) {
  const money=c=>'$'+(c/100).toFixed(2);
  const items=cart.items.map(x=>{
    const img=typeof x.image==='string'&&/^https:\/\//.test(x.image)
      ?'<img alt="" src="'+v26Escape(x.image)+'" style="width:100%;height:100%;object-fit:cover;border-radius:6px">'
      :'▣';
    return '<div class="item" data-purchased-variant="'+v26Escape(x.variantId)+'" data-purchased-quantity="'+x.quantity+'"><div class="thumb">'+img+'<span class="qty">'+x.quantity+'</span></div>'+
      '<div><div class="itemname">'+v26Escape(x.title)+'</div><div class="variant">'+v26Escape(x.variant)+'</div></div>'+
      '<div class="price">'+money(x.cents*x.quantity)+'</div></div>';
  }).join('');
  const base=checkoutPreviewHtml();
  const start=base.indexOf('<div class="items">'),end=base.indexOf('<div class="discount">',start);
  if(start<0||end<0)throw Error('Preview layout unavailable');
  const html=base.slice(0,start)+'<div class="items">'+items+'</div>\n'+base.slice(end);
  let rendered=html
    // Download the official Whop SDK as soon as the signed checkout HTML loads.
    // Do not execute it or create a payable plan until the final amount is verified.
    .replace('</head>', '<link rel="preconnect" href="https://cdn.whop.com"><link rel="preload" as="script" href="https://cdn.whop.com/elements/amber/elements.js"><link rel="preload" as="script" href="https://js.whop.com/static/checkout/loader.js"></head>')
    .replace('<title>Checkout UI demonstration — no payments</title>',
      ()=>'<title>Checkout · '+v26Escape(storeBrand?.domain||'Store')+'</title>')
    .replace('<header class="top"><div class="brand">Your store</div></header>',
      storeBrand?.nativeBody?'':'<header class="top checkout-theme-pending" aria-hidden="true"'+(typeof storeBrand?.checkoutLogo==='string'&&(/^(?:data:image\/png;base64,[A-Za-z0-9+/]+={0,2}|https:\/\/[^\s<>"']+)$/.test(storeBrand.checkoutLogo))&&storeBrand.checkoutLogo.length<=100000?' data-checkout-logo="'+v26Escape(storeBrand.checkoutLogo)+'"':'')+'></header>')
    .replace('</style>',() => `
.v27-steps{display:flex;justify-content:center;gap:28px;padding:12px 16px;border-bottom:1px solid #e5ebf2;background:#fff;color:#536579;font-size:12px;font-weight:600}
.v27-steps span:first-child{color:#1476b8}
header.top.checkout-theme-pending{height:94px;min-height:94px;border:0;visibility:hidden}
@media(max-width:700px){header.top.checkout-theme-pending{height:90px;min-height:90px}}
.shell .payment-choice,.shell .secondary-choice,.shell button.pay,.shell .express{display:none!important}
.shell .field input:focus,.shell .field select:focus{box-shadow:0 0 0 3px #8ac6ec55;border-color:#1875b4}
.shell .left{padding-top:30px}
.shell .right{background:#f7f9fc}
.shell .discount input{border-radius:7px}
.shell #v27-calculate-shipping{width:100%}
.shell .cartlink{font-weight:600}


/* V102: Checkout visual hierarchy and responsive merchant layout. */
:root{--checkout-blue:#145e96;--checkout-ink:#1f2937;--checkout-border:#d9e2ea}
body{color:var(--checkout-ink)}
.top .brand{font-size:25px;letter-spacing:-.035em}
.v27-steps{max-width:1040px;margin:auto}
.live-status{margin:12px auto 0;max-width:990px;box-shadow:0 1px 4px rgba(12,35,60,.04)}
.shell{grid-template-columns:minmax(0,570px) minmax(0,470px);min-height:calc(100vh - 150px)}
.shell .left{padding:18px 42px 54px 22px}
.shell .right{padding:28px 26px 54px 34px;border-color:#e1e7ed;background:#f8fafc}
.shell h2{font-size:19px;margin:25px 0 13px}
.shell .field{margin-bottom:13px}
.shell .field input,.shell .field select{height:49px;border-color:#c5cdd6}
.shell .field input:focus-visible,.shell .field select:focus-visible{outline:2px solid #206b9b;outline-offset:1px}
.shell .item{grid-template-columns:66px minmax(0,1fr) auto}
.shell .itemname{line-height:1.35}
.shell .price{font-variant-numeric:tabular-nums}
.shell .discount button{cursor:pointer;background:#f1f5f9;color:#244969}
.shell .discount button:disabled{cursor:not-allowed;color:#8b99a7}
.shell .ship{background:#fff;color:#42546a;border-color:var(--checkout-border)}
.shell .payment-slot{box-shadow:0 1px 4px rgba(15,23,42,.04);border-radius:10px}
.shell .embed{background:#f8fbff}
.shell #v27-calculate-shipping{border:0;min-height:48px}
.shell #v27-calculate-shipping:hover:not(:disabled){background:#0b4978!important}
.shell #v27-calculate-shipping:focus-visible{outline:3px solid #7fb9e5;outline-offset:2px}
.shell #v27-calculate-shipping:disabled{opacity:.65;cursor:progress}
.shell .terms{line-height:1.65;margin-top:15px}
.shell .footer{border-top:1px solid #e1e7ed;padding-top:18px}
.shell #v102-checkout-status{padding:10px 12px;border-radius:8px;background:#eff6ff;border:1px solid #d8e9fc;color:#31557c;line-height:1.55}
.shell #v102-checkout-status[data-state="error"]{background:#fff5f5;border-color:#f5d0d0;color:#9b3232}
.shell #v102-checkout-status[data-state="verified"]{background:#f0fdf4;border-color:#bbefcf;color:#216844}
.shell #v102-discount-status{font-size:12px;color:#42546a;min-height:17px}
.shell #v102-payment-hint{margin:10px 0;border-radius:7px;padding:9px 10px;font-size:12px;background:#eff6ff;color:#36516f}
.shell #v102-payment-hint[data-state="verified"]{background:#eefbf2;color:#266642}
@media(max-width:900px){
 .shell{grid-template-columns:minmax(0,1fr)}
 .shell .left{padding:20px 22px 44px;max-width:680px}
 .shell .right{padding:20px 22px 25px}
 .live-status{margin:10px 18px 0}
 .top .brand{font-size:23px}
}
@media(max-width:520px){
 .shell .left,.shell .right{padding-left:16px;padding-right:16px}
 .shell .row{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
 .shell .row-three{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
 .shell .row-three>.field:first-child{grid-column:1 / -1}
 .shell .item{grid-template-columns:54px minmax(0,1fr) auto;gap:10px}
 .shell .thumb{width:54px;height:54px}
 .shell .itemname,.shell .price{font-size:12px}
 .shell .grand{font-size:19px}
 .shell .discount input{width:100%}
 .top .brand{font-size:21px}
 .top .brand small{display:block;text-align:center;margin-top:3px}
 .live-status{padding:12px 14px}
}

/* V104: reference checkout proportions and genuine provider payment surface. */
.shell .left{padding-top:24px}
.shell h2{font-size:19px;font-weight:670;margin:25px 0 14px}
.shell .field input,.shell .field select{border-radius:11px;background:#fff;border:1px solid #d2d6dc;font-size:14px}
.shell .row,.shell .row-three{gap:12px}
.shell .phone-composite{display:flex;align-items:center;overflow:hidden;border:1px solid #d2d6dc;border-radius:11px;min-height:49px;background:#fff}
.shell .phone-composite:focus-within{outline:2px solid #206b9b;outline-offset:1px}
.shell .phone-prefix{display:inline-flex;align-items:center;white-space:nowrap;padding:0 12px;border-right:1px solid #e3e4e6;height:29px;font-size:13px;font-weight:600;color:#273242}
.shell .phone-composite input{border:0!important;box-shadow:none!important;outline:0!important;min-width:0;flex:1;width:100%;border-radius:0}
.shell .phone-composite input:focus,.shell .phone-composite input:focus-visible{outline:0!important;box-shadow:none!important}
.shell .ship{border:0;border-radius:11px;background:#f4f4f5;padding:15px;color:#454b53}
.shell .ship label{font-size:13px}
.shell .ship input[type="radio"]{accent-color:#0a62d8}
.shell .right{background:#f7f7f7}
.shell .totalrow{font-size:13px}
.shell .grand{font-size:21px}
.shell .payment-slot{border:0;border-radius:11px;background:#fff;box-shadow:none;overflow:visible;margin-top:12px}
.shell .embed{background:#f7f7f8;border:1px solid #e7e7e9;border-radius:11px;padding:22px;min-height:150px;height:auto}
.shell .embed[data-provider-mounted="true"]{background:#fff;border:0;padding:0;min-height:380px}
.shell .embed .whop-checkout-embed{min-height:380px;width:100%}
.shell #v102-payment-hint{background:#f6f7f8;color:#536170;padding:11px 12px;border-radius:9px}
.shell #v102-checkout-status{background:#f8f9fa;color:#526172;border-color:#e9edf1;padding:12px;border-radius:9px}
.shell #v27-calculate-shipping{border-radius:10px!important}
.shell .terms{font-size:11px;color:#767a80}
@media(max-width:520px){.shell .phone-prefix{padding:0 9px}}



/* Reference checkout: visual-only changes, no provider or quote logic. */
.shell .left{padding-top:26px;color:#151515}
.shell h2{font-size:20px;font-weight:650;letter-spacing:-.02em}
.shell .field:not(:has(.phone-composite))>span{position:absolute;top:8px;left:12px;font-size:11px;line-height:14px;pointer-events:none;z-index:1;margin:0}
.shell .field:not(:has(.phone-composite))>input,.shell .field>select{height:50px;padding:22px 12px 7px;border:1px solid #d9d9d9;border-radius:12px}
.shell .field:not(:has(.phone-composite))>input::placeholder{color:transparent}
.shell .field:not(:has(.phone-composite))>input:placeholder-shown:focus::placeholder{color:#909090}
.shell .field input:focus,.shell .field select:focus{border-color:#005bd3;outline:0;box-shadow:0 0 0 1px #005bd3}
.shell .field:has(.phone-composite)>span{position:absolute;top:7px;left:75px;font-size:11px;line-height:14px;z-index:1;pointer-events:none}
.shell .phone-composite{border-color:#d9d9d9;min-height:50px;border-radius:12px}
.shell .phone-composite input{padding:19px 10px 5px;height:48px}
.shell .ship:has(.reference-shipping-option){padding:0;background:white;border-radius:12px}
.shell .reference-shipping-option{border:1px solid #d9d9df;background:#fff;border-radius:12px;margin:0 0 8px;color:#171717}
.shell .reference-shipping-option:has(input:checked){background:#f2f3fc;border-color:#005bd3}
.shell .reference-shipping-option input{width:18px;height:18px;margin:0;flex:none;accent-color:#005bd3}
.shell .reference-shipping-option span:last-child{font-weight:600;white-space:nowrap}
.shell #v27-zip-hint{margin:0 0 12px;line-height:1.4}
.shell #whop-card-brands.reference-card-heading{margin:12px 0 0!important;padding:12px 14px;border:1px solid #d9d9df;border-radius:12px 12px 0 0;background:#f2f3fc;min-height:50px}
.reference-card-heading>span:first-child{display:flex;align-items:center;gap:12px;font-weight:500!important}
.reference-selected-dot{display:inline-block;width:18px;height:18px;border-radius:50%;border:6px solid #005bd3;background:white;flex:none}
.official-network-strip{display:flex;align-items:center;justify-content:flex-end;gap:6px;min-width:0;flex-wrap:nowrap}
.official-network-icon{display:block;width:36px;height:24px;object-fit:contain;flex:none;border-radius:3px}
.official-network-more-wrap{position:relative;display:inline-flex;flex:none}
.official-network-more{display:grid;place-items:center;min-width:29px;height:24px;border:1px solid #c9c9ce;border-radius:4px;background:#fff;color:#4a4a4a;font:400 12px Arial,sans-serif;padding:0 5px;cursor:pointer}
.official-network-more:focus-visible{outline:2px solid #005bd3;outline-offset:2px}
.official-network-overflow{position:absolute;right:0;bottom:calc(100% + 8px);display:flex;align-items:center;justify-content:flex-end;gap:6px;padding:8px;background:#222;border-radius:9px;z-index:20;box-shadow:0 4px 15px #0003}
.official-network-overflow[hidden]{display:none!important}
.official-network-overflow:after{content:'';position:absolute;right:12px;top:100%;border:6px solid transparent;border-top-color:#222}
.official-network-overflow:before{content:'';position:absolute;top:100%;right:0;width:100%;height:9px}
@media(max-width:420px){.official-network-icon{width:30px;height:21px}.official-network-strip{gap:4px}.official-network-overflow{max-width:220px;flex-wrap:wrap}.official-network-more{height:22px}}

.shell #shopify-early-provider-card iframe{border-radius:0!important}
.shell .footer{justify-content:flex-start;gap:14px}
.shell .footer a{color:#005bd3}
@media(max-width:520px){.shell .row-three{grid-template-columns:repeat(3,minmax(0,1fr))}.shell .row-three>.field:first-child{grid-column:auto}.shell .reference-card-heading{gap:8px!important}}
@media(max-width:640px){.v27-steps{gap:12px;font-size:11px;justify-content:space-around}}
</style>`)

    .replace('Subtotal · 2 items','Subtotal · '+cart.items.reduce((n,x)=>n+x.quantity,0)+' items')
    .replaceAll('$59.98',money(cart.total))
    .replace(/<div class="preview">[\s\S]*?<\/div>/,'')
    .replace('V26 layout preview only.','Secure Shopify cart · '+v26Escape(cart.store)+'.')
    .replace('Customer fields can be edited for visual testing; data is not submitted or saved. Payments and orders remain disabled.','Enter your address to calculate delivery and taxes. Whop checkout is available only when the verified final total matches the configured plan.')
    .replace('<div class="payment-choice"><label><input type="radio" checked disabled> Credit card</label><div class="brands">VISA · Mastercard · AMEX</div></div>','')
    .replace('<div class="secondary-choice"><label><input type="radio" disabled> Google Pay</label></div>','')
    .replace('<button type="button" class="pay" disabled>Pay now</button>','')
    .replace('<p class="terms">Payment powered by Whop (integration pending verification)</p>','<p class="terms">Payment is securely processed by Whop.</p>')
    .replace('Reserved embed region. No card information is collected on this preview.<br>Activation requires a valid Whop plan and verified order total.','Enter your delivery details and calculate shipping. The official Whop checkout will load here only after total and tax verification.')
    .replace('Estimated taxes</span><span>$0.00','Estimated taxes</span><span>Not calculated');
  // Immediate Sandbox preview is Whop-only. It can show real provider test
  // methods without customer address, but must never be represented as a paid
  // Shopify order or used with production Whop credentials.
  if(whop?.plan) {
    const mount='<div class="embed" data-provider-mounted="true" data-initial-sandbox-preview="true"'+
      ' style="display:block!important;width:100%!important;max-width:100%;min-width:0;'+
      'height:auto!important;overflow:visible;padding:0!important;text-align:left!important">'+
      '<div id="whop-sandbox-elements" data-plan="'+v26Escape(whop.plan)+'"'+
      ' style="display:block;width:100%;min-width:0;max-width:100%;min-height:440px"></div></div>'+
      '<p id="whop-sandbox-elements-status" role="status"'+
      ' style="display:block;clear:both;width:100%;font-size:12px;line-height:1.5;'+
      'padding:10px 12px;margin:12px 0;border-radius:8px;background:#eff6ff;text-align:left"></p>';
    rendered=rendered
      .replace(/<div class="embed"><div><strong>Whop official payment component<\/strong>[\s\S]*?<\/small><\/div><\/div>/,mount)
      .replace('<p class="desc">Secure checkout powered by Whop.</p>',
        '<p class="desc">Secure checkout powered by Whop.</p>'+
        '<p class="v106-sandbox-warning" role="status">WHOP SANDBOX TEST — '+ 
        'The payment methods below use a separate test Plan ('+
        'USD '+Number(whop.price).toFixed(2)+
        '). This is NOT payment for the Shopify cart. Completing a test will NOT create a Shopify order.</p>')
      .replace('</style>', `
.v106-sandbox-warning{padding:12px 14px;border-radius:9px;background:#fff6dd;color:#79531a;font-size:12px;line-height:1.6;margin:12px 0}
.shell .embed[data-initial-sandbox-preview="true"]{
  display:block!important;position:relative;align-items:initial!important;
  justify-content:initial!important;text-align:left!important;
  width:100%;min-width:0;max-width:100%;padding:0!important;
  background:#fff;border:0;overflow:visible;height:auto;
}
.shell #whop-sandbox-elements{
  display:block!important;width:100%!important;min-width:0;
  max-width:100%;min-height:440px;margin:0 auto;
}
.shell #whop-sandbox-elements>*{
  display:block;box-sizing:border-box;min-width:0!important;
  width:100%!important;max-width:100%!important;
}
.shell #whop-sandbox-elements iframe{width:100%;max-width:100%;border:0}
.shell #whop-sandbox-elements-status{clear:both!important}
.shell #whop-sandbox-elements-status{
  display:block;width:100%;max-width:100%;text-align:left;
  padding:10px 12px!important;margin:12px 0 0!important;
  border-radius:8px;background:#f1f6fb;line-height:1.5;overflow-wrap:anywhere;
}
@media(max-width:520px){
  .shell #whop-sandbox-elements{min-height:520px}
}
</style>`);
  }
  // Show a safe startup diagnostic rather than hiding every Whop integration
  // failure behind a generic placeholder. No credentials or customer data.
  if(!whop?.plan && whopStartStatus) {
    const messages={
      STORE_EMBED_TEST_DISABLED:'Sandbox checkout is disabled for this Shopify store. Enable Whop embed testing in /dashboard.',
      WHOP_ACCOUNT_DISABLED:'The linked Whop account is disabled. Check /dashboard.',
      WHOP_SANDBOX_NOT_CONFIGURED:'The linked Whop profile is not a verified Sandbox account. Configure a separate Sandbox Whop account in /dashboard.',
      WHOP_SANDBOX_PLAN_MISSING:'No valid Sandbox Plan ID (plan_...) is configured for this store.',
      WHOP_SANDBOX_PLAN_API_REJECTED:'Whop Sandbox rejected the configured Plan lookup. Check the Sandbox API key and Plan ID in /dashboard.',
      WHOP_SANDBOX_KEY_UNAUTHORIZED_HTTP_401:'Whop Sandbox authentication failed (HTTP 401). Check the Sandbox API key in /dashboard.',
      WHOP_SANDBOX_PLAN_READ_PERMISSION_DENIED_HTTP_403:'Whop Sandbox denied Plan read access (HTTP 403). Check API key permissions.',
      WHOP_SANDBOX_PLAN_NOT_FOUND_OR_INACCESSIBLE_HTTP_404:'Whop Sandbox Plan was not found or is not accessible (HTTP 404). Check the Plan ID and Sandbox account.',
      WHOP_SANDBOX_API_RATE_LIMITED_HTTP_429:'Whop Sandbox is rate limiting Plan lookups (HTTP 429). Retry after checking account limits.',
      WHOP_SANDBOX_PLAN_MISMATCH:'The Sandbox Plan does not match the linked Whop account, product, currency or one-time billing requirements.',
      WHOP_SANDBOX_PLAN_NOT_BUY_NOW:'Whop Plan is not configured for buy-now checkout. Use a purchasable one-time Sandbox Plan.',
      WHOP_SANDBOX_PLAN_UNAVAILABLE:'Whop Sandbox Plan is disabled, unavailable or out of stock. Check the Plan in Whop Sandbox.',
      WHOP_SANDBOX_PLAN_CHECK_FAILED:'Whop Sandbox Plan verification failed. Review the profile and retry.'
    };
    const label=messages[whopStartStatus]||'Whop checkout startup is unavailable.';
    rendered=rendered.replace(
      '<div class="payment-slot">',
      '<p class="v107-startup-error" role="alert" data-whop-start-status="'+
      v26Escape(whopStartStatus)+'">'+v26Escape(label)+'</p>'+
      '<div class="payment-slot">'
    ).replace('</style>',
      '.v107-startup-error{background:#fff4e7;border:1px solid #e8c9a3;color:#765022;'+
      'padding:12px 14px;border-radius:9px;font-size:12px;line-height:1.55;margin:12px 0}</style>');
  }
  // Real Whop-hosted Sandbox card fields are available on first paint.
  // They do not create a charge; this separate collection surface is replaced
  // only after the exact signed Shopify ci_ and payable plan are verified.
  if(/^biz_[A-Za-z0-9]+$/.test(String(storeBrand?.paymentPreviewAccount||''))){
    const subtotal=cart.items.reduce((sum,item)=>sum+item.cents*item.quantity,0);
    const amount=Number.isSafeInteger(subtotal)&&subtotal>=100?subtotal:100;
    const url=paymentComponentOrigin(storeBrand?.paymentComponentOrigin)+'/?embed=1'+(storeBrand?.productionLive?'&production_payment=1':'')+'&account='+
      encodeURIComponent(storeBrand.paymentPreviewAccount)+'&amount='+amount+'&card_layout=combined&official_methods='+(storeBrand?.officialPaymentElement===false?'0':'1')+'&parent_origin='+
      encodeURIComponent('https://'+storeBrand.domain);
    const primaryOrigin=storeBrand.primaryOrigin;
    const canonicalOrigin='https://'+storeBrand.domain;
    // Only the authenticated Shopify shop lookup can supply an alternate origin.
    const customOrigin=primaryOrigin&&primaryOrigin!==canonicalOrigin?primaryOrigin:null;
    const frame='<div id="shopify-early-provider-card" data-payment-component-origin="'+v26Escape(paymentComponentOrigin(storeBrand?.paymentComponentOrigin))+'"'+
      (storeBrand?.productionLive?' data-production-token-pay-enabled="true"':storeBrand?.tokenPayEnabled?' data-sandbox-token-pay-enabled="true"':'')+
      (storeBrand?.expressPilot?' data-express-pilot="true"':'')+
      (storeBrand?.productionLive?' data-template-policy-status="'+v26Escape(storeBrand.firstPaintPolicyStatus||'not_configured')+'"'+(storeBrand.firstPaintPolicyStatus==='verified'?' data-template-policy="'+v26Escape(JSON.stringify(storeBrand.firstPaintPolicy))+'"':''):'')+
      ' style="margin:0 0 16px">'+
      '<iframe title="Whop '+(storeBrand?.productionLive?'Production':'Sandbox')+' secure credit-card fields" loading="eager"'+
      ' referrerpolicy="no-referrer" allow="payment *"'+
      ' src="'+v26Escape(url)+'"'+(customOrigin?' data-verified-primary-origin="'+v26Escape(customOrigin)+'"':'')+' style="display:block;width:100%;height:420px;'+
      'border:0;overflow:auto;background:white;border-radius:8px"></iframe>'+
      '<p style="display:none">Whop-hosted Sandbox card fields. Payment is unavailable until the final Shopify total is verified.</p>'+
      '</div>'+(customOrigin?'<script>(()=>{const f=document.querySelector("#shopify-early-provider-card iframe");if(!f||location.origin!==f.dataset.verifiedPrimaryOrigin)return;const u=new URL(f.src);u.searchParams.set("parent_origin",location.origin);f.src=u.href;})();</script>':'');
    rendered=rendered.replace('<div class="payment-slot">',frame+'<div class="payment-slot">');
    // The official token card is already above this legacy placeholder.
    // Keep the DOM for old scripts, but never display a second checkout surface.
    if(storeBrand?.productionLive||storeBrand?.tokenPayEnabled)rendered=rendered.replace('</style>','.shell .payment-slot{display:none!important}</style>');
  }
  rendered=rendered
    .replace('<section class="express">','<section class="express" hidden>')
    .replace('placeholder="Email">','placeholder="Email" autocomplete="email" inputmode="email">')
    .replace('placeholder="First name">','placeholder="First name" autocomplete="given-name">')
    .replace('placeholder="Last name">','placeholder="Last name" autocomplete="family-name">')
    .replace('placeholder="Address">','placeholder="Address" autocomplete="address-line1">')
    .replace('placeholder="Apartment, suite, etc.">','placeholder="Apartment, suite, etc." autocomplete="address-line2">')
    .replace('placeholder="City">','placeholder="City" autocomplete="address-level2">')
    .replace('aria-label="State">','aria-label="State" autocomplete="address-level1">')
    .replace('placeholder="ZIP code">','placeholder="ZIP code" autocomplete="postal-code" inputmode="numeric" maxlength="10">')
    .replace('placeholder="+1">','placeholder="+1" autocomplete="tel">')
    .replace('<div class="discount"><input aria-label="Discount code" placeholder="Discount code"><button disabled>Apply</button></div>','')
    .replace('<div class="ship">Shipping methods are not calculated in this preview.</div>', '<div class="ship" id="v26-shipping">Enter your shipping address to calculate delivery options.</div>');
  if(/^[a-z0-9-]+\.myshopify\.com$/.test(storeBrand?.domain||'')){
    rendered=rendered.replace('<a href="#" onclick="return false">Log in</a>','<a href="https://'+v26Escape(storeBrand.domain)+'/account/login" target="_top">Log in</a>');
  }
  if(storeBrand?.productionLive&&storeBrand?.officialPaymentElement!==false)rendered=rendered.replace('<html lang="en"','<html data-official-payment-ui="true" lang="en"');
  if(storeBrand?.nativeBody){
    rendered=rendered.replace('</style>','.shell{min-height:0!important}html,body{min-height:0!important;height:auto!important}</style>');
  }
  // An old saved checkout URL must never look like a working payment form
  // when the merchant has rebound the shop to a non-sandbox account.
  if(storeBrand?.liveCheckoutUnavailable){
    rendered=rendered
      .replace('<div class="payment-slot">','<div role="alert" data-live-checkout-unavailable="true" style="padding:14px;border:1px solid #dce5ee;border-radius:9px;background:#f5f7fa;color:#334155;font-size:13px;line-height:1.6;margin:12px 0"><strong>Payment is currently unavailable on this page.</strong><p style="margin:8px 0">No payment has been taken. Please return to your cart or try again later.</p><a href="/cart" style="color:#005bd3">Return to cart</a></div><div class="payment-slot" hidden>')
      .replace('<p class="terms">Payment is securely processed by Whop.</p>','<p class="terms">No payment has been processed.</p>');
  }
  if(storeBrand?.productionQuoteOnly&&/^biz_[A-Za-z0-9]+$/.test(String(storeBrand.productionPreviewAccount||''))){
    const amount=cart.total;
    if(Number.isSafeInteger(amount)&&amount>=100&&amount<=10000000){
      const url=new URL(paymentComponentOrigin(storeBrand?.paymentComponentOrigin)+'/');
      url.searchParams.set('production_preview','1');
      url.searchParams.set('embed','1');
      url.searchParams.set('account',storeBrand.productionPreviewAccount);
      url.searchParams.set('amount',String(amount));
      url.searchParams.set('card_layout','combined');
      const frame='<div id="shopify-production-provider-card" style="margin:0 0 16px">'+
        '<iframe title="Whop Production secure card fields — preview only" loading="eager" inert tabindex="-1"'+
        ' referrerpolicy="no-referrer" src="'+v26Escape(url.href)+'" style="display:block;width:100%;height:300px;border:0;pointer-events:none"></iframe></div>';
      rendered=rendered.replace('<div role="alert" data-live-checkout-unavailable="true"',frame+'<div role="alert" data-live-checkout-unavailable="true"');
    }
  }
  if(storeBrand?.productionQuoteOnly)rendered=rendered.replace('<html lang="en"','<html data-checkout-mode="production-quote-only" lang="en"');
  if(storeBrand?.productionLive)rendered=rendered.replace('<html ','<html data-checkout-mode="production-payment" ');
  const nativeBridge=storeBrand?.nativeBody?'<script>(()=>{if(parent===window)return;const publish=()=>{const h=Math.ceil(document.body.getBoundingClientRect().height);if(h>=200&&h<=10000)parent.postMessage({kind:"native-checkout-height-v1",height:h},location.origin);};document.querySelectorAll("a[href^=\\\"/\\\"]").forEach(a=>a.target="_top");const observer=new ResizeObserver(publish);observer.observe(document.body);window.addEventListener("load",publish);publish();})();</script>':'';
  return rendered.replace('</body>', () => (storeBrand?.liveCheckoutUnavailable?(storeBrand?.productionQuoteOnly?V26_CLIENT_SCRIPT:''):V26_CLIENT_SCRIPT+(storeBrand?.productionLive?'':(whop?.plan?SANDBOX_ELEMENTS_CLIENT:'')+DYNAMIC_SANDBOX_ELEMENTS_CLIENT))+nativeBridge+'</body>');
}
