// Run before Cloudflare deployment (GitHub Actions Node.js 22).
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import {V26_CLIENT_SCRIPT} from '../v26-client.js';
const check=(file)=>{
 const src=readFileSync(file,'utf8');
 new Script(src.replace(/^import .*?;\s*$/gm,'').replace(/^export default/gm,'const OUTPUT =').replace(/^export /gm,''),{filename:file});
 console.log('PASS '+file);
 return src;
};
const worker=check('worker.js');
const admin=check('admin-v27.js');
check('whop-account-discovery.js');
await import('../tests/whop-account-discovery.mjs');
check('shopify-store-discovery.js');
await import('../tests/shopify-store-discovery.mjs');
await import('../tests/onboarding-selfcheck.mjs');
if(worker.indexOf("u.pathname==='/proxy/address-suggestions'")<0||
   worker.indexOf("u.pathname==='/proxy/address-suggestions'")>worker.indexOf("if (req.method !== 'GET')")||
   !worker.includes("https://photon.komoot.io/api/")||!worker.includes("ADDRESS_LOOKUP_LIMITER.limit"))
 throw Error('Free address route must be reachable and rate limited');
console.log('PASS signed free address suggestion route');

check('sandbox-checkout-create.js');
check('sandbox-dynamic-receipt.js');
check('sandbox-locked-reconcile.js');
check('sandbox-variant-preview.js');
check('sandbox-variant-create.js');
check('sandbox-variant-payment-readonly.js');
check('sandbox-variant-receipt-ledger.js');
check('sandbox-shopify-order-readiness.js');
check('sandbox-paid-order-evidence.js');
check('shopify-paid-order-builder.js');
check('sandbox-shopify-order-claim-plan.js');
check('shopify-line-price-snapshot.js');
check('sandbox-variant-buyer-ready.js');
check('sandbox-variant-buyer-create.js');
check('payment-element-confirmation-gate.js');
check('whop-billing-from-shopify.js');
check('sandbox-payment-element-charge.js');
if(!worker.includes("u.pathname==='/proxy/sandbox-payment-token'")||
   !worker.includes("WHOP_SANDBOX_TOKEN_PAYMENTS_ENABLED!=='true'")||
   !worker.includes("whop_token_payment_enabled!==true")||
   !worker.includes('createSandboxPaymentFromToken({'))
 throw Error('Explicit Sandbox token payment endpoint must be signed and gated by global and store opt-ins');
console.log('PASS signed Sandbox token route remains disabled without explicit opt-ins');



check('sandbox-buyer-quote-proof.js');
check('sandbox-variant-webhook-receipt.js');
check('whop-webhook-signature.js');
check('whop-order-webhook-gate.js');
const whop=check('whop-dynamic-checkout.js');
const client=check('v26-client.js');
check('checkout-intents.js');
check('checkout-customer.js');
const isolated=check('sandbox-elements-client.js');
const dynamic=check('sandbox-dynamic-elements-client.js');
const tokenIframe=readFileSync('payment-element-ui/main.jsx','utf8');
const tokenPilot=readFileSync('payment-element-ui/PaymentElementPilot.jsx','utf8');
if(!worker.includes('data-sandbox-token-pay-enabled="true"')||
   !dynamic.includes("shopify-whop-token-plan-ready")||
   !client.includes("shopify-whop-confirmation-token-v1")||
   !client.includes("shopify-whop-verified-amount-v1")||
   !client.includes('payment_locked:tokenAttempted')||
   !client.includes("tokenAttempted||tokenInFlight")||
   !tokenIframe.includes('shopify-whop-verified-amount-v1')||
   !tokenIframe.includes('shopify-whop-confirmation-token-v1')||
   !tokenIframe.includes('disabledByParent={tokenSubmitted}')||
   !tokenPilot.includes('!busy&&!disabledByParent'))
 throw Error('Origin-bound Whop token handoff, verified cart amount, and no-retry protection missing');
