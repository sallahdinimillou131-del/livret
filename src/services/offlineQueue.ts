import type { AuditEntityType } from '../types/store';

export type OfflineQueueStatus = 'pending' | 'syncing' | 'failed' | 'conflict';

export type OfflineQueueCollection =
  | 'dailySummaries'
  | 'returns'
  | 'purchases'
  | 'supplierPayments'
  | 'expenses'
  | 'cashMovements';

export interface OfflineQueuedMutation {
  id: string;
  idempotencyKey: string;
  storeId: string;
  ownerUid: string;
  actor: string;
  collectionName: OfflineQueueCollection;
  docId: string;
  isUpdate: boolean;
  expectedUpdatedAt?: string;
  data: Record<string, unknown>;
  audit: {
    entityType: AuditEntityType;
    summary: string;
    before?: string;
    after?: string;
    reason?: string;
  };
  status: OfflineQueueStatus;
  attempts: number;
  createdAt: string;
  updatedAt: string;
  nextRetryAt: number;
  lastError?: string;
}

export interface OfflineQueueSummary {
  total: number;
  pending: number;
  syncing: number;
  failed: number;
  conflict: number;
}

export interface OfflineQueueStorageAdapter {
  readAll(): Promise<OfflineQueuedMutation[]>;
  writeAll(items: OfflineQueuedMutation[]): Promise<void>;
}

const DB_NAME = 'livret_offline_queue_v1';
const STORE_NAME = 'mutations';
const KEY_NAME = 'queue';
const MAX_BACKOFF_MS = 60_000;
const BASE_BACKOFF_MS = 2_000;

export function computeRetryBackoffMs(attempts: number): number {
  const safeAttempts = Math.max(0, Math.min(attempts, 6));
  return Math.min(MAX_BACKOFF_MS, BASE_BACKOFF_MS * Math.pow(2, safeAttempts));
}

export function summarizeQueue(
  items: readonly OfflineQueuedMutation[]
): OfflineQueueSummary {
  const summary: OfflineQueueSummary = {
    total: items.length,
    pending: 0,
    syncing: 0,
    failed: 0,
    conflict: 0,
  };
  for (const item of items) {
    if (item.status === 'pending') summary.pending += 1;
    else if (item.status === 'syncing') summary.syncing += 1;
    else if (item.status === 'failed') summary.failed += 1;
    else if (item.status === 'conflict') summary.conflict += 1;
  }
  return summary;
}

/**
 * Browser IndexedDB adapter with safe localStorage fallback when IndexedDB is unavailable.
 */
function createBrowserQueueStorage(): OfflineQueueStorageAdapter {
  const openDb = (): Promise<IDBDatabase> =>
    new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const database = req.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
    });

  const fallbackKey = `${DB_NAME}_fallback`;

  const mergeQueues = (
    primary: OfflineQueuedMutation[],
    secondary: OfflineQueuedMutation[]
  ): OfflineQueuedMutation[] => {
    const byKey = new Map<string, OfflineQueuedMutation>();
    for (const item of [...primary, ...secondary]) {
      const k = `${item.ownerUid}::${item.idempotencyKey}`;
      const existing = byKey.get(k);
      if (!existing || item.updatedAt > existing.updatedAt) {
        byKey.set(k, item);
      }
    }
    return Array.from(byKey.values());
  };

  return {
    async readAll(): Promise<OfflineQueuedMutation[]> {
      let idbItems: OfflineQueuedMutation[] = [];
      let fallbackItems: OfflineQueuedMutation[] = [];

      if (typeof indexedDB !== 'undefined') {
        try {
          const database = await openDb();
          try {
            idbItems = await new Promise<OfflineQueuedMutation[]>((resolve, reject) => {
              const tx = database.transaction(STORE_NAME, 'readonly');
              const store = tx.objectStore(STORE_NAME);
              const req = store.get(KEY_NAME);
              req.onsuccess = () => {
                const raw = req.result;
                resolve(Array.isArray(raw) ? (raw as OfflineQueuedMutation[]) : []);
              };
              req.onerror = () => reject(req.error ?? new Error('IndexedDB read failed'));
            });
          } finally {
            database.close();
          }
        } catch {
          // Fall through to localStorage fallback
        }
      }
      try {
        const raw = window.localStorage.getItem(fallbackKey);
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) {
          fallbackItems = parsed as OfflineQueuedMutation[];
        }
      } catch {
        // Ignore unavailable localStorage
      }
      if (idbItems.length === 0) return fallbackItems;
      if (fallbackItems.length === 0) return idbItems;
      return mergeQueues(idbItems, fallbackItems);
    },

    async writeAll(items: OfflineQueuedMutation[]): Promise<void> {
      let idbError: unknown = null;
      if (typeof indexedDB !== 'undefined') {
        try {
          const database = await openDb();
          try {
            await new Promise<void>((resolve, reject) => {
              const tx = database.transaction(STORE_NAME, 'readwrite');
              const store = tx.objectStore(STORE_NAME);
              const req = store.put(items, KEY_NAME);
              req.onsuccess = () => resolve();
              req.onerror = () => reject(req.error ?? new Error('IndexedDB write failed'));
            });
            try {
              window.localStorage.removeItem(fallbackKey);
            } catch {
              // Ignore fallback cleanup error
            }
            return;
          } finally {
            database.close();
          }
        } catch (err) {
          idbError = err;
        }
      }
      try {
        window.localStorage.setItem(fallbackKey, JSON.stringify(items));
      } catch (lsErr) {
        throw new Error(
          `Offline storage unavailable: ${
            idbError instanceof Error ? idbError.message : lsErr instanceof Error ? lsErr.message : 'quota exceeded'
          }`
        );
      }
    },
  };
}

