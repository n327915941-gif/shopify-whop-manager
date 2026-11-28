import assert from 'node:assert/strict';
import {discoverShopifyStore,verifyStorefrontToken,verifyStorefrontCart} from '../shopify-store-discovery.js';
const body={domain:'example.myshopify.com',client_id:'id',client_secret:'fixture-secret'};
let calls=0;
const mock=async(url,opt)=>{calls++;assert.equal(opt.redirect,'manual');assert.equal(opt.headers.Accept,'application/json');assert.ok(url.startsWith('https://example.myshopify.com/admin/'));if(calls===1){assert.equal(JSON.parse(opt.body).grant_type,'client_credentials');return Response.json({access_token:'fixture-token'});}assert.equal(opt.headers['X-Shopify-Access-Token'],'fixture-token');if(calls===2){assert.match(JSON.parse(opt.body).query,/shop \{ name myshopifyDomain \}/);return Response.json({data:{shop:{name:'Example',myshopifyDomain:body.domain}}});}assert.match(JSON.parse(opt.body).query,/storefrontAccessTokens/);return Response.json({data:{shop:{storefrontAccessTokens:{nodes:[{accessToken:'fixture-storefront-secret',accessScopes:[{handle:'unauthenticated_write_checkouts'},{handle:'unauthenticated_read_product_listings'}]}],pageInfo:{hasNextPage:false}}}}});};
const found=await discoverShopifyStore(body,mock);
assert.equal(found.status,200);assert.equal(found.result.shop.name,'Example');assert.equal(calls,3);assert.equal(found.result.storefront_status,'available');
calls=0;const internal=await discoverShopifyStore(body,mock,{internalToken:true});assert.equal(internal.internal_storefront_token,'fixture-storefront-secret');assert.ok(!JSON.stringify(internal.result).includes('fixture-'));
assert.ok(!JSON.stringify(found).includes('fixture-'));
assert.equal((await discoverShopifyStore({...body,domain:'evil.example'},mock)).status,400);
assert.equal((await discoverShopifyStore(body,async()=>Response.json({error:body.client_secret},{status:401}))).status,401);
console.log('PASS Shopify identity: read-only query, fixed origin, no credential response');

const empty=()=>Response.json({data:{shop:{storefrontAccessTokens:{nodes:[],pageInfo:{hasNextPage:false}}}}});
const fresh={accessToken:'new-fixture-token',accessScopes:[{handle:'unauthenticated_write_checkouts'},{handle:'unauthenticated_read_product_listings'}]};
for(const mode of ['readonly','create','denied','ambiguous']){
 let count=0;
 const simulate=async(url,opt)=>{
   count++;
   if(count<=2){calls=count-1;return mock(url,opt);}
   if(count===3)return mode==='ambiguous'?Response.json({errors:[{message:'unknown'}]}):empty();
   if(count===5){assert.equal(opt.headers['X-Shopify-Storefront-Access-Token'],fresh.accessToken);return Response.json({data:{shop:{name:'Example'},products:{nodes:[]}}});}
   assert.equal(count,4);assert.match(JSON.parse(opt.body).query,/storefrontAccessTokenCreate/);
   return mode==='denied'?Response.json({errors:[{message:'denied'}]}):Response.json({data:{storefrontAccessTokenCreate:{storefrontAccessToken:fresh,userErrors:[]}}});
 };
 const out=await discoverShopifyStore(body,simulate,{internalToken:true,createToken:mode!=='readonly'});
 assert.equal(count,mode==='create'?5:mode==='denied'?4:3);
 assert.equal(out.internal_storefront_token,mode==='create'?fresh.accessToken:undefined);
 assert.ok(!JSON.stringify(out.result).includes(fresh.accessToken));
 if(mode==='create')assert.equal(out.result.storefront_status,'created');
}
console.log('PASS Storefront token creation: explicit save only, empty inventory only, denial and unknown inventory fail closed');

let retries=0;
const recovered=await discoverShopifyStore(body,async(url,opt)=>{
 if(++retries===1)throw new Error('fixture transient network error');
 calls=retries-2;return mock(url,opt);
});
assert.equal(recovered.status,200);assert.equal(recovered.result.storefront_status,'available');assert.equal(retries,4);
let scopeCalls=0;
const missing=await discoverShopifyStore(body,async(url,opt)=>{
 scopeCalls++;
 if(scopeCalls===1)return Response.json({access_token:'fixture-admin'});
 return Response.json({data:{shop:{name:'Example',myshopifyDomain:body.domain},currentAppInstallation:{id:'fixture',accessScopes:[]}}});
},{internalToken:true,createToken:true});
assert.equal(scopeCalls,2);
assert.equal(missing.result.storefront_status,'missing_scopes');
assert.equal(missing.result.missing_storefront_scopes.length,2);
assert.equal(missing.internal_storefront_token,undefined);
const noToken=await discoverShopifyStore(body,async()=>Response.json({}));
assert.equal(noToken.result.reason,'access_token_missing');assert.equal(noToken.result.provider_http_status,200);
console.log('PASS Shopify token diagnostics and bounded retry');

