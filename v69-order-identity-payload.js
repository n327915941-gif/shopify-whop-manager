// V69: bind independent Whop payment identity to the SAME proposed Shopify
// OrderCreateOrderInput payload. No GraphQL request is performed. Attaching
// metafields after orderCreate would leave a dangerous crash/retry gap.
import {v67BuildPrivateOrderCreateCandidate} from './v67-order-create-dryrun.js';
import {v38VerifyQuoteProof} from './v38-shopify-quote-proof.js';
const deny=reason=>({version:'v69-atomic-order-identity',
 ok:false,reason,order_creation_allowed:false,
 automatic_retry_allowed:false,automatic_order_sync:false,
 customer_pii_exposed:false,database_required:false});
const paymentOk=id=>/^pay_[A-Za-z0-9]{3,100}$/.test(id||'');
const uuidOk=id=>/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id||'');
export async function v69PrivateOrderIdentityCandidate({
 snapshot,draftPreview,reference,secret,paymentId,
 audit,now=Date.now()
}={}){
 if(!paymentOk(paymentId)||audit?.payment_identity_verified!==true||
    audit?.metadata_reference_matched!==true||
    audit?.quote_signature_verified!==true||
    audit?.payment_id!==paymentId||
    audit?.checkout_snapshot_verified!==true)
  return deny('independently_verified_whop_payment_required');
 const proof=await v38VerifyQuoteProof({
  reference,secret,now,purpose:'historical_audit'});
 if(!proof.verified||!uuidOk(proof.checkout_id)||
    proof.checkout_id!==snapshot?.checkout_id||
    proof.store_id!==snapshot?.store_id||
    reference!==snapshot?.reference||
    proof.total_cents!==snapshot?.quote?.total_cents)
  return deny('signed_shopify_checkout_and_snapshot_binding_required');
 if(audit?.quoted_cents!==proof.total_cents||
    audit?.store_id!==proof.store_id)
  return deny('paid_amount_or_store_not_verified');
 const candidate=v67BuildPrivateOrderCreateCandidate({snapshot,draftPreview});
 if(!candidate.ok)return deny('safe_zero_tax_order_input_unavailable');
 const input={
  ...candidate.privateOrderInput,
  sourceIdentifier:'whop:'+paymentId,
  metafields:[
   {namespace:'whop_sync',key:'payment_id',type:'single_line_text_field',
    value:paymentId},
   {namespace:'whop_sync',key:'checkout_id',type:'single_line_text_field',
    value:proof.checkout_id}
  ]
 };
 // This function deliberately returns a private value ONLY to a trusted
 // server-side caller. The sanitized summary must be used for diagnostics.
 return {ok:true,privateOrderInput:input,summary:{
  version:'v69-atomic-order-identity',ok:true,
  reason:'identities_attached_to_same_order_input_dryrun',
  identity_marker_count:2,
  order_creation_allowed:false,automatic_retry_allowed:false,
  automatic_order_sync:false,customer_pii_exposed:false,
  database_required:false
 }};
}
export async function v69RedactedOrderIdentityPreview(args){
 const result=await v69PrivateOrderIdentityCandidate(args);
 return result.ok?result.summary:result;
}