export function createInMemoryQueueStorage(): OfflineQueueStorageAdapter {
  let snapshot: OfflineQueuedMutation[] = [];
  return {
    async readAll(): Promise<OfflineQueuedMutation[]> {
      return structuredClone(snapshot);
    },
    async writeAll(items: OfflineQueuedMutation[]): Promise<void> {
      snapshot = structuredClone(items);
    },
  };
}

export interface EnqueueMutationInput {
  idempotencyKey: string;
  storeId: string;
  ownerUid: string;
  actor: string;
  collectionName: OfflineQueueCollection;
  docId: string;
  isUpdate: boolean;
  expectedUpdatedAt?: string;
  data: Record<string, unknown>;
  audit: OfflineQueuedMutation['audit'];
}

export interface FlushResult {
  syncedCount: number;
  failedCount: number;
  conflictCount: number;
  authBlocked: boolean;
  remaining: OfflineQueuedMutation[];
}

export type QueueExecutorResult =
  | { outcome: 'synced' }
  | { outcome: 'conflict'; error: string }
  | { outcome: 'auth_blocked'; error: string }
  | { outcome: 'failed'; error: string };

export class OfflineMutationQueue {
  private readonly storage: OfflineQueueStorageAdapter;
  private flushing = false;
  private serial: Promise<unknown> = Promise.resolve();

  constructor(storage: OfflineQueueStorageAdapter = createBrowserQueueStorage()) {
    this.storage = storage;
  }

