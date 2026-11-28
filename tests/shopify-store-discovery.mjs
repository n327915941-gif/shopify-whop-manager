import assert from 'node:assert/strict';
import {discoverShopifyStore} from '../shopify-store-discovery.js';
const body={domain:'example.myshopify.com',client_id:'id',client_secret:'fixture-secret'};
let calls=0;
const mock=async(url,opt)=>{calls++;assert.equal(opt.redirect,'error');assert.ok(url.startsWith('https://example.myshopify.com/admin/'));if(calls===1){assert.equal(JSON.parse(opt.body).grant_type,'client_credentials');return Response.json({access_token:'fixture-token'});}assert.equal(opt.headers['X-Shopify-Access-Token'],'fixture-token');if(calls===2){assert.match(JSON.parse(opt.body).query,/shop \{ name myshopifyDomain \}/);return Response.json({data:{shop:{name:'Example',myshopifyDomain:body.domain}}});}assert.match(JSON.parse(opt.body).query,/storefrontAccessTokens/);return Response.json({data:{shop:{storefrontAccessTokens:{nodes:[{accessToken:'fixture-storefront-secret',accessScopes:[{handle:'unauthenticated_write_checkouts'},{handle:'unauthenticated_read_product_listings'}]}],pageInfo:{hasNextPage:false}}}}});};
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
   assert.equal(count,4);assert.match(JSON.parse(opt.body).query,/storefrontAccessTokenCreate/);
   return mode==='denied'?Response.json({errors:[{message:'denied'}]}):Response.json({data:{storefrontAccessTokenCreate:{storefrontAccessToken:fresh,userErrors:[]}}});
 };
 const out=await discoverShopifyStore(body,simulate,{internalToken:true,createToken:mode!=='readonly'});
 assert.equal(count,['create','denied'].includes(mode)?4:3);
 assert.equal(out.internal_storefront_token,mode==='create'?fresh.accessToken:undefined);
 assert.ok(!JSON.stringify(out.result).includes(fresh.accessToken));
 if(mode==='create')assert.equal(out.result.storefront_status,'created');
}
console.log('PASS Storefront token creation: explicit save only, empty inventory only, denial and unknown inventory fail closed');
