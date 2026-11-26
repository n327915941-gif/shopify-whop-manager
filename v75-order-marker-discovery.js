// V75 — read-only bounded Shopify order discovery after an ambiguous
// orderCreate response. A positive match is verified by querying the exact
// Shopify Order GID. No bounded search can ever prove nonexistence.
import {v55VerifyExactShopifyOrder} from './v55-order-reconciliation.js';
const validPay=x=>/^pay_[A-Za-z0-9]{3,100}$/.test(x||'');
const validCheckout=x=>/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x||'');
const validOrder=x=>/^gid:\/\/shopify\/Order\/\d{1,20}$/.test(x||'');
const result=(state,reason,extra={})=>({
 version:'v75-order-marker-discovery',state,reason,
 verified:false,read_only:true,manual_review_required:true,
 order_creation_allowed:false,automatic_retry_allowed:false,
 automatic_order_sync:false,database_required:false,...extra
});
export const V75_SEARCH_QUERY='query($first:Int!,$after:String,$filter:String!){orders(first:$first,after:$after,query:$filter,sortKey:CREATED_AT,reverse:true){pageInfo{hasNextPage endCursor}nodes{id payment:metafield(namespace:"whop_sync",key:"payment_id"){value} checkout:metafield(namespace:"whop_sync",key:"checkout_id"){value}}}}';
export async function v75FindExistingOrderByMarkers({
 paymentId,checkoutId,expectedCents,graphql,maxPages=5
}={}){
 if(!validPay(paymentId)||!validCheckout(checkoutId)||
    !Number.isSafeInteger(expectedCents)||expectedCents<1||
    !Number.isSafeInteger(maxPages)||maxPages<1||maxPages>10||
    typeof graphql!=='function')
  return result('UNKNOWN','invalid_order_marker_discovery_context');
 const candidates=new Set();
 let after=null;
 const seenCursors=new Set();
 let pages=0,scanned=0;
 try{
  for(;pages<maxPages;pages++){
   // No untrusted Shopify query syntax: the tag is fixed. Order metadata
   // values are compared in-memory on the server only.
   const response=await graphql(V75_SEARCH_QUERY,{
     first:100,after,filter:'tag:whop_external'
   });
   const conn=response?.orders;
   if(!Array.isArray(conn?.nodes)||
      typeof conn?.pageInfo?.hasNextPage!=='boolean')
    return result('UNKNOWN','shopify_order_search_response_unavailable');
   if(conn.nodes.length>100)
    return result('UNKNOWN','shopify_order_search_page_over_limit');
   scanned+=conn.nodes.length;
   for(const order of conn.nodes){
     // A duplicate Whop payment marker is evidence of an anomaly, even
     // when one checkout marker differs; do not reconcile a duplicate.
     if(order?.payment?.value===paymentId){
       if(!validOrder(order.id))
        return result('UNKNOWN','malformed_matching_shopify_order_id');
       candidates.add(order.id);
       if(order?.checkout?.value!==checkoutId)
        return result('CONFLICT','existing_order_has_different_checkout_marker',{
          matching_candidate_count:candidates.size
        });
     }
   }
   if(candidates.size>1)
    return result('DUPLICATE','multiple_orders_share_whop_payment_marker',{
      matching_candidate_count:candidates.size
    });
   if(!conn.pageInfo.hasNextPage)break;
   const cursor=conn.pageInfo.endCursor;
   if(typeof cursor!=='string'||cursor.length<1||seenCursors.has(cursor))
    return result('UNKNOWN','shopify_order_search_cursor_invalid');
   seenCursors.add(cursor);
   after=cursor;
  }
 }catch{
  return result('UNKNOWN','shopify_order_search_transport_or_graphql_error');
 }
 if(candidates.size===1){
   const orderId=[...candidates][0];
   const check=await v55VerifyExactShopifyOrder({
     orderId,paymentId,checkoutId,expectedCents,graphql
   });
   if(!check.verified)
    return result('CANDIDATE_UNVERIFIED',
      'order_marker_found_but_exact_paid_amount_unverified',{
      underlying_reason:check.reason,scanned_order_count:scanned
    });
   // A capped search cannot rule out a second duplicate outside the window.
   // Therefore a verified candidate is useful for human reconciliation,
   // not automatic finalization if the scan did not finish.
   const exhausted=pages<maxPages &&
     // Last page is marked exhausted only when the query explicitly says
     // there is no next page.
     after!==null;
   return result('MATCHED_ORDER','exact_shopify_order_verified_by_id',{
     verified:true,matched_order_id:orderId,
     scanned_order_count:scanned,
     search_exhaustive:false,
     manual_review_required:true
   });
 }
 return result('NOT_FOUND_IN_SAMPLE','bounded_order_search_does_not_prove_absence',{
   scanned_order_count:scanned,search_exhaustive:false
 });
}
