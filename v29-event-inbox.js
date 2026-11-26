// V29: durable, metadata-only webhook inbox. No payment execution or order writes.
// Requires a separately provisioned Cloudflare D1 database bound as EVENT_INBOX.
// Do not store raw event bodies, customer details, access tokens, or addresses here.
const idPattern=/^[a-zA-Z0-9_-]{1,128}$/;
const valid=v=>typeof v==='string'&&idPattern.test(v);
const hash=async bytes=>{
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
};

/**
 * Insert a verified webhook event once. Call ONLY after signature validation.
 * Returns metadata; never treats an event as proof of paid status.
 * Fail closed on DB errors so Whop can retry instead of silently dropping events.
 */
export async function recordVerifiedEvent(db,{profile,eventId,eventType,rawBytes,receivedAt=Date.now()}={}) {
  if(!db||typeof db.prepare!=='function')
    throw Error('Durable webhook inbox unavailable');
  if(!valid(profile)||!valid(eventId)||typeof eventType!=='string'||
     !/^[a-zA-Z0-9_.-]{1,100}$/.test(eventType)||
     !(rawBytes instanceof Uint8Array)||rawBytes.length===0||rawBytes.length>1048576||
     !Number.isSafeInteger(receivedAt)||receivedAt<=0)
    throw Error('Invalid verified event metadata');
  const digest=await hash(rawBytes);
  // PK(profile,event_id) deduplicates across Worker isolates and restarts.
  const stmt=db.prepare(
    'INSERT INTO webhook_inbox (profile,event_id,event_type,body_sha256,first_seen_ms,status) '+
    "VALUES (?,?,?,?,?,'received') ON CONFLICT(profile,event_id) DO NOTHING"
  );
  const inserted=await stmt.bind(profile,eventId,eventType,digest,receivedAt).run();
  if(!inserted?.success)throw Error('Durable event insert failed');
  const stored=await db.prepare(
    'SELECT event_type,body_sha256,first_seen_ms,status FROM webhook_inbox WHERE profile=? AND event_id=?'
  ).bind(profile,eventId).first();
  if(!stored)throw Error('Durable event verification failed');
  if(stored.body_sha256!==digest||stored.event_type!==eventType)
    throw Error('Webhook event ID reused with different payload');
  return {
    persisted:true,duplicate:inserted.meta?.changes===0,
    status:stored.status,event_id:eventId,
    first_seen_ms:stored.first_seen_ms,
    order_sync:false,automatic_order_sync:false
  };
}

/**
 * Atomic payment claim primitive for a future separately authorized reconciler.
 * It deliberately does not perform order creation or mark anything as paid.
 * Unique(profile,payment_id) prevents duplicate claims when called concurrently.
 */
export async function reservePaymentClaim(db,{profile,paymentId,eventId,receivedAt=Date.now()}={}) {
  if(!db||typeof db.prepare!=='function'||!valid(profile)||
     !valid(paymentId)||!valid(eventId)||!Number.isSafeInteger(receivedAt)||receivedAt<=0)
    throw Error('Invalid payment claim request');
  const result=await db.prepare(
    'INSERT INTO payment_claims (profile,payment_id,source_event_id,first_seen_ms,status) '+
    "VALUES (?,?,?,?,'pending_review') ON CONFLICT(profile,payment_id) DO NOTHING"
  ).bind(profile,paymentId,eventId,receivedAt).run();
  if(!result?.success)throw Error('Payment claim persistence failed');
  return {reserved:result.meta?.changes===1,order_creation_allowed:false};
}