console.log('PASS staged token checkout maintains hosted card fields and one-time buyer action');
for(const [name,source,marker] of [
  ['manager browser script',admin,'const EXTRA_JS=String.raw'],
  ['checkout browser script',V26_CLIENT_SCRIPT,'<script>'],
  ['Whop Elements browser script',isolated,'export const SANDBOX_ELEMENTS_CLIENT = String.raw'],
  ['Shopify cart dynamic Whop browser script',dynamic,'export const DYNAMIC_SANDBOX_ELEMENTS_CLIENT = String.raw']
]){
 const start=source.indexOf(marker);
 if(start<0)throw Error(name+': missing script');
 const opening=source.indexOf('<script',start);
 const close=source.indexOf('</script>',opening);
 if(opening<0||close<0)throw Error(name+': missing script tags');
 const body=source.slice(source.indexOf('>',opening)+1,close);
 new Script(body,{filename:name});
 console.log('PASS '+name);
}
for(const endpoint of [
 '/admin/sandbox-dynamic-checkout-create',
 '/admin/sandbox-dynamic-receipt-verify',
 '/admin/dynamic-checkout-preflight',
 '/proxy/dynamic-sandbox-receipt',
 '/admin/sandbox-locked-checkout-inspect'
]){
 if(!worker.includes(endpoint)||worker.indexOf(endpoint)>worker.indexOf("if (req.method !== 'GET')"))
  throw Error('POST route unreachable: '+endpoint);
}
if(!admin.includes('body[data-v27-mode="simple"] #v100sandboxLab') ||
   !admin.includes('lab.hidden=!professional'))
 throw Error('Professional-only diagnostic UI guard missing');
if(!worker.includes('DYNAMIC_SANDBOX_ELEMENTS_CLIENT') ||
   !client.includes('shopify-dynamic-intent-ready') ||
   !dynamic.includes('shopify-dynamic-quote-invalidated'))
 throw Error('Sandbox Elements payment or quote invalidation wiring missing');
if(!admin.includes('v134inspectLocked'))throw Error('Locked-checkout read-only UI missing');
const intents=readFileSync('checkout-intents.js','utf8');
if(!intents.includes("variant_amount_cents:existing.state==='variant_created'")||
   !client.includes('variant_amount_cents:result.variant_amount_cents??null')||
   !dynamic.includes("d.state==='variant_created'")||
   !dynamic.includes('d.variant_amount_cents===d.amount_cents')||
   !dynamic.includes("result.plan_id!==d.sandbox_variant_id")||
   !dynamic.includes("result.amount_cents!==d.amount_cents")||
   !dynamic.includes("current={intent:result.intent_id,plan:result.plan_id"))
 throw Error('Safe plan-only buyer checkout status wiring missing');
if(!admin.includes('获得 plan_ 后返回 Shopify Checkout'))
 throw Error('Professional flow still refers to deprecated checkout configuration');
console.log('PASS plan-only checkout requires signed exact-intent Sandbox readiness before test payment');

const matches=(source,term)=>source.split(term).length-1;
if(matches(intents,"variant_amount_cents:existing.state==='variant_created'")!==1 ||
   matches(dynamic,"if(d.state==='variant_created')")!==1 ||
   matches(dynamic,"embed.style.display='none'")<2)
 throw Error('Plan-only status wiring duplicated or outdated');
if(!dynamic.includes("embed.replaceChildren();") ||
   !dynamic.includes("btn.style.display='none'") ||
   !dynamic.includes("d.variant_amount_cents===d.amount_cents"))
 throw Error('Plan-only state may display wrong payable checkout');
if(!client.includes("state:result.state||'quoted'")||
   !client.includes("sandbox_variant_id:result.sandbox_variant_id||null"))
 throw Error('Shopify intent result does not reach the payment placeholder');
console.log('PASS existing cart plan is recognized once and stale test checkout is hidden');

if(worker.includes('v26RenderCartPreview(verified,whopEmbed,whopStartStatus')||
   !worker.includes('v26RenderCartPreview(verified,null,null,')||
   !client.includes('Preparing its own matching Whop Sandbox Plan automatically')||
   !client.includes('const planReady=result.state===')||
   !client.includes('const originalEmbed=')||
   !dynamic.includes("d.variant_amount_cents===d.amount_cents"))
 throw Error('Buyer checkout must suppress standalone plan and bind only exact saved intent');
