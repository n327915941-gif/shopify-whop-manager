// V42: no Whop Elements trial until the full Shopify checkout snapshot is
// encrypted and atomically persisted as a Shopify-native Shop metafield.
// This function is used only behind TWO existing opt-ins + a new write opt-in.
// It does not place orders, create payments or call a payment capture API.
import {v38IssueQuoteProof,v38VerifyQuoteProof} from './v38-shopify-quote-proof.js';
import {v41SealSnapshot,v41WriteShopifySnapshot} from './v41-shopify-snapshot.js';
const fail=reason=>({persisted:false,reason,order_creation_allowed:false});
export async function v42PersistVerifiedCheckout({
  signingSecret,proof,storeId,store,whopProfileId,whopAccountId,
  whopProductId,planId,cart,form,quote,now=Date.now(),requestFetch=fetch
}){
 try{
  if(typeof signingSecret!=='string'||signingSecret.length<32||
    !store?.enabled||!store?.domain||!store.client_id||!store.client_secret||
    !proof?.reference||!proof?.checkout_id)
    return fail('checkout_configuration_unavailable');
  const checked=await v38VerifyQuoteProof({
    secret:signingSecret,reference:proof.reference,now,
    storeId,planId,expectedCents:quote?.total_cents
  });
  if(!checked.verified||checked.checkout_id!==proof.checkout_id||
    checked.account_id!==whopAccountId||
    checked.product_id!==whopProductId||
    checked.whop_profile!==whopProfileId||
    checked.expires_at!==proof.expires_at)
    return fail('signed_quote_proof_invalid');
  // Reissue with the identical checkout ID and issued_at. A changed cart,
  // delivery address, shipping rate, code or total produces a distinct HMAC.
  // This avoids treating a valid signature as proof of unrelated form details.
  const recomputed=await v38IssueQuoteProof({
    secret:signingSecret,storeId,whopProfileId,whopAccountId,
    whopProductId,planId,cart,form,quote,
    now:proof.expires_at-900000,id:proof.checkout_id
  });
  if(recomputed.reference!==proof.reference||
    checked.cart_digest!==recomputed.cart_digest||
    checked.details_digest!==recomputed.details_digest)
    return fail('signed_quote_snapshot_digest_mismatch');
  const auth=await requestFetch('https://'+store.domain+'/admin/oauth/access_token',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({grant_type:'client_credentials',
      client_id:store.client_id,client_secret:store.client_secret})
  });
  if(!auth.ok)return fail('shopify_admin_auth_failed');
  const accessToken=(await auth.json()).access_token;
  if(typeof accessToken!=='string'||!accessToken)return fail('shopify_admin_auth_failed');
  const shopResp=await requestFetch('https://'+store.domain+'/admin/api/2026-10/graphql.json',{
    method:'POST',redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{'Content-Type':'application/json','X-Shopify-Access-Token':accessToken},
    body:JSON.stringify({query:'query { shop { id } }'})
  });
  if(!shopResp.ok)return fail('shopify_owner_lookup_failed');
  const shopData=await shopResp.json();
  if(shopData.errors?.length||
     !/^gid:\/\/shopify\/Shop\/\d{1,20}$/.test(shopData.data?.shop?.id||''))
    return fail('shopify_owner_lookup_failed');
  const shopId=shopData.data.shop.id;
  const snapshot={
    checkout_id:proof.checkout_id,store_id:storeId,
    issued_at:proof.expires_at-900000,expires_at:proof.expires_at,
    reference:proof.reference,
    cart,form,quote
  };
  const record=await v41SealSnapshot({
    secret:signingSecret,shopId,snapshot,now
  });
  const result=await v41WriteShopifySnapshot({
    shop:store.domain,accessToken,shopId,record,requestFetch
  });
  if(!result.written)return fail(result.reason);
  return {persisted:true,reason:'shopify_encrypted_snapshot_cas_created',
    checkout_id:proof.checkout_id,expires_at:proof.expires_at,
    namespace:record.namespace,
    encrypted_pii_only:true,order_creation_allowed:false,
    automatic_order_sync:false,database_required:false};
 }catch {
  return fail('shopify_checkout_snapshot_unavailable');
 }
}
