// V88: fail-closed protection for a Shopify shop that may become production.
// Pure offline review. No tokens, network, mutations, or deployment.
const TARGET='jxm0cd-e8.myshopify.com';
export function assessFutureProductionShop({domain,operation,environment,explicitTestShopVerified=false}={}){
 const normalized=typeof domain==='string'?domain.trim().toLowerCase():'';
 const allowedOperation=operation==='SCHEMA_READ'||operation==='ORDER_READ';
 const readOnly=allowedOperation&&environment==='isolated_readonly';
 const matchingShop=normalized===TARGET;
 const reasons=[];
 if(!matchingShop)reasons.push('unexpected_shop_domain');
 if(!allowedOperation)reasons.push('operation_not_read_only');
 if(environment!=='isolated_readonly')reasons.push('isolation_not_verified');
 const allowRead=matchingShop&&readOnly;
 return {
  version:'v88-future-production-shop-safety',
  store:TARGET,
  future_production_risk:true,
  read_only_access_allowed:allowRead,
  // Even a documented test shop is not authority for a write:
  dedicated_test_shop_verified:explicitTestShopVerified===true,
  reasons,
  requires_separate_approval_for_test_order:true,
  order_creation_allowed:false,
  automatic_order_sync:false,
  automatic_retry_allowed:false,
  mutation_allowed:false
 };
}
