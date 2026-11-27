// Server-only settlement for an already submitted Production checkout.
// The receipt must be independently re-read at Whop before any Shopify order.
import {admitProductionVariantReceipt} from './sandbox-variant-receipt-ledger.js';
import {createProductionShopifyOrder} from './sandbox-shopify-order-execute.js';
export async function settleProductionCheckout(args,fetcher=fetch){
  const receipt=await admitProductionVariantReceipt(args,fetcher);
  if(!receipt.ok)return {ok:false,stage:'receipt',reason:receipt.reason,shopify_order_created:false,automatic_retry_allowed:false};
  const order=await createProductionShopifyOrder(args,fetcher);
  return {...order,stage:'order',receipt_recorded:true};
}
