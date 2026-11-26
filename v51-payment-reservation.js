// V51: Shopify-native payment reservation protocol, NOT wired to live routes.
// No D1/KV and no orderCreate. Unknown outcomes retain lock and forbid retry.
// graphql(query,variables) must be bound to the authenticated Shopify Shop.
const te=new TextEncoder();
const STATES=new Set(['reserved','committed']);
const validShop=s=>/^gid:\/\/shopify\/Shop\/\d{1,20}$/.test(s||'');
const validPayment=s=>/^pay_[A-Za-z0-9]{3,100}$/.test(s||'');
const validOrder=s=>/^gid:\/\/shopify\/Order\/\d{1,20}$/.test(s||'');
const err=(reason,extra={})=>({ok:false,reason,
  order_creation_allowed:false,automatic_retry_allowed:false,...extra});
const keyFor=async id=>{
  const hash=await crypto.subtle.digest('SHA-256',te.encode(id));
  return 'p_'+Array.from(new Uint8Array(hash),c=>c.toString(16).padStart(2,'0')).join('').slice(0,62);
};
export async function v51ReservationKey(paymentId){
 if(!validPayment(paymentId))throw Error('Invalid payment ID');
 return keyFor(paymentId);
}
function parse(value){
 try{
  const v=JSON.parse(value);
  if(v?.v!==51||!STATES.has(v.state)||
    !validPayment(v.payment_id)||typeof v.checkout_id!=='string'||
    v.checkout_id.length>80||
    !Number.isSafeInteger(v.reserved_at)||
    (v.state==='committed'&&!validOrder(v.shopify_order_id)))
    throw Error('Invalid reservation content');
  return v;
 }catch{return null;}
}
const SET='mutation($m:[MetafieldsSetInput!]!){metafieldsSet(metafields:$m){metafields{id compareDigest} userErrors{code field message}}}';
const GET='query($key:String!){shop{id metafield(namespace:"whop_sync",key:$key){value compareDigest}}}';
export async function v51InspectReservation({shopId,paymentId,graphql}){
 if(!validShop(shopId)||!validPayment(paymentId)||typeof graphql!=='function')
  return err('invalid_reservation_context');
 try{
  const key=await v51ReservationKey(paymentId);
  const data=await graphql(GET,{key});
  if(data?.shop?.id!==shopId)return err('shop_owner_unverified');
  const field=data.shop.metafield;
  if(!field)return {ok:true,state:'absent',key,
    order_creation_allowed:false,automatic_retry_allowed:false};
  const reservation=parse(field.value);
  if(!reservation||reservation.payment_id!==paymentId||typeof field.compareDigest!=='string')
    return err('reservation_content_unknown_manual_reconciliation');
  return {ok:true,state:reservation.state,key,checkout_id:reservation.checkout_id,
    shopify_order_id:reservation.state==='committed'?reservation.shopify_order_id:null,
    compare_digest:field.compareDigest,manual_review_required:true,
    order_creation_allowed:false,automatic_retry_allowed:false};
 }catch{return err('reservation_read_unknown_manual_reconciliation');}
}
// Explicit staging primitive only. The caller MUST have independently verified
// Whop paid receipt, signed Shopify quote and encrypted snapshot before calling.
export async function v51ReservePayment({
 shopId,paymentId,checkoutId,now=Date.now(),evidence,graphql
}){
 if(!validShop(shopId)||!validPayment(paymentId)||
   !/^[0-9a-f-]{36}$/.test(checkoutId||'')||
   !Number.isSafeInteger(now)||typeof graphql!=='function'||
   evidence?.whop_paid_verified!==true||
   evidence?.signed_shopify_quote_verified!==true||
   evidence?.encrypted_shopify_snapshot_verified!==true)
   return err('verified_checkout_evidence_required');
 try{
  const key=await v51ReservationKey(paymentId);
  const value=JSON.stringify({v:51,state:'reserved',payment_id:paymentId,
    checkout_id:checkoutId,reserved_at:now});
  const data=await graphql(SET,{m:[{
   ownerId:shopId,namespace:'whop_sync',key,
   type:'single_line_text_field',value,compareDigest:null
  }]});
  const field=data?.metafieldsSet;
  if(field?.userErrors?.length||!field?.metafields?.[0]?.compareDigest)
   return err('payment_lock_exists_or_cas_rejected',{
     manual_reconciliation_required:true});
  return {ok:true,state:'reserved',key,
    compare_digest:field.metafields[0].compareDigest,
    manual_review_required:true,
    // Reserving a payment does not itself grant permission to orderCreate.
    order_creation_allowed:false,automatic_retry_allowed:false};
 }catch{return err('reservation_write_unknown_manual_reconciliation',{
   manual_reconciliation_required:true});}
}
// Called only after independent Shopify Admin verification of the exact
// order's payment metafield and amount. No orderCreate occurs here.
export async function v51FinalizeReservation({
 shopId,paymentId,checkoutId,orderId,expectedCents,compareDigest,graphql
}){
 if(!validShop(shopId)||!validPayment(paymentId)||
   !/^[0-9a-f-]{36}$/.test(checkoutId||'')||
   !validOrder(orderId)||
   typeof compareDigest!=='string'||!compareDigest||
   !Number.isSafeInteger(expectedCents)||expectedCents<1||
   typeof graphql!=='function')
   return err('independently_verified_shopify_order_required');
 // Caller-supplied "verified" booleans are not evidence. Read the exact
 // Shopify order again using the authenticated Admin GraphQL client, and
 // require payment, checkout, PAID status and precise USD amount to match.
 // This is a read-only check; it does not itself authorize order creation.
 let order;
 try{
  const q='query($id:ID!){node(id:$id){... on Order{id displayFinancialStatus currencyCode currentTotalPriceSet{shopMoney{amount currencyCode}} payment:metafield(namespace:"whop_sync",key:"payment_id"){value} checkout:metafield(namespace:"whop_sync",key:"checkout_id"){value}}}}';
  const data=await graphql(q,{id:orderId});
  order=data?.node;
 }catch{return err('shopify_order_verification_lookup_unavailable',{
   manual_reconciliation_required:true});}
 const money=order?.currentTotalPriceSet?.shopMoney;
 const raw=money?.amount;
 const validMoney=typeof raw==='string'&&/^\d{1,10}(?:\.\d{1,2})?$/.test(raw);
 const [whole,decimal='']=validMoney?raw.split('.'):['0',''];
 const totalCents=validMoney?
   Number(whole)*100+Number(decimal.padEnd(2,'0')):null;
 if(order?.id!==orderId||order?.displayFinancialStatus!=='PAID'||
    order?.currencyCode!=='USD'||money?.currencyCode!=='USD'||
    !Number.isSafeInteger(totalCents)||totalCents!==expectedCents||
    order?.payment?.value!==paymentId||
    order?.checkout?.value!==checkoutId)
   return err('shopify_order_identity_status_or_amount_mismatch',{
     manual_reconciliation_required:true});
 const original=await v51InspectReservation({shopId,paymentId,graphql});
 if(!original.ok||original.state!=='reserved'||
    original.checkout_id!==checkoutId||
    original.compare_digest!==compareDigest)
   return err('reservation_changed_or_not_owned',{
     manual_reconciliation_required:true});
 try {
  const key=await v51ReservationKey(paymentId);
  const value=JSON.stringify({v:51,state:'committed',
    payment_id:paymentId,checkout_id:checkoutId,
    reserved_at:0,shopify_order_id:orderId});
  const data=await graphql(SET,{m:[{
   ownerId:shopId,namespace:'whop_sync',key,
   type:'single_line_text_field',value,compareDigest
  }]});
  const field=data?.metafieldsSet;
  if(field?.userErrors?.length||!field?.metafields?.[0]?.compareDigest)
   return err('finalization_cas_rejected_manual_reconciliation',{
     manual_reconciliation_required:true});
  return {ok:true,state:'committed',key,
    manual_review_required:false,order_creation_allowed:false,
    automatic_retry_allowed:false};
 }catch{return err('finalization_unknown_manual_reconciliation',{
   manual_reconciliation_required:true});}
}
