// V71 — private *accounting preview* of an externally settled Whop payment.
// No transaction is sent, Shopify OrderCreate is never invoked, and this does
// NOT grant payment or order permissions. The eventual Shopify integration
// must verify the gateway's acceptance and the order's paid status separately.
import {v69PrivateOrderIdentityCandidate} from './v69-order-identity-payload.js';
const deny=reason=>({version:'v71-whop-payment-transaction-dryrun',
 ok:false,reason,order_creation_allowed:false,
 automatic_order_sync:false,automatic_retry_allowed:false,
 customer_pii_exposed:false,database_required:false});
const money=c=>({shopMoney:{amount:(c/100).toFixed(2),currencyCode:'USD'}});
export async function v71BuildWhopTransactionCandidate(args={}){
 // Evidence about whether a Whop transaction was processed in sandbox or
 // production must come from the verified Whop provider record, NEVER UI.
 const mode=args?.audit?.provider_environment;
 if(!['sandbox','live'].includes(mode)||
    args?.audit?.provider_environment_verified!==true)
  return deny('whop_provider_payment_environment_unverified');
 if(args?.audit?.payment_identity_verified!==true||
    args?.audit?.metadata_reference_matched!==true||
    args?.audit?.quote_signature_verified!==true||
    !Number.isSafeInteger(args.audit.payment_cents)||
    args.audit.payment_cents<1)
  return deny('whop_settled_payment_evidence_required');
 const order=await v69PrivateOrderIdentityCandidate(args);
 if(!order.ok)return deny('signed_whop_order_identity_candidate_unavailable');
 const total=order.privateOrderInput.lineItems.reduce((sum,line)=>{
  const amount=line.priceSet.shopMoney.amount;
  const [a,b='']=amount.split('.');
  return sum+line.quantity*(Number(a)*100+Number(b.padEnd(2,'0')));
 },0)+Number(args.snapshot.quote.shipping_cents);
 if(!Number.isSafeInteger(total)||total!==args.audit.payment_cents||
    total!==args.snapshot.quote.total_cents)
  return deny('whop_amount_and_shopify_order_total_mismatch');
 // OrderCreateOrderTransactionInput: this represents an existing external
 // SALE, never charges the buyer again. It must not be treated as a provider
 // capture confirmation or as an idempotency key.
 const transaction={kind:'SALE',status:'SUCCESS',
  gateway:'Whop',amountSet:money(total),test:mode==='sandbox'};
 const privateOrderInput={...order.privateOrderInput,
  transactions:[transaction]};
 return {ok:true,privateOrderInput,summary:{
  version:'v71-whop-payment-transaction-dryrun',
  ok:true,reason:'verified_external_payment_accounting_candidate_assembled',
  transaction_count:1,test_transaction:mode==='sandbox',
  order_creation_allowed:false,automatic_retry_allowed:false,
  automatic_order_sync:false,database_required:false,
  customer_pii_exposed:false
 }};
}
export async function v71RedactedWhopTransactionPreview(args){
 const result=await v71BuildWhopTransactionCandidate(args);
 return result.ok?result.summary:result;
}
