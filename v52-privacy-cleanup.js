// V52: evidence-gated Shopify encrypted-checkout cleanup (NOT wired to routes).
// Only a committed CAS lock and independently queried paid Shopify order
// matching payment and checkout IDs can permit deleting the encrypted snapshot.
import {v51InspectReservation} from './v51-payment-reservation.js';
import {v41ReadShopifySnapshot,v41DeleteShopifySnapshot} from './v41-shopify-snapshot.js';
const orderGid=s=>/^gid:\/\/shopify\/Order\/\d{1,20}$/.test(s||'');
const shopGid=s=>/^gid:\/\/shopify\/Shop\/\d{1,20}$/.test(s||'');
const fail=reason=>({ok:false,reason,deleted:false,manual_review_required:true,
 order_creation_allowed:false,automatic_order_sync:false,database_required:false});
export async function v52CleanupVerifiedSnapshot({
 shop,shopId,accessToken,secret,paymentId,checkoutId,
 now=Date.now(),graphql,requestFetch=fetch
}){
 if(!shopGid(shopId)||typeof graphql!=='function'||
    typeof accessToken!=='string'||!accessToken||
    typeof secret!=='string'||secret.length<32||
    typeof checkoutId!=='string'||checkoutId.length>80)
   return fail('snapshot_cleanup_context_invalid');
 const state=await v51InspectReservation({shopId,paymentId,graphql});
 if(!state.ok||state.state!=='committed'||state.checkout_id!==checkoutId||
    !orderGid(state.shopify_order_id))
   return fail('committed_payment_lock_not_verified');
 let order;
 try {
  const query='query($id:ID!){node(id:$id){... on Order{id displayFinancialStatus payment:metafield(namespace:"whop_sync",key:"payment_id"){value} checkout:metafield(namespace:"whop_sync",key:"checkout_id"){value}}}}';
  const data=await graphql(query,{id:state.shopify_order_id});
  order=data?.node;
 }catch{return fail('shopify_order_lookup_unavailable');}
 if(order?.id!==state.shopify_order_id||
    order?.displayFinancialStatus!=='PAID'||
    order?.payment?.value!==paymentId||
    order?.checkout?.value!==checkoutId)
   return fail('shopify_order_payment_checkout_evidence_mismatch');
 const snapshot=await v41ReadShopifySnapshot({
   shop,shopId,accessToken,secret,checkoutId,now,
   allowExpired:true,requestFetch
 });
 if(!snapshot.ok||snapshot.snapshot?.checkout_id!==checkoutId)
   return fail('encrypted_checkout_snapshot_not_verified');
 if(typeof snapshot.snapshot.reference!=='string'||
    snapshot.snapshot.reference.length<10)
   return fail('encrypted_checkout_reference_missing');
 const removal=await v41DeleteShopifySnapshot({
   shop,accessToken,shopId,checkoutId,requestFetch
 });
 if(!removal.deleted)return fail('encrypted_snapshot_delete_unconfirmed');
 return {ok:true,reason:'committed_order_snapshot_deleted',
   deleted:true,manual_review_required:false,customer_data_exposed:false,
   order_creation_allowed:false,automatic_order_sync:false,
   database_required:false};
}