console.log('PASS no standalone $1 Checkout and exact ci_ plan status');
if(!worker.includes("whop_test_reason:'CHECKOUT_REQUIRES_EXACT_SAVED_INTENT'")||
   !worker.includes('whop_payment_ready:false,whop_live_test_only:true')||
   worker.includes('await v26VerifyWhopEmbedPlan(profile,result.total_cents')||
   !client.includes("data.whop_test_reason==='CHECKOUT_REQUIRES_EXACT_SAVED_INTENT'"))
 throw Error('Shopify quote still depends on independent fixed Sandbox Plan');
console.log('PASS no legacy Plan comparisons in Shopify quote');




if(!whop.includes("billing_type:'one_time'") || !whop.includes("currency:'usd'"))
 throw Error('Sandbox checkout billing contract changed');
console.log('PASS protected Sandbox checkout structure');

await import('../tests/sandbox-variant-preview.mjs');
await import('../tests/sandbox-variant-create.mjs');

await import('../tests/sandbox-variant-payment-readonly.mjs');

await import('../tests/whop-webhook-signature.mjs');

await import('../tests/whop-order-webhook-gate.mjs');

await import('../tests/sandbox-variant-receipt-ledger.mjs');

await import('../tests/sandbox-shopify-order-readiness.mjs');

await import('../tests/shopify-line-price-snapshot.mjs');

if(!worker.includes("u.pathname==='/proxy/sandbox-variant-ready'")||
   !worker.includes("u.pathname==='/proxy/sandbox-variant-receipt'")||
   !dynamic.includes("'/a/checkouts/proxy/sandbox-variant-ready'")||
   !dynamic.includes("'/a/checkouts/proxy/sandbox-variant-receipt'")||
   !client.includes('buyer:fieldData(),shippingHandles:[...shippingHandles]'))
 throw Error('Dynamic Sandbox Plan signed buyer/receipt flow is not connected');
console.log('PASS signed buyer Plan checkout and receipt routes are connected');

if(!dynamic.includes('const mountGeneration=readinessGeneration;')||
   !dynamic.includes('if(mountGeneration!==readinessGeneration||')||
   !dynamic.includes('current?.plan!==d.plan')||
   !dynamic.includes('current?.amount!==d.amount')||
   !dynamic.includes('Payment event belongs to an earlier checkout'))
 throw Error('Whop card payment can mount after Shopify checkout quote invalidation');
console.log('PASS stale async Whop Elements loads cannot mount after quote changes');

if(dynamic.includes("notice.textContent='The independent $1 Whop test")||
   !dynamic.includes("shell.style.display='none'")||
   !dynamic.includes("embed.style.display='none'")||
   !dynamic.includes("shell.style.display='block'")||
   !client.includes("target.replaceChildren();")||
   !client.includes("target.style.display = 'none'"))
 throw Error('Buyer payment must hide old test messaging and empty checkout placeholders');
console.log('PASS unverified checkout hides $1 text and empty card surface');

if(worker.includes('id="shopify-card-preview"')||
   worker.includes('class="card-preview-field"')||
   dynamic.includes('cardPreview')||
   !dynamic.includes('preloadWhopSdk();')||
   !dynamic.includes("result.plan_id!==d.sandbox_variant_id")||
   !dynamic.includes("checkout.create({")||
   !dynamic.includes("checkout.create('checkout').mount("))
 throw Error('Only genuine Whop payment fields may be mounted; fake card fields are forbidden');
console.log('PASS fake card fields removed, genuine Whop Elements mounted after exact plan validation');
if(!dynamic.includes("if(earlyProviderCard)earlyProviderCard.style.display='';") ||
   !dynamic.includes("window.addEventListener('shopify-dynamic-quote-invalidated',()=>{") ||
   !client.includes("window.dispatchEvent(new Event('shopify-dynamic-quote-invalidated'))") ||
   !client.includes("prepare.style.cssText='display:none!important'"))
 throw Error('Billing edits must invalidate stale payable plans, restore real first-paint hosted card inputs, and hide redundant manual submit');
