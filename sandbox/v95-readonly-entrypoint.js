// V95: deploy THIS entrypoint, never the legacy diagnostic Worker directly.
// Defence in depth: only listed routes + authenticated schema introspection,
// only Shopify OAuth token issuance and whitelisted GraphQL query operations.
// This entrypoint cannot reach Shopify orderCreate or synthetic write-probe routes.
import {createStandaloneHandler} from './shopify-admin-schema-check-worker.js';

const SHOP='jxm0cd-e8.myshopify.com';
const ROUTES=new Map([
 ['/health',new Set(['GET'])],
 ['/schema-panel',new Set(['GET'])],
 ['/order-readback-schema-panel',new Set(['GET'])],
 ['/schema-check',new Set(['POST'])],
 ['/order-readback-schema-check',new Set(['POST'])]
]);
const reply=(status,reason)=>Response.json({
 version:'v95-deployable-readonly-boundary',ok:false,reason,
 read_only:true,shopify_order_created:false,
 order_creation_allowed:false,automatic_order_sync:false
},{status,headers:{'Cache-Control':'no-store'}});
export function v95GuardedFetch(env,upstreamFetch){
 return async(url,options={})=>{
  const parsed=new URL(url);
  if(parsed.protocol!=='https:'||parsed.host!==SHOP||
     env.SHOPIFY_TEST_DOMAIN!==SHOP)
   throw Error('upstream_host_denied');
  if(parsed.pathname==='/admin/oauth/access_token'){
   if(options.method!=='POST')throw Error('oauth_method_denied');
   return upstreamFetch(url,options);
  }
  if(parsed.pathname!=='/admin/api/2026-10/graphql.json' ||
     options.method!=='POST')throw Error('upstream_route_denied');
  let body;
  try{body=JSON.parse(options.body);}catch{throw Error('graphql_body_invalid');}
  const q=body?.query;
  if(typeof q!=='string'||q.length>3500||
     !/^query\s*\(/.test(q)||
     !q.includes('__type(')||
     !q.includes('currentAppInstallation')||
     /\bmutation\b|\borderCreate\b|\bdraftOrderCreate\b/i.test(q))
   throw Error('graphql_query_denied');
  return upstreamFetch(url,options);
 };
}
export async function v95Handler(request,env={},upstreamFetch=fetch){
 let url;
 try{url=new URL(request.url);}catch{return reply(400,'invalid_url');}
 const methods=ROUTES.get(url.pathname);
 if(!methods||!methods.has(request.method))
  return reply(404,'route_not_allowed');
 if(env.SHOPIFY_TEST_DOMAIN!==SHOP)
  return reply(503,'test_shop_mismatch');
 // The original Worker has legacy write-probe endpoints. They are
 // unreachable here, and all flags are forced off as a second barrier.
 const safeEnv={...env,SHOPIFY_TEST_ALLOW_WRITE:'false'};
 const guarded=v95GuardedFetch(safeEnv,upstreamFetch);
 if(url.pathname==='/health')
  return Response.json({
   version:'v95-deployable-readonly-boundary',
   shop:SHOP,read_only:true,configured:!!(
    safeEnv.SHOPIFY_TEST_CLIENT_ID&&safeEnv.SHOPIFY_TEST_CLIENT_SECRET&&
    safeEnv.SHOPIFY_TEST_ADMIN_TOKEN),
   write_probe_enabled:false,shopify_order_created:false,
   order_creation_allowed:false,automatic_order_sync:false,
   permitted_routes:[...ROUTES.keys()]
  },{headers:{'Cache-Control':'no-store'}});
 return createStandaloneHandler(request,safeEnv,guarded);
}
export default {fetch:v95Handler};
