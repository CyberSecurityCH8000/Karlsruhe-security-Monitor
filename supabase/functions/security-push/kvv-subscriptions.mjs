import {loadKvvSnapshot, planKvvChanges} from './kvv-events.mjs';

const TABLE = 'kvv_push_subscriptions';
const result = (body, status = 200) => ({body, status});
const unavailable = () => result({error: 'KVV preparation unavailable; previous state retained'}, 503);
const conflict = () => result({error: 'KVV preparation changed; retry with current subscription'}, 409);

// Storage preparation only. A future explicit activation is required before any
// dispatch; this module has no send function and cannot enable a subscription.
export async function handleKvvSubscription(body, {db, parseSub, loadSnapshot = loadKvvSnapshot,
    now = Date.now(), newRevision = () => crypto.randomUUID()} = {}) {
  if (!['subscribe-kvv', 'unsubscribe-kvv'].includes(body?.action))
    return result({error: 'Unknown KVV action'}, 400);
  const sub = parseSub(body.subscription);
  if (!sub) return result({error: 'Invalid subscription'}, 400);
  const removing = body.action === 'unsubscribe-kvv';
  const scope = body.scope ?? 'waldstadt';
  if (!removing && !['waldstadt', 'alle'].includes(scope)) return result({error: 'Invalid KVV scope'}, 400);
  if (!removing && body.acceptPendingDelivery !== true)
    return result({error: 'KVV delivery is not enabled; explicit preparation consent required',
      subscribed: false, deliveryEnabled: false}, 409);
  try {
    const table = () => db.from(TABLE);
    const previous = await table().select('auth_secret,p256dh,scope,revision,enabled').eq('endpoint', sub.endpoint).maybeSingle();
    if (previous.error) return unavailable();
    const old = previous.data;
    if (old && (old.auth_secret !== sub.auth_secret || old.p256dh !== sub.p256dh))
      return result({error: 'Invalid subscription'}, 403);
    if (removing) {
      if (!old) return result({subscribed: false, prepared: false, deliveryEnabled: false});
      const deleted = await table().delete().eq('endpoint', sub.endpoint).eq('auth_secret', sub.auth_secret)
        .eq('p256dh', sub.p256dh).eq('revision', old.revision).select('revision');
      if (deleted.error) return unavailable();
      return deleted.data?.length === 1 ? result({subscribed: false, prepared: false, deliveryEnabled: false}) : conflict();
    }
    if (old?.enabled) return conflict(); // Never downgrade a future active subscription silently.
    const prepared = () => result({subscribed: false, prepared: true, deliveryEnabled: false, scope});
    // Repeated same-scope requests MUST NOT reset pending-event history.
    if (old && old.scope === scope) return prepared();
    const snapshot = await loadSnapshot(undefined, now);
    const baseline = planKvvChanges(snapshot, null, scope, now).initialBaseline;
    const time = new Date(now).toISOString();
    const values = {scope, baseline, revision: newRevision(), updated_at: time, enabled: false};
    if (old) {
      const changed = await table().update(values).eq('endpoint', sub.endpoint).eq('auth_secret', sub.auth_secret)
        .eq('p256dh', sub.p256dh).eq('revision', old.revision).select('revision');
      if (changed.error) return unavailable();
      return changed.data?.length === 1 ? prepared() : conflict();
    }
    // A racing insert must never overwrite another owner's keys or baseline.
    const added = await table().insert({...sub, ...values, created_at: time});
    if (added.error?.code === '23505') return conflict();
    return added.error ? unavailable() : prepared();
  } catch {
    return unavailable(); // No endpoint, auth key, DB or response detail in errors/logs.
  }
}