console.log('PASS billing changes restore real hosted card inputs while new exact-intent payment is prepared');
if(!worker.includes("u.pathname==='/admin/payment-element-preview-link'")||
   !worker.includes('whop-payment-element-preview.n327915941.workers.dev')||
   !admin.includes('v141paymentElementPreview')||
   !admin.includes('已打开独立 Whop 官方安全字段测试页'))
 throw Error('Authenticated one-click genuine Sandbox card-field pilot link missing');
console.log('PASS Sandbox manager opens dedicated real Whop card field preview without charging');

if(!worker.includes('id="shopify-early-provider-card"')||
   !worker.includes("v26Escape(url)")||
   !worker.includes('paymentPreviewAccount:firstPaintAccount')||
   !dynamic.includes("earlyProviderCard.style.display='none'")||
   !dynamic.includes("earlyProviderCard.style.display=''")||
   !worker.includes('Whop-hosted Sandbox card fields. Payment is unavailable until the final Shopify total is verified.'))
 throw Error('Real first-paint Whop hosted collection surface not connected to Shopify preview');
console.log('PASS Shopify checkout serves genuine, input-only Whop Sandbox fields at first paint');


if(!client.includes('lastAutoPreparedQuoteKey')||
   !client.includes('lastAutoPreparedQuoteKey!==verifiedKey')||
   !client.includes('lastQuote===data && !prepare.disabled')||
   !client.includes('prepare.click();'))
 throw Error('Verified Shopify quotes must initialize genuine Whop checkout automatically without retry loops');
console.log('PASS real Whop checkout preparation is automatic after final Shopify quote, no fake card fields');


if(client.includes("paymentHint.textContent='Step 1:")||
   !client.includes("status.style.display='none';")||
   !client.includes("paymentHint.style.display='none';")||
   !client.includes("status.style.display=message?'block':'none'")||
   !client.includes("paymentHint.style.display=message?'block':'none'")||
   !client.includes("prepareInfo.style.cssText='display:none;"))
 throw Error('Empty shipping and payment status placeholders must be hidden initially');
console.log('PASS empty status and redundant payment guidance hidden until meaningful feedback');


if(!worker.includes('const order_claim_preview=planSandboxShopifyOrderClaim({')||
   !worker.includes('redacted_order_evidence,\n          order_claim_preview')||
   !worker.includes('orderEvidence:redacted_order_evidence,storeId'))
 throw Error('Shopify order claim diagnostic not wired into payment inspection');
console.log('PASS receipt inspection includes a read-only, fail-closed Shopify order claim preview');


await import('../tests/sandbox-variant-buyer-ready.mjs');

await import('../tests/sandbox-variant-webhook-receipt.mjs');

await import('../tests/sandbox-signed-proxy-integration.mjs');

if(!worker.includes("u.pathname==='/proxy/sandbox-variant-ensure'")||
   !dynamic.includes("url.pathname='/a/checkouts/proxy/sandbox-variant-ensure'")||
   !dynamic.includes("if(d.state==='quoted')")||
   !dynamic.includes("state:'variant_created'")||
   !intents.includes("const freshQuoteProof=['quoted','variant_created']"))
 throw Error('Buyer quoted-intent automatic Whop Plan ensure is not wired safely');
console.log('PASS signed buyer quoted Plan ensure and independent readiness are wired');
await import('../tests/sandbox-variant-buyer-create.mjs');

await import('../tests/sandbox-paid-order-evidence.mjs');
await import('../tests/paid-order-financial-builder.mjs');

await import('../tests/sandbox-shopify-order-claim-plan.mjs');

