// V85: zero-write review gate. This module deliberately has no I/O.
// It joins read-only schema inspection with read-only order preflight.
// Neither a schema match nor a bounded search proves order absence.
// Never call orderCreate or enable automatic retry based on this result.
import {validateSchemaEvidence} from './v84-schema-evidence-gate.js';

export function reviewOrderSyncEvidence(schemaResponse,preflightResponse){
 const schema=validateSchemaEvidence(schemaResponse);
 const issues=[...schema.issues.map(issue=>'schema_'+issue)];
 const state=preflightResponse?.state;
 if(!preflightResponse||typeof preflightResponse!=='object'||
    Array.isArray(preflightResponse)){
  issues.push('preflight_missing');
 }else{
  if(preflightResponse.read_only!==true ||
     preflightResponse.order_creation_allowed!==false ||
     preflightResponse.automatic_retry_allowed!==false ||
     preflightResponse.automatic_order_sync!==false ||
     preflightResponse.manual_review_required!==true)
   issues.push('preflight_safety_flags_invalid');
  if(preflightResponse.version!=='v78-order-create-zero-write-preflight')
   issues.push('preflight_version_unexpected');
  if(state==='STAGING_CANDIDATE'){
   if(preflightResponse.verified!==true ||
      preflightResponse.independently_verified_payment!==true ||
      preflightResponse.search_exhaustive!==false)
    issues.push('staging_candidate_evidence_incomplete');
  }else{
   issues.push('preflight_not_staging_candidate');
  }
 }
 const reviewReady=schema.accepted && issues.length===0;
 return {
  version:'v85-manual-order-sync-review',
  status:reviewReady?'MANUAL_REVIEW_ONLY':'BLOCKED',
  reasons:issues,
  schema_fields_confirmed:schema.accepted,
  bounded_search_does_not_prove_absence:true,
  requires_live_provider_payment_verification:true,
  requires_independent_order_reconciliation:true,
  requires_manual_approval_for_any_write:true,
  order_creation_allowed:false,
  automatic_order_sync:false,
  automatic_retry_allowed:false,
  read_only:true
 };
}
