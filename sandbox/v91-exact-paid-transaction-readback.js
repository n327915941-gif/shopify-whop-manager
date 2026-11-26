// V91: standalone READ-ONLY, exact Shopify order + external transaction audit.
// Requires previously verified Whop Sandbox evidence; no Shopify mutations.
// A PAID order alone does not establish a real payment was received by Whop.
const query='query($id:ID!){node(id:$id){... on Order{id test displayFinancialStatus currencyCode currentTotalPriceSet{shopMoney{amount currencyCode}} payment:metafield(namespace:"whop_sync",key:"payment_id"){value} checkout:metafield(namespace:"whop_sync",key:"checkout_id"){value} transactionsCount{count} transactions(first:10){id kind status gateway test amountSet{shopMoney{amount currencyCode}}}}}}';
export const V91_EXACT_PAID_ORDER_QUERY=query;
const deny=(state)=>({version:'v91-exact-paid-transaction-readback',
 state,verified:false,read_only:true,requires_manual_review:true,
 order_creation_allowed:false,automatic_retry_allowed:false,
 automatic_order_sync:false,customer_pii_exposed:false});
const moneyCents=(v)=>{
 if(v?.currencyCode!=='USD'||typeof v.amount!=='string'||
    !/^\d{1,9}\.\d{2}$/.test(v.amount))return null;
 const [units,decimal]=v.amount.split('.');
 const cents=Number(units)*100+Number(decimal);
 return Number.isSafeInteger(cents)&&cents>0?cents:null;
};
export async function v91VerifyExactPaidTransaction({orderId,paymentId,checkoutId,
 expectedCents,environment,providerVerified,graphql}={}){
 if(!/^gid:\/\/shopify\/Order\/\d{1,20}$/.test(orderId||'')||
    !/^pay_[A-Za-z0-9]{3,100}$/.test(paymentId||'')||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(checkoutId||'')||
    !Number.isSafeInteger(expectedCents)||expectedCents<1||
    environment!=='sandbox'||providerVerified!==true||
    typeof graphql!=='function')return deny('EVIDENCE_MISSING');
 let order;
 try{order=(await graphql(query,{id:orderId}))?.node;}
 catch{return deny('SHOPIFY_READ_UNAVAILABLE');}
 if(!order||order.id!==orderId)return deny('ORDER_UNKNOWN');
 if(order.payment?.value!==paymentId||
    order.checkout?.value!==checkoutId)return deny('IDENTITY_CONFLICT');
 if(order.test!==true||order.displayFinancialStatus!=='PAID')
  return deny('NOT_TEST_PAID');
 if(order.currencyCode!=='USD'||
    moneyCents(order.currentTotalPriceSet?.shopMoney)!==expectedCents)
  return deny('TOTAL_MISMATCH');
 // A truncated transaction list is never proof of exact external settlement.
 // One and only one transaction must exist. No capture/refund duplicates.
 const count=order.transactionsCount?.count;
 if(count!==1||!Array.isArray(order.transactions)||
    order.transactions.length!==1)return deny('TRANSACTIONS_AMBIGUOUS');
 const tx=order.transactions[0];
 if(tx?.kind!=='SALE'||tx.status!=='SUCCESS'||
    tx.gateway!=='Whop'||tx.test!==true||
    moneyCents(tx.amountSet?.shopMoney)!==expectedCents)
   return deny('EXTERNAL_SALE_NOT_VERIFIED');
 return {...deny('EXACT_TEST_ORDER_TRANSACTION_MATCH'),verified:true,
  requires_manual_review:true};
}
