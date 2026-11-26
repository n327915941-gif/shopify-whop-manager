// V84 — read-only acceptance gate for a sanitized /schema-check response.
// Never authorizes Shopify order writes, even if schema and scopes are present.
const REQUIRED_OBJECTS=[
 'OrderCreateOrderInput','OrderCreateOrderTransactionInput',
 'OrderCreateLineItemInput','OrderCreateShippingLineInput','DraftOrderInput'
];
export function validateSchemaEvidence(data){
 const issues=[];
 if(!data||typeof data!=='object'||Array.isArray(data))
  return {accepted:false,issues:['invalid_response'],order_creation_allowed:false,automatic_order_sync:false};
 if(data.http_status!==200||data.ok!==true)issues.push('check_failed');
 if(data.version!=='v80-shopify-admin-paid-fields-readiness')
  issues.push('unexpected_version');
 if(data.read_only!==true||data.shopify_order_created!==false||
    data.whop_payment_attempted!==false||data.write_test_required!==false)
  issues.push('read_only_safety_not_proven');
 if(data.all_schema_fields_verified!==true)
  issues.push('schema_not_verified');
 for(const key of REQUIRED_OBJECTS){
  const item=data.schema?.[key];
  if(item?.available!==true||item?.fields_verified!==true||
     !Array.isArray(item?.missing_fields)||item.missing_fields.length!==0)
   issues.push('missing_or_unverified_'+key);
 }
 if(data.scopes?.read_orders!==true||data.scopes?.write_orders!==true)
  issues.push('missing_order_scopes');
 if(data.order_creation_allowed!==false||data.automatic_order_sync!==false)
  issues.push('unsafe_write_flags');
 return {accepted:issues.length===0,issues,
  evidence_scope:'shopify_admin_input_schema_and_scopes_only',
  live_payment_validated:false,order_creation_allowed:false,
  automatic_order_sync:false,manual_order_write_review_required:true};
}