const paymentElementPilot=readFileSync('payment-element-ui/PaymentElementPilot.jsx','utf8');
if(!paymentElementPilot.includes("from '@whop/elements-react'")||
   !paymentElementPilot.includes('<CardElement onReady=')||
   paymentElementPilot.includes('<EmailElement')||
   paymentElementPilot.includes('<PaymentElement onChange=')||
   !paymentElementPilot.includes('<BrandingElement/>')||
   paymentElementPilot.includes('input type="text"')||
   paymentElementPilot.includes('name="card_number"')||
   !paymentElementPilot.includes('payments.createConfirmationToken({')||
   !paymentElementPilot.includes('billingDetails:{email:checkoutBuyer.email')||
   !paymentElementPilot.includes('postal_code:address.postalCode')||
   !paymentElementPilot.includes("finalVerified&&buyerReady&&complete&&!!payments")||
   !paymentElementPilot.includes("typeof onConfirmationToken==='function'")||
   paymentElementPilot.includes("fetch('https://sandbox-api.whop.com/api/v1/payments'"))
 throw Error('PaymentElement must use genuine hosted fields and tokenization gated by verified Shopify total');
console.log('PASS Whop ctok tokenization guarded by verified amount, no raw card handling or direct charge');

if(!worker.includes("encodeURIComponent('https://'+storeBrand.domain)")||
   !client.includes("kind:'shopify-whop-buyer-details-v1'")||
   !client.includes("event.origin!==whopFrameOrigin")||
   !client.includes("event.source!==whopFrame.contentWindow")||
   !paymentElementPilot.includes('onConfirmationToken(token,checkoutBuyer)')||
   !paymentElementPilot.includes('checkoutBuyer.billingAddress?.postalCode'))
 throw Error('Shopify buyer fields must flow to Whop only via origin-bound iframe and gate payment');
const whopBuyerClient=readFileSync('payment-element-ui/main.jsx','utf8');
if(!whopBuyerClient.includes("event.origin!==allowedParentOrigin")||
   !whopBuyerClient.includes("event.source!==window.parent")||
   !whopBuyerClient.includes('checkoutBuyer={buyerDetails}'))
 throw Error('Whop iframe does not safely accept merchant-bound Shopify buyer details');
console.log('PASS Shopify email/name/shipping reused as billing without exposing it via URL or logs');

await import('../tests/payment-element-confirmation-gate.mjs');
await import('../tests/sandbox-payment-element-charge.mjs');
await import('../tests/sandbox-payment-token-proxy.mjs');
await import('../tests/sandbox-shopify-order-execute.mjs');

await import('../tests/whop-billing-from-shopify.mjs');

await import('../tests/shopify-admin-draft-quote.mjs');

await import('../tests/checkout-financial-reconciliation.mjs');

await import('../tests/sandbox-payment-status.mjs');

if(!worker.includes("u.pathname==='/proxy/sandbox-payment-status'")||
   !client.includes("url.pathname='/a/checkouts/proxy/sandbox-payment-status'")||
   !client.includes("kind:'shopify-whop-settlement-v1'")||
   !whopBuyerClient.includes("settlement?.state==='order_created'")||
   !whopBuyerClient.includes("event.data.intent_id!==submittedIntent.current"))
 throw Error('Verified settlement confirmation must remain bound to the submitted buyer intent');
console.log('PASS checkout settlement confirmation uses authenticated read-only status and exact submitted intent');

await import('../tests/card-network-art.mjs');

check('production-whop-payment-readback.js');
await import('../tests/production-whop-payment-readback.mjs');

check('checkout-environment.js');
await import('../tests/checkout-environment.mjs');

check('checkout-payment-request.js');
check('checkout-order-payload.js');
await import('../tests/checkout-shared-payloads.mjs');

check('checkout-variant-payment-evidence.js');
await import('../tests/checkout-production-evidence.mjs');

await import('../tests/checkout-production-execution-gate.mjs');
check('production-checkout-settlement.js');
await import('../tests/production-checkout-settlement.mjs');

check('merchant-preview-ticket.js');
await import('../tests/storefront-sandbox-entry.mjs');
await import('../tests/product-buy-now.mjs');
await import('../tests/production-release-control.mjs');
