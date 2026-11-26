// V44: Authenticated Shopify shop metafield permission diagnostic.
// Never handles customer data, payments, or Shopify orders.
// Caller MUST require admin token and separate opt-in for the write probe.
export async function v44ShopifyStorageProbe({
  store,requestFetch=fetch,runWriteTest=false
}){
 const base={version:'v44-shopify-storage-readiness',read_only:!runWriteTest,
  shopify_order_created:false,automatic_order_sync:false,
  payment_enabled:false,database_required:false};
 const fail=(reason,extra={})=>({...base,connected:false,reason,...extra});
 if(!store?.enabled||!store.client_id||!store.client_secret||
    !/^[a-z0-9-]+\.myshopify\.com$/.test(store.domain||''))
    return fail('shopify_store_configuration_unavailable');
 const baseURL='https://'+store.domain+'/admin/api/2026-10/graphql.json';
 let accessToken;
 try{
  const auth=await requestFetch('https://'+store.domain+'/admin/oauth/access_token',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({grant_type:'client_credentials',
      client_id:store.client_id,client_secret:store.client_secret})
  });
  if(!auth.ok)return fail('shopify_admin_auth_failed',{http_status:auth.status});
  accessToken=(await auth.json()).access_token;
  if(typeof accessToken!=='string'||!accessToken)return fail('shopify_admin_auth_failed');
 }catch{return fail('shopify_admin_auth_unavailable');}
 const graphql=async(query,variables={})=>{
  const r=await requestFetch(baseURL,{method:'POST',redirect:'manual',
    signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json',
      'X-Shopify-Access-Token':accessToken},
    body:JSON.stringify({query,variables})});
  if(!r.ok)throw Error('Shopify GraphQL request unavailable');
  const parsed=await r.json();
  if(parsed.errors?.length||!parsed.data)throw Error('Shopify GraphQL error');
  return parsed.data;
 };
 let shop;
 try {
  const data=await graphql('query{shop{id currencyCode} currentAppInstallation{accessScopes{handle}}}');
  if(!/^gid:\/\/shopify\/Shop\/\d{1,20}$/.test(data.shop?.id||''))
    return fail('shopify_shop_owner_unavailable');
  shop=data.shop;
  if(!runWriteTest) {
   return {...base,connected:true,reason:'read_only_shopify_graphql_access_ok',
     shop_currency:shop.currencyCode||null,
     access_scopes_available:Array.isArray(data.currentAppInstallation?.accessScopes),
     shop_metafield_write_verified:false,write_test_required:true};
  }
 }catch{return fail('shopify_graphql_scope_lookup_unavailable');}
 // A fresh, random no-PII probe is created CAS-if-absent and removed afterward.
 // No real order or customer record is mutated. Unknown outcomes are not retried.
 const nonce=crypto.randomUUID().replace(/-/g,'');
 const key='p_'+nonce;
 const namespace='whop_checkout_probe',value='probe-v44-'+nonce;
 const identifier={ownerId:shop.id,namespace,key};
 let created=false,readBack=false,deleted=false;
 const errors=[];
 try{
  const r=await graphql('mutation($m:[MetafieldsSetInput!]!){metafieldsSet(metafields:$m){metafields{id compareDigest} userErrors{code message}}}',{
    m:[{...identifier,type:'single_line_text_field',value,compareDigest:null}]
  });
  if(r.metafieldsSet?.userErrors?.length||
     !r.metafieldsSet?.metafields?.[0]?.compareDigest)
    errors.push('shopify_metafield_cas_create_rejected');
  else created=true;
  if(created){
   const check=await graphql('query($key:String!){shop{id metafield(namespace:"whop_checkout_probe",key:$key){value}}}',{key});
   readBack=check.shop?.id===shop.id&&check.shop.metafield?.value===value;
   if(!readBack)errors.push('shopify_probe_readback_failed');
  }
 }catch{errors.push('shopify_probe_create_or_read_unknown');}
 // Attempt best-effort cleanup even if the create outcome is unknown.
 try{
  const rm=await graphql('mutation($m:[MetafieldIdentifierInput!]!){metafieldsDelete(metafields:$m){deletedMetafields{key namespace ownerId} userErrors{field message}}}',{
    m:[identifier]
  });
  deleted=rm.metafieldsDelete?.userErrors?.length===0&&
    rm.metafieldsDelete?.deletedMetafields?.some(x=>
      x?.key===key&&x?.namespace===namespace&&x?.ownerId===shop.id)===true;
  if(!deleted)errors.push('shopify_probe_cleanup_unconfirmed');
 }catch{errors.push('shopify_probe_cleanup_unavailable');}
 return {...base,connected:true,reason:errors.length?'probe_not_fully_verified':'shopify_shop_metafield_cas_verified',
  shop_metafield_write_verified:created&&readBack&&deleted,
  probe_created:created,probe_read_back:readBack,probe_deleted:deleted,
  probe_cleanup_needs_review:!deleted,
  diagnostic_errors:errors,permission_test_only:true};
}
