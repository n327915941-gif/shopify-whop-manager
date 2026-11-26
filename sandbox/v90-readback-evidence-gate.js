// V90: Evaluate the isolated Shopify readback-schema response without
// treating field visibility as authorization to create an order.
const TYPES=['Order','OrderTransaction'];
export function assessReadbackSchemaEvidence(value){
 const issues=[];
 if(!value||typeof value!=='object'||Array.isArray(value))
  return denied(['invalid_response']);
 if(value.version!=='v89-order-readback-schema')issues.push('unexpected_version');
 if(value.ok!==true || value.read_only!==true ||
    value.order_creation_allowed!==false ||
    value.automatic_order_sync!==false ||
    value.shopify_order_created!==false ||
    value.whop_payment_attempted!==false)
  issues.push('unsafe_or_unsuccessful_response');
 if(value.read_orders_scope_verified!==true)issues.push('read_orders_missing');
 if(value.all_readback_fields_verified!==true)issues.push('readback_fields_unverified');
 for(const name of TYPES){
  const object=value.schema?.[name];
  if(object?.available!==true||object?.fields_verified!==true||
     !Array.isArray(object?.missing_fields)||
     object.missing_fields.length!==0)
    issues.push(name+'_missing_fields');
 }
 return issues.length?denied(issues):{
  version:'v90-readback-schema-evidence-gate',
  accepted:true,issues:[],read_only:true,
  live_order_readback_verified:false,
  order_creation_allowed:false,automatic_order_sync:false,
  automatic_retry_allowed:false
 };
}
function denied(issues){
 return {version:'v90-readback-schema-evidence-gate',
  accepted:false,issues,read_only:true,
  live_order_readback_verified:false,
  order_creation_allowed:false,automatic_order_sync:false,
  automatic_retry_allowed:false};
}
