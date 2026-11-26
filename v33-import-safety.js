// V33: evaluate post-create Shopify state without retrying an uncertain order write.
// This module performs no I/O. Shopify metafieldsSet uses compareDigest CAS.
const scaleFor={USD:2,EUR:2,GBP:2,CAD:2,AUD:2,JPY:0};
function minor(value,currency) {
  const scale=scaleFor[currency];
  if(scale===undefined||typeof value!=='string'||!/^(0|[1-9]\d{0,11})(?:\.\d{1,3})?$/.test(value))return null;
  const [whole,fract='']=value.split('.');
  if(fract.length>scale)return null;
  return BigInt(whole)*10n**BigInt(scale)+BigInt(fract.padEnd(scale,'0')||'0');
}
export function assessCreatedOrder(order,expectedAmount,currency) {
  if(!order||typeof order.id!=='string'||!/^gid:\/\/shopify\/Order\/\d+$/.test(order.id))
    return {confirmed:false,amount_match:false,manual_reconciliation_required:true};
  const paid=order.totalPriceSet?.shopMoney;
  const amount_match=paid?.currencyCode===currency &&
    minor(paid?.amount,currency)!==null &&
    minor(paid.amount,currency)===minor(expectedAmount,currency);
  return {
    confirmed:true,order_id:order.id,order_name:typeof order.name==='string'?order.name:null,
    amount_match,
    manual_reconciliation_required:!amount_match
  };
}
export function assessFinalLock(mutation,expectedOrderId) {
  const payload=mutation?.metafieldsSet;
  const fields=payload?.metafields;
  const finalized=Array.isArray(fields)&&fields.length===1 &&
    fields[0]?.value===expectedOrderId &&
    Array.isArray(payload.userErrors)&&payload.userErrors.length===0;
  return {lock_finalized:finalized,manual_reconciliation_required:!finalized,
    retry_automatically:false};
}
