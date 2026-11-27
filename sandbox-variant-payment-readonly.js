// Existing Sandbox API delegates to shared read-only evidence checks.
import {inspectCheckoutVariantPayment} from './checkout-variant-payment-evidence.js';
export function inspectSandboxVariantPayment(args){
  return inspectCheckoutVariantPayment({...args,environment:'sandbox'});
}