  private runSerialized<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.serial.then(fn, fn);
    this.serial = next.catch(() => undefined);
    return next;
  }

  async list(ownerUid?: string): Promise<OfflineQueuedMutation[]> {
    const all = await this.storage.readAll();
    const filtered = ownerUid ? all.filter((m) => m.ownerUid === ownerUid) : all;
    return filtered.sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0));
  }

  async enqueue(input: EnqueueMutationInput, nowMs = Date.now()): Promise<OfflineQueuedMutation> {
    return this.runSerialized(async () => {
      const all = await this.storage.readAll();
      // Idempotency guarantee: never queue the same key twice for the same owner.
      const existing = all.find(
        (m) => m.ownerUid === input.ownerUid && m.idempotencyKey === input.idempotencyKey
      );
      if (existing) {
        return existing;
      }
      const iso = new Date(nowMs).toISOString();
      const item: OfflineQueuedMutation = {
        id: `oq_${input.idempotencyKey.slice(0, 64)}`,
        idempotencyKey: input.idempotencyKey,
        storeId: input.storeId,
        ownerUid: input.ownerUid,
        actor: input.actor,
        collectionName: input.collectionName,
        docId: input.docId,
        isUpdate: input.isUpdate,
        expectedUpdatedAt: input.expectedUpdatedAt,
        data: structuredClone(input.data),
        audit: { ...input.audit },
        status: 'pending',
        attempts: 0,
        createdAt: iso,
        updatedAt: iso,
        nextRetryAt: 0,
      };
      all.push(item);
      await this.storage.writeAll(all);
      return item;
    });
  }

  /**
   * Moves any entries left in `syncing` after a tab crash or reload safely back to `pending`.
   */
  async recoverStuckSyncingItems(ownerUid?: string): Promise<number> {
    return this.runSerialized(async () => {
      const all = await this.storage.readAll();
      let recovered = 0;
      const nowIso = new Date().toISOString();
      const next = all.map((item) => {
        if (item.status === 'syncing' && (!ownerUid || item.ownerUid === ownerUid)) {
          recovered += 1;
          return { ...item, status: 'pending' as const, updatedAt: nowIso };
        }
        return item;
      });
      if (recovered > 0) {
        await this.storage.writeAll(next);
      }
      return recovered;
    });
  }

  async discard(id: string, ownerUid: string): Promise<boolean> {
    return this.runSerialized(async () => {
      const all = await this.storage.readAll();
      const next = all.filter((m) => !(m.id === id && m.ownerUid === ownerUid));
      if (next.length === all.length) return false;
      await this.storage.writeAll(next);
      return true;
    });
  }

  async clearOwner(ownerUid: string): Promise<void> {
    return this.runSerialized(async () => {
      const all = await this.storage.readAll();
      const next = all.filter((m) => m.ownerUid !== ownerUid);
      await this.storage.writeAll(next);
    });
  }

  async flush(
    ownerUid: string,
    executor: (item: OfflineQueuedMutation) => Promise<QueueExecutorResult>,
    options?: { forceRetry?: boolean; nowMs?: number }
  ): Promise<FlushResult> {
    if (this.flushing) {
      const remaining = await this.list(ownerUid);
      return { syncedCount: 0, failedCount: 0, conflictCount: 0, authBlocked: false, remaining };
    }
    this.flushing = true;
    const nowMs = options?.nowMs ?? Date.now();
    let syncedCount = 0;
    let failedCount = 0;
    let conflictCount = 0;
    let authBlocked = false;

    try {
      const candidates = await this.list(ownerUid);
      for (const candidate of candidates) {
        if (candidate.status === 'conflict') continue;
        if (!options?.forceRetry && candidate.status === 'failed' && candidate.nextRetryAt > nowMs) {
          continue;
        }

        // Mark syncing persistently before calling remote write
        await this.runSerialized(async () => {
          const all = await this.storage.readAll();
          const idx = all.findIndex((m) => m.id === candidate.id && m.ownerUid === ownerUid);
          if (idx === -1) return;
          all[idx] = {
            ...all[idx],
            status: 'syncing',
            updatedAt: new Date(nowMs).toISOString(),
          };
          await this.storage.writeAll(all);
        });

        let result: QueueExecutorResult;
        try {
          result = await executor(candidate);
        } catch (err) {
          result = {
            outcome: 'failed',
            error: err instanceof Error ? err.message : String(err),
          };
        }

        await this.runSerialized(async () => {
          const all = await this.storage.readAll();
          const idx = all.findIndex((m) => m.id === candidate.id && m.ownerUid === ownerUid);
          if (idx === -1) return;

          if (result.outcome === 'synced') {
            all.splice(idx, 1);
            syncedCount += 1;
          } else if (result.outcome === 'conflict') {
            all[idx] = {
              ...all[idx],
              status: 'conflict',
              attempts: all[idx].attempts + 1,
              lastError: result.error.slice(0, 300),
              updatedAt: new Date(nowMs).toISOString(),
            };
            conflictCount += 1;
          } else if (result.outcome === 'auth_blocked') {
            all[idx] = {
              ...all[idx],
              status: 'pending',
              lastError: result.error.slice(0, 300),
              updatedAt: new Date(nowMs).toISOString(),
            };
            authBlocked = true;
          } else {
            const nextAttempts = all[idx].attempts + 1;
            all[idx] = {
              ...all[idx],
              status: 'failed',
              attempts: nextAttempts,
              nextRetryAt: nowMs + computeRetryBackoffMs(nextAttempts),
              lastError: result.error.slice(0, 300),
              updatedAt: new Date(nowMs).toISOString(),
            };
            failedCount += 1;
          }
          await this.storage.writeAll(all);
        });

        if (authBlocked) {
          break;
        }
      }

      const remaining = await this.list(ownerUid);
      return { syncedCount, failedCount, conflictCount, authBlocked, remaining };
    } finally {
      this.flushing = false;
    }
  }
}

export const offlineQueue = new OfflineMutationQueue();
