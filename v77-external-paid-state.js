// V77: strictly offline Shopify paid-state OrderCreate input preview.
// Uses ONLY a verified Whop external SALE record from V71. This does not
// perform an order mutation; neither PAID nor test flags permit auto-create.
import {v71BuildWhopTransactionCandidate} from './v71-whop-transaction-dryrun.js';
const deny=reason=>({version:'v77-verified-external-paid-state',
 ok:false,reason,order_creation_allowed:false,
 automatic_retry_allowed:false,automatic_order_sync:false,
 customer_pii_exposed:false,database_required:false});
export async function v77BuildPrivatePaidOrderPreview(args={}){
 const result=await v71BuildWhopTransactionCandidate(args);
 if(!result.ok)return deny('verified_whop_external_sale_candidate_missing');
 const tx=result.privateOrderInput.transactions;
 const expectedCents=args?.audit?.payment_cents;
 if(!Array.isArray(tx)||tx.length!==1||
    tx[0]?.kind!=='SALE'||tx[0]?.status!=='SUCCESS'||
    tx[0]?.gateway!=='Whop'||
    !Number.isSafeInteger(expectedCents)||expectedCents<1||
    tx[0]?.amountSet?.shopMoney?.currencyCode!=='USD'||
    tx[0]?.amountSet?.shopMoney?.amount!==(expectedCents/100).toFixed(2))
  return deny('external_sale_transaction_not_exactly_verified');
 const sandbox=args.audit.provider_environment==='sandbox';
 if(!['sandbox','live'].includes(args.audit.provider_environment)||
    args.audit.provider_environment_verified!==true||
    tx[0].test!==sandbox)
  return deny('external_payment_provider_mode_mismatch');
 const order={...result.privateOrderInput,
   financialStatus:'PAID',
   test:sandbox};
 return {ok:true,privateOrderInput:order,summary:{
   version:'v77-verified-external-paid-state',ok:true,
   reason:'paid_state_preview_only_external_whop_sale_verified',
   financial_status_preview:'PAID',
   sandbox_preview:sandbox,external_transaction_count:1,
   buyer_pii_exposed:false,customer_pii_exposed:false,
   order_creation_allowed:false,automatic_retry_allowed:false,
   automatic_order_sync:false,database_required:false
 }};
}
export async function v77RedactedPaidOrderPreview(args={}){
 const result=await v77BuildPrivatePaidOrderPreview(args);
 return result.ok?result.summary:result;
}