for(const [response,reason] of [
 [()=>Response.redirect('https://other.example/password',302),'storefront_redirect'],
 [()=>new Response('<html>password</html>',{headers:{'Content-Type':'text/html'}}),'storefront_html_response'],
 [()=>Response.json({errors:[{message:'fixture-secret'}]}),'storefront_graphql_error'],
 [()=>Response.json({}, {status:403}),'storefront_access_denied']
]){
 let count=0;
 const result=await verifyStorefrontToken(body.domain,'fixture-secret',async(url,opts)=>{
   count++;assert.equal(url,'https://example.myshopify.com/api/2026-10/graphql.json');assert.equal(opts.redirect,'manual');assert.equal(opts.headers.Accept,'application/json');return response();
 });
 assert.equal(count,1);assert.equal(result.verified,false);assert.equal(result.reason,reason);assert.ok(!JSON.stringify(result).includes('fixture-secret'));
}
let probeAttempts=0;
const probeResult=await verifyStorefrontToken(body.domain,'fixture-secret',async()=>{
 if(++probeAttempts===1)throw new Error('fixture transient failure');
 return Response.json({data:{shop:{name:'Example'},products:{nodes:[]}}});
});
assert.equal(probeAttempts,2);assert.equal(probeResult.verified,true);
console.log('PASS shared Storefront probe: redirect refusal, HTML and GraphQL failures, bounded retry');

for(const mode of ['rejected','valid','uncertain']){
 let count=0,creates=0;
 const out=await discoverShopifyStore(body,async(url,opt)=>{
   count++;
   if(count===1)return Response.json({access_token:'fixture-admin'});
   if(count===2)return Response.json({data:{shop:{name:'Example',myshopifyDomain:body.domain},currentAppInstallation:{id:'fixture',accessScopes:fresh.accessScopes}}});
   if(count===3)return Response.json({data:{shop:{storefrontAccessTokens:{nodes:[{...fresh,accessToken:'old-fixture'}],pageInfo:{hasNextPage:false}}}}});
   if(url.includes('/admin/')){creates++;assert.match(JSON.parse(opt.body).query,/storefrontAccessTokenCreate/);return Response.json({data:{storefrontAccessTokenCreate:{storefrontAccessToken:fresh,userErrors:[]}}});}
   if(opt.headers['X-Shopify-Storefront-Access-Token']==='old-fixture'&&mode!=='valid')return Response.json({}, {status:mode==='rejected'?401:429});
   return Response.json({data:{shop:{name:'Example'},products:{nodes:[]}}});
 },{internalToken:true,createToken:true});
 assert.equal(creates,mode==='rejected'?1:0);
 assert.equal(out.internal_storefront_token,mode==='rejected'?fresh.accessToken:mode==='valid'?'old-fixture':undefined);
}
console.log('PASS rejected Storefront tokens replaced only with verified candidates; valid tokens preserved and uncertain outcomes not replaced');

for(const status of [200,401,403,429]){
 const result=await verifyStorefrontCart(body.domain,'fixture-secret',async(url,opt)=>{
   assert.equal(url,'https://example.myshopify.com/api/2026-10/graphql.json');
   assert.equal(opt.redirect,'manual');
   assert.equal(opt.headers['X-Shopify-Storefront-Access-Token'],'fixture-secret');
   assert.match(JSON.parse(opt.body).query,/cartCreate\(input:\{\}\)/);
   return Response.json(status===200?{data:{cartCreate:{cart:{id:'fixture-cart-id',totalQuantity:0,cost:{totalAmount:{amount:'0',currencyCode:'USD'}}},userErrors:[]}}}:{},{status});
 });
 assert.equal(result.verified,status===200);
 assert.equal(result.provider_http_status,status);
 assert.ok(!JSON.stringify(result).includes('fixture-cart-id'));
}
console.log('PASS isolated cart probe authenticates cartCreate and never exposes cart identifier');

for(const mode of ['complete','partial','unknown_scope','readonly']){
 let count=0,creates=0;
 const out=await discoverShopifyStore(body,async(url,opt)=>{
   count++;
   if(count===1)return Response.json({access_token:'fixture-admin'});
   if(count===2)return Response.json({data:{shop:{name:'Example',myshopifyDomain:body.domain},...(mode==='unknown_scope'?{}:{currentAppInstallation:{id:'fixture',accessScopes:fresh.accessScopes}})}});
   if(count===3)return Response.json({data:{shop:{storefrontAccessTokens:{nodes:[{accessToken:'incompatible-fixture',accessScopes:[]}],pageInfo:{hasNextPage:mode==='partial'}}}}});
   if(url.includes('/admin/')){creates++;assert.match(JSON.parse(opt.body).query,/storefrontAccessTokenCreate/);return Response.json({data:{storefrontAccessTokenCreate:{storefrontAccessToken:fresh,userErrors:[]}}});}
   return Response.json({data:{shop:{name:'Example'},products:{nodes:[]}}});
 },{internalToken:true,createToken:mode!=='readonly'});
 assert.equal(creates,mode==='complete'?1:0);
 assert.equal(out.internal_storefront_token,mode==='complete'?fresh.accessToken:undefined);
}
console.log('PASS incompatible complete token inventory repairs only with confirmed scopes and explicit save');
