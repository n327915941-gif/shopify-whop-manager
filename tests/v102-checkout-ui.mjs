import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {Script} from 'node:vm';
import worker,{checkoutPreviewHtml} from '../worker.js';
import {V26_CLIENT_SCRIPT} from '../v26-client.js';
globalThis.crypto??=webcrypto;

const preview=checkoutPreviewHtml();
assert.match(preview,/Checkout UI demonstration — no payments/);
assert.match(preview,/Whop official payment component/);
assert.match(preview,/No card information is collected on this preview/);
assert.match(preview,/payment-choice,\.secondary-choice,button\.pay\{display:none!important\}/);
assert.doesNotMatch(preview,/value="4242 4242"/);
// Static demo must never run a payable Whop embed. Signed checkout eagerly
// preloads SDK bytes, while payment activation continues to require a valid plan.
const workerSource=(await import('node:fs')).readFileSync(new URL('../worker.js',import.meta.url),'utf8');
assert.ok(workerSource.includes('rel="preload" as="script" href="https://js.whop.com/static/checkout/loader.js"'));
assert.doesNotMatch(preview,/rel="preload" as="script" href="https:\/\/js\.whop\.com/);

const script=V26_CLIENT_SCRIPT.replace(/^<script>/,'').replace(/<\/script>$/,'');
new Script(script,{filename:'v26-checkout-client.js'});
assert.match(script,/v102-checkout-status/);
assert.match(script,/aria-live/);
assert.match(script,/v102-payment-hint/);
assert.match(script,/calculate\.remove\(\)/);
assert.match(script,/pendingQuote/);
assert.match(script,/if \(!complete\(f\)\) \{\s*const missing=[^\n]+;\s*setStatus\([^\n]+\);\s*if\(productionLive\)setPaymentHint\([^\n]+\);\s*\/\/ Auto-requote must never steal focus while customers are typing\.\s*return;/);
assert.match(script,/Complete delivery details: /);
assert.match(script,/sendWhopBilling\(\);\s*invalidateQuote\(\);shippingHandles=\[\];methods\.clear\(\);scheduleAutoQuote\(\);/);
assert.match(script,/native-checkout-shop-name-v1/);
assert.match(script,/header-component/);
assert.match(script,/themeHeader\.replaceChildren\(row\)/);
assert.match(script,/row\.append\(home,cart\)/);
assert.match(script,/cart\.href='\/cart'/);
assert.match(script,/img\.onload=\(\)=>home\.replaceChildren\(img\)/);
assert.match(script,/home\.textContent=originalShop\|\|location\.hostname/);
assert.match(script,/themeHeader\.hidden=false/);
assert.doesNotMatch(script,/themeHeader\.hidden=true/);
assert.doesNotMatch(workerSource,/<title>Secure Shopify × Whop Checkout<\/title>/);
assert.match(script,/data\.payment_reconciliation_ready/);
assert.match(script,/data\.whop_test_environment!=='sandbox'/);
assert.match(script,/script\.src='https:\/\/js\.whop\.com\/static\/checkout\/loader\.js'/);
assert.doesNotMatch(script,/createElement\('input'\).*card/i);
assert.match(script,/billing-same-as-shipping/);
assert.match(script,/firstPaymentSurface=q\('#shopify-early-provider-card'\)\|\|q\('#shopify-production-provider-card'\)\|\|payment/);
assert.match(script,/firstPaymentSurface\?\.before\(billingPanel\)/);
assert.match(script,/firstPaymentSurface\?\.before\(cardBrands\)/);
assert.match(script,/billing-address-fields/);
assert.match(script,/billingFields.hidden=sameBilling.checked/);
assert.match(script,/billingSameAsShipping:sameBilling\?\.checked!==false/);
assert.match(script,/billingAddress:same\?/);
assert.match(script,/explicitBilling\(\)/);
assert.match(script,/billingRevision\+\+/);
assert.match(script,/window\.dispatchEvent\(new Event\('shopify-dynamic-quote-invalidated'\)\)/);
assert.match(script,/preparedBillingRevision!==billingRevision/);
assert.match(script,/old checkout will not be used/);
assert.match(script,/if\(preparedBillingRevision!==billingRevision && billingComplete\(\)\)/);
assert.match(script,/phone-composite/);
assert.match(script,/phone-prefix/);
assert.match(script,/Phone number \(United States \+1\)/);
assert.match(script,/data-provider-mounted/);
assert.match(script,/whopMountKey===mountKey/);
assert.match(script,/script\.onload=/);
assert.match(script,/script\.onerror=/);
assert.match(script,/Whop payment SDK could not load/);
assert.match(script,/sequence!==whopLoadSequence/);
assert.match(script,/WHOP_EMBED_TEST_DISABLED/);
assert.doesNotMatch(script,/input\[placeholder="\+1"\].*\.value/);

const env={ADMIN_TOKEN:'long-admin-token-for-test-123456789123456789',
 SHOPIFY_STORES:JSON.stringify({store_01:{domain:'shop-test.myshopify.com',
 client_id:'test',client_secret:'secret',enabled:true,whop_profile:'whop_01'}}),
 WHOP_ACCOUNTS:JSON.stringify({whop_01:{account_id:'biz_Test123',
 product_id:'prod_Test123',api_key:'whop-test',webhook_secret:'hook-test',
 enabled:true}})};
const r=await worker.fetch(new Request('https://worker.test/checkout-preview'),env);
assert.equal(r.status,200);
const demo=await r.text();
assert.match(demo,/V26 layout preview only/);
assert.doesNotMatch(demo,/whop-checkout-embed/);
console.log('PASS: responsive UI source, accessibility, safe Whop sandbox gates, static no-payment preview');
