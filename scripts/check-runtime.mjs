// Run before Cloudflare deployment (GitHub Actions Node.js 22).
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
const check=(file)=>{
 const src=readFileSync(file,'utf8');
 new Script(src.replace(/^import .*?;\s*$/gm,'').replace(/^export default/gm,'const OUTPUT =').replace(/^export /gm,''),{filename:file});
 console.log('PASS '+file);
 return src;
};
const worker=check('worker.js');
const admin=check('admin-v27.js');
check('sandbox-checkout-create.js');
check('sandbox-dynamic-receipt.js');
check('sandbox-locked-reconcile.js');
check('sandbox-variant-preview.js');
check('sandbox-variant-create.js');
check('sandbox-variant-payment-readonly.js');
const whop=check('whop-dynamic-checkout.js');
const client=check('v26-client.js');
check('checkout-intents.js');
check('checkout-customer.js');
const isolated=check('sandbox-elements-client.js');
const dynamic=check('sandbox-dynamic-elements-client.js');
for(const [name,source,marker] of [
  ['manager browser script',admin,'const EXTRA_JS=String.raw'],
  ['checkout browser script',client,'export const V26_CLIENT_SCRIPT = String.raw'],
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
if(!whop.includes("billing_type:'one_time'") || !whop.includes("currency:'usd'"))
 throw Error('Sandbox checkout billing contract changed');
console.log('PASS protected Sandbox checkout structure');

await import('../tests/sandbox-variant-preview.mjs');
await import('../tests/sandbox-variant-create.mjs');

await import('../tests/sandbox-variant-payment-readonly.mjs');
