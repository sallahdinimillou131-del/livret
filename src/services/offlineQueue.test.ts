import assert from 'node:assert/strict';
import {
  OfflineMutationQueue,
  createInMemoryQueueStorage,
  summarizeQueue,
  type EnqueueMutationInput,
} from './offlineQueue';

function sampleInput(overrides: Partial<EnqueueMutationInput> = {}): EnqueueMutationInput {
  return {
    idempotencyKey: 'idem_1',
    storeId: 'store_a',
    ownerUid: 'owner_a',
    actor: 'Alice',
    collectionName: 'dailySummaries',
    docId: 'sale_1',
    isUpdate: false,
    data: { kind: 'sale', date: '2026-12-27', totalAmount: 120 },
    audit: { entityType: 'sale', summary: 'Daily sale' },
    ...overrides,
  };
}

async function main() {
  const storage = createInMemoryQueueStorage();
  const q1 = new OfflineMutationQueue(storage);

  // 1. Idempotency deduplication
  const a = await q1.enqueue(sampleInput({ idempotencyKey: 'k1', docId: 'sale_1' }), 1000);
  const dup = await q1.enqueue(sampleInput({ idempotencyKey: 'k1', docId: 'sale_1' }), 1001);
  assert.equal(a.id, dup.id);
  assert.equal((await q1.list('owner_a')).length, 1, 'Duplicate idempotencyKey must not enqueue twice');

  // 2. Owner isolation
  await q1.enqueue(sampleInput({ idempotencyKey: 'k2', ownerUid: 'owner_b', storeId: 'store_b', docId: 'sale_b' }), 1002);
  assert.equal((await q1.list('owner_a')).length, 1);
  assert.equal((await q1.list('owner_b')).length, 1);

  // 3. Persistence across simulated app restart
  const q2 = new OfflineMutationQueue(storage);
  assert.equal((await q2.list('owner_a')).length, 1, 'Queue must survive instance recreation');

  // 4. Transient failure enters failed state with backoff and skips retry until elapsed
  const failRes = await q2.flush('owner_a', async () => ({ outcome: 'failed', error: 'Network down' }), {
    nowMs: 2000,
  });
  assert.equal(failRes.failedCount, 1);
  assert.equal(failRes.remaining[0].status, 'failed');
  assert.ok(failRes.remaining[0].nextRetryAt > 2000, 'Retry backoff must be scheduled in future');

  const skipped = await q2.flush('owner_a', async () => ({ outcome: 'synced' }), { nowMs: 2500 });
  assert.equal(skipped.syncedCount, 0, 'Must respect retry backoff when forceRetry is false');

  // 5. forceRetry replays successfully and removes synced mutation
  const synced = await q2.flush('owner_a', async () => ({ outcome: 'synced' }), {
    forceRetry: true,
    nowMs: 2600,
  });
  assert.equal(synced.syncedCount, 1);
  assert.equal(synced.remaining.length, 0);
  assert.equal((await q2.list('owner_b')).length, 1, 'Flushing owner_a must never touch owner_b');

  // 6. Conflict state never silently overwrites or auto-retries
  await q2.enqueue(sampleInput({ idempotencyKey: 'k3', docId: 'sale_conflict', isUpdate: true }), 3000);
  const confRes = await q2.flush(
    'owner_a',
    async () => ({ outcome: 'conflict', error: 'Updated on another device' }),
    { nowMs: 3100 }
  );
  assert.equal(confRes.conflictCount, 1);
  assert.equal(confRes.remaining[0].status, 'conflict');
  const retryConflict = await q2.flush('owner_a', async () => ({ outcome: 'synced' }), {
    forceRetry: true,
    nowMs: 999999,
  });
  assert.equal(retryConflict.syncedCount, 0, 'Conflict items must require manual resolution');
  assert.equal(summarizeQueue(retryConflict.remaining).conflict, 1);

  // 7. Discard & clearOwner
  const discarded = await q2.discard(confRes.remaining[0].id, 'owner_a');
  assert.equal(discarded, true);
  assert.equal((await q2.list('owner_a')).length, 0);
  await q2.clearOwner('owner_b');
  assert.equal((await q2.list('owner_b')).length, 0);

  // 8. Stuck syncing recovery
  await q2.enqueue(sampleInput({ idempotencyKey: 'k4', docId: 'sale_stuck' }), 4000);
  // Manually simulate tab crash mid-sync by marking syncing inside storage
  const raw = await storage.readAll();
  raw[0].status = 'syncing';
  await storage.writeAll(raw);
  const recovered = await q2.recoverStuckSyncingItems('owner_a');
  assert.equal(recovered, 1);
  assert.equal((await q2.list('owner_a'))[0].status, 'pending');

  // 9. Permission denied (auth_blocked) pauses flush immediately & preserves queued records as pending
  await q2.enqueue(sampleInput({ idempotencyKey: 'k5', docId: 'sale_auth_1' }), 5000);
  await q2.enqueue(sampleInput({ idempotencyKey: 'k6', docId: 'sale_auth_2' }), 5001);
  let calls = 0;
  const authRes = await q2.flush(
    'owner_a',
    async () => {
      calls += 1;
      return { outcome: 'auth_blocked', error: 'permission-denied' };
    },
    { nowMs: 5100 }
  );
  assert.equal(authRes.authBlocked, true, 'Must signal authBlocked when access is denied');
  assert.equal(calls, 1, 'Must stop flushing immediately after first auth_blocked error');
  assert.equal(authRes.remaining.length, 3, 'Queued items (k4, k5, k6) must remain safely preserved');
  assert.equal(
    authRes.remaining.every((item) => item.status === 'pending'),
    true,
    'auth_blocked items must remain pending without burning backoff'
  );

  // 10. Storage write failures must propagate explicitly instead of being silently swallowed
  const failingStorage = {
    async readAll() {
      return [];
    },
    async writeAll() {
      throw new Error('QuotaExceededError: Storage full');
    },
  };
  const qFail = new OfflineMutationQueue(failingStorage);
  await assert.rejects(
    () => qFail.enqueue(sampleInput({ idempotencyKey: 'k_fail', docId: 'sale_fail' }), 6000),
    /QuotaExceededError/,
    'Enqueue must reject when storage cannot persist the mutation'
  );

  // 11. Same idempotencyKey across different owners stays isolated
  const sharedStorage = createInMemoryQueueStorage();
  const qIso = new OfflineMutationQueue(sharedStorage);
  await qIso.enqueue(sampleInput({ idempotencyKey: 'shared_key', ownerUid: 'owner_x', storeId: 'store_x', docId: 'doc_x' }), 7000);
  await qIso.enqueue(sampleInput({ idempotencyKey: 'shared_key', ownerUid: 'owner_y', storeId: 'store_y', docId: 'doc_y' }), 7001);
  assert.equal((await qIso.list('owner_x')).length, 1);
  assert.equal((await qIso.list('owner_y')).length, 1);

  // 12. Reloading after auth_blocked preserves exact insertion order and all items
  const qReloaded = new OfflineMutationQueue(storage);
  const preserved = await qReloaded.list('owner_a');
  assert.deepEqual(
    preserved.map((item) => item.idempotencyKey),
    ['k4', 'k5', 'k6'],
    'Preserved pending items must maintain deterministic insertion order across restarts'
  );

  console.log('ALL OFFLINE QUEUE RELIABILITY TESTS PASSED (12/12)');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
