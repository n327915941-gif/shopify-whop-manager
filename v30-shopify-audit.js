// V30: READ-ONLY Shopify correlation audit. Never authorizes order creation.
// Shopify shop metafield locks originate from V25 manual import; no new database.
const validPayment = id => typeof id === 'string' && /^pay_[A-Za-z0-9]{1,100}$/.test(id);
const paymentLockKey = async paymentId => {
  const bytes = new TextEncoder().encode(paymentId);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return 'p_' + [...digest].map(v => v.toString(16).padStart(2,'0')).join('');
};

/**
 * Audit exact Shopify shop lock plus a bounded sample of orders tagged whop_external.
 * Absence of matches is NEVER proof of global uniqueness.
 * Network and GraphQL failures fail closed. No Shopify mutations are made.
 */
export async function auditShopifyPayment(store,paymentId,requestFetch=fetch) {
  if (!store || !/^[a-z0-9-]+\.myshopify\.com$/.test(store.domain||'') ||
      typeof store.client_id !== 'string' || !store.client_id ||
      typeof store.client_secret !== 'string' || !store.client_secret ||
      !validPayment(paymentId)) throw Error('Invalid Shopify audit request');
  const auth = await requestFetch('https://'+store.domain+'/admin/oauth/access_token',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(12000),
    headers:{'Content-Type':'application/json',Accept:'application/json'},
    body:JSON.stringify({grant_type:'client_credentials',client_id:store.client_id,client_secret:store.client_secret})
  });
  if(!auth.ok)throw Error('Shopify token request failed');
  const token=(await auth.json())?.access_token;
  if(typeof token!=='string'||!token)throw Error('Shopify token unavailable');
  const lockKey=await paymentLockKey(paymentId);
  const gql=async(query,variables)=>{
    const resp=await requestFetch('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
      method:'POST',redirect:'manual',signal:AbortSignal.timeout(12000),
      headers:{'Content-Type':'application/json','X-Shopify-Access-Token':token},
      body:JSON.stringify({query,variables})
    });
    if(!resp.ok)throw Error('Shopify audit query failed');
    const json=await resp.json();
    if(json.errors?.length||!json.data)throw Error('Shopify GraphQL audit failed');
    return json.data;
  };
  const data=await gql(`query($key:String!,$after:String){
    shop{id metafield(namespace:"whop_sync",key:$key){value}}
    orders(first:50,after:$after,sortKey:CREATED_AT,reverse:true,query:"tag:whop_external"){
      nodes{id name metafield(namespace:"whop_sync",key:"payment_id"){value}}
      pageInfo{hasNextPage endCursor}
    }
  }`,{key:lockKey,after:null});
  if(!data.shop?.id||!Array.isArray(data.orders?.nodes)||!data.orders?.pageInfo)
    throw Error('Incomplete Shopify audit response');
  const matches=data.orders.nodes.filter(n=>n.metafield?.value===paymentId)
    .map(n=>({id:n.id,name:n.name}));
  const lock=data.shop.metafield?.value;
  const lockPresent=typeof lock==='string'&&lock.length>0;
  const lockStatus=!lockPresent?'absent':lock==='pending'?'pending':'recorded';
  const hasMore=data.orders.pageInfo.hasNextPage===true;
  // If the scan is partial, never claim no duplicates in the entire store.
  const blockers=[];
  if(lockPresent)blockers.push('existing_shopify_lock');
  if(matches.length)blockers.push('matching_shopify_order_found');
  if(hasMore)blockers.push('order_scan_incomplete');
  blockers.push('global_uniqueness_not_proven');
  return {
    payment_id:paymentId,read_only:true,database_required:false,
    lock_status:lockStatus,lock_present:lockPresent,
    linked_order_reference:lockStatus==='recorded'&&/^gid:\/\/shopify\/Order\/\d+$/.test(lock)?lock:null,
    matching_orders:matches,scanned_orders:data.orders.nodes.length,
    scan_complete:!hasMore,scope:'shop_metafield_and_first_50_tagged_orders',
    requires_manual_review:true,blockers,
    safe_to_auto_create:false,automatic_order_sync:false
  };
}
