// V86 — zero-write isolated Shopify TEST order preflight.
// This is ONLY a structural offline gate. It does not authenticate, issue
// a Shopify mutation, record a durable one-shot lock, or grant write access.
const DENY=(reason)=>({
 version:'v86-isolated-test-order-plan',ready:false,reason,
 requires_manual_execution:true,requires_dedicated_test_shop:true,
 real_order_created:false,order_creation_allowed:false,
 automatic_order_sync:false,automatic_retry_allowed:false,
 read_only:true
});
const keys=['financialStatus','test','lineItems','transactions'];
export function v86AssessTestOrderPlan({schemaEvidence,payload,shop}={}){
 if(!schemaEvidence||schemaEvidence.http_status!==200||
    schemaEvidence.ok!==true||schemaEvidence.read_only!==true||
    schemaEvidence.all_schema_fields_verified!==true||
    schemaEvidence.order_creation_allowed!==false||
    schemaEvidence.automatic_order_sync!==false||
    schemaEvidence.scopes?.read_orders!==true||
    schemaEvidence.scopes?.write_orders!==true||
    schemaEvidence.schema?.OrderCreateOrderInput?.fields_verified!==true)
  return DENY('shopify_schema_evidence_missing');
 // A specific, dedicated, owner-approved test shop is required;
 // do not infer safety from a production shop's write_orders scope.
 if(shop?.dedicated_test_shop!==true ||
    !/^[a-z0-9-]+\.myshopify\.com$/.test(shop?.domain||''))
  return DENY('dedicated_test_shop_not_verified');
 if(!payload||typeof payload!=='object'||Array.isArray(payload)||
    keys.some(k=>!Object.hasOwn(payload,k)))
  return DENY('test_payload_missing_fields');
 if(payload.test!==true || payload.financialStatus!=='PENDING')
  return DENY('test_order_must_not_be_marked_paid');
 if(!Array.isArray(payload.lineItems)||payload.lineItems.length!==1||
    payload.lineItems[0]?.quantity!==1)
  return DENY('single_synthetic_line_required');
 // No external financial transaction or Whop payment may be forged for
 // Shopify compatibility testing.
 if(!Array.isArray(payload.transactions)||payload.transactions.length!==0)
  return DENY('external_transaction_not_allowed');
 if(payload.metafields!==undefined||payload.shippingAddress!==undefined||
    payload.billingAddress!==undefined||payload.customerId!==undefined||
    payload.email!==undefined||payload.phone!==undefined)
  return DENY('customer_or_payment_markers_not_allowed');
 return {version:'v86-isolated-test-order-plan',ready:true,
  reason:'offline_structural_check_only',
  requires_manual_execution:true,requires_dedicated_test_shop:true,
  live_ordercreate_compatibility_verified:false,
  idempotency_proven:false,real_order_created:false,
  order_creation_allowed:false,automatic_order_sync:false,
  automatic_retry_allowed:false,read_only:true
 };
}
