import { useEffect, useState } from "react";
import { openDynamoDb, OUTBOX_STORE } from "@/lib/dynamo-source";
import { batchUpdateLotsProgress } from "@/lib/auth.functions";

export const OUTBOX_BATCH_SIZE = 100;
export const OUTBOX_DEBOUNCE_MS = 250;
export const OUTBOX_MAX_BACKOFF_MS = 60_000;

export type OutboxEntry = {
  ID_Key: string;
  cty_QT?: string;
  updates: Record<string, any>;
  attempts: number;
  nextRetryAt: number;
  status: "pending" | "syncing" | "failed";
  lastError?: string;
  updatedAt: string;
};

export type OutboxStatusSnapshot = {
  pendingIds: string[];
  failedIds: string[];
  pendingCount: number;
  failedCount: number;
  isFlushing: boolean;
  lastError?: string;
};

type BatchSenderFn = (args: {
  items: Array<{ ID_Key: string; cty_QT?: string; updates: Record<string, any> }>;
  webhook?: string;
}) => Promise<{ ok: true; version?: number; updated?: number } | { ok: false; error: string }>;

const defaultSender: BatchSenderFn = async ({ items, webhook }) => {
  try {
    const res = await batchUpdateLotsProgress({
      data: {
        items,
        ...(webhook ? { webhook } : {}),
      },
    });
    if (res && res.ok) {
      return { ok: true, version: res.version, updated: res.updated };
    }
    return { ok: false, error: res?.error || "Không đồng bộ được Google Sheets." };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
};

let customSender: BatchSenderFn | null = null;
const memoryQueue = new Map<string, OutboxEntry>();
let hydrated = false;
let flushing = false;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let listenersBound = false;
const listeners = new Set<(snap: OutboxStatusSnapshot) => void>();

export function computeBackoffMs(attempts: number, withJitter = true): number {
  const exp = Math.min(OUTBOX_MAX_BACKOFF_MS, 1000 * Math.pow(2, Math.max(0, attempts - 1)));
  if (!withJitter) return exp;
  const jitter = Math.floor(Math.random() * Math.min(500, exp * 0.25));
  return Math.min(OUTBOX_MAX_BACKOFF_MS, exp + jitter);
}

/** Test helper to swap out the server function transport. */
export function setOutboxSenderForTests(sender: BatchSenderFn | null) {
  customSender = sender;
}

/** Test/reset helper to clear in-memory outbox state. */
export function resetOutboxForTests() {
  memoryQueue.clear();
  hydrated = false;
  flushing = false;
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
  emit();
}

function getSnapshot(): OutboxStatusSnapshot {
  const pendingIds: string[] = [];
  const failedIds: string[] = [];
  let lastError: string | undefined;

  for (const entry of memoryQueue.values()) {
    if (entry.status === "failed") {
      failedIds.push(entry.ID_Key);
      if (entry.lastError) lastError = entry.lastError;
    } else {
      pendingIds.push(entry.ID_Key);
    }
  }

  return {
    pendingIds,
    failedIds,
    pendingCount: pendingIds.length,
    failedCount: failedIds.length,
    isFlushing: flushing,
    lastError,
  };
}

function emit() {
  const snap = getSnapshot();
  for (const cb of listeners) {
    try {
      cb(snap);
    } catch {
      /* ignore listener errors */
    }
  }
}

export function subscribeOutbox(cb: (snap: OutboxStatusSnapshot) => void): () => void {
  listeners.add(cb);
  cb(getSnapshot());
  ensureHydratedAndBound();
  return () => {
    listeners.delete(cb);
  };
}

async function persistEntry(entry: OutboxEntry): Promise<void> {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") return;
  try {
    const db = await openDynamoDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(OUTBOX_STORE, "readwrite");
      tx.objectStore(OUTBOX_STORE).put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    /* best effort */
  }
}

async function deleteEntries(ids: string[]): Promise<void> {
  if (typeof window === "undefined" || typeof indexedDB === "undefined" || ids.length === 0) return;
  try {
    const db = await openDynamoDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(OUTBOX_STORE, "readwrite");
      const store = tx.objectStore(OUTBOX_STORE);
      for (const id of ids) store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
    db.close();
  } catch {
    /* best effort */
  }
}

async function hydrateFromDb(): Promise<void> {
  if (hydrated || typeof window === "undefined" || typeof indexedDB === "undefined") return;
  hydrated = true;
  try {
    const db = await openDynamoDb();
    const rows = await new Promise<OutboxEntry[]>((resolve) => {
      const req = db.transaction(OUTBOX_STORE, "readonly").objectStore(OUTBOX_STORE).getAll();
      req.onsuccess = () => resolve((req.result as OutboxEntry[]) ?? []);
      req.onerror = () => resolve([]);
    });
    db.close();
    let changed = false;
    for (const row of rows) {
      if (!row?.ID_Key) continue;
      const existing = memoryQueue.get(row.ID_Key);
      if (existing) {
        existing.updates = { ...row.updates, ...existing.updates };
      } else {
        memoryQueue.set(row.ID_Key, {
          ...row,
          status: row.status === "syncing" ? "pending" : row.status,
        });
        changed = true;
      }
    }
    if (changed) {
      emit();
      scheduleFlush(OUTBOX_DEBOUNCE_MS);
    }
  } catch {
    /* ignore */
  }
}

function ensureHydratedAndBound() {
  void hydrateFromDb();
  if (listenersBound || typeof window === "undefined") return;
  listenersBound = true;

  window.addEventListener("online", () => {
    void retryAllFailed();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && memoryQueue.size > 0) {
      void flushSyncOutbox();
    }
  });

  window.addEventListener("beforeunload", (e) => {
    const snap = getSnapshot();
    if (snap.pendingCount > 0 || snap.isFlushing) {
      e.preventDefault();
      e.returnValue = "";
    }
  });
}

function scheduleFlush(delayMs = OUTBOX_DEBOUNCE_MS) {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    void flushSyncOutbox();
  }, delayMs);
}

function scheduleNextRetry() {
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
  const now = Date.now();
  let earliest = Infinity;
  for (const entry of memoryQueue.values()) {
    if (entry.status === "failed" && entry.nextRetryAt > 0) {
      earliest = Math.min(earliest, entry.nextRetryAt);
    }
  }
  if (!Number.isFinite(earliest)) return;
  const waitMs = Math.max(500, earliest - now);
  retryTimer = setTimeout(() => {
    retryTimer = null;
    void flushSyncOutbox({ includeDueFailed: true });
  }, waitMs);
}

export function enqueueLotSync(
  idKey: string,
  vendor: string | undefined,
  patch: Record<string, any>,
): OutboxEntry | null {
  if (!idKey || !patch || Object.keys(patch).length === 0) return null;
  ensureHydratedAndBound();

  const existing = memoryQueue.get(idKey);
  const nowIso = new Date().toISOString();
  const next: OutboxEntry = {
    ID_Key: idKey,
    cty_QT: vendor ?? existing?.cty_QT,
    updates: { ...(existing?.updates ?? {}), ...patch },
    attempts: 0,
    nextRetryAt: 0,
    status: "pending",
    updatedAt: nowIso,
  };
  memoryQueue.set(idKey, next);
  void persistEntry(next);
  emit();
  scheduleFlush(OUTBOX_DEBOUNCE_MS);
  return next;
}

export function enqueueBatchSync(
  entries: Array<{ idKey: string; vendor?: string; patch: Record<string, any> }>,
): number {
  ensureHydratedAndBound();
  let count = 0;
  const nowIso = new Date().toISOString();

  for (const item of entries) {
    if (!item.idKey || !item.patch || Object.keys(item.patch).length === 0) continue;
    const existing = memoryQueue.get(item.idKey);
    const next: OutboxEntry = {
      ID_Key: item.idKey,
      cty_QT: item.vendor ?? existing?.cty_QT,
      updates: { ...(existing?.updates ?? {}), ...item.patch },
      attempts: 0,
      nextRetryAt: 0,
      status: "pending",
      updatedAt: nowIso,
    };
    memoryQueue.set(item.idKey, next);
    void persistEntry(next);
    count++;
  }

  if (count > 0) {
    emit();
    scheduleFlush(OUTBOX_DEBOUNCE_MS);
  }
  return count;
}

export async function flushSyncOutbox(opts?: {
  force?: boolean;
  includeDueFailed?: boolean;
  webhook?: string;
}): Promise<{ flushed: number; failed: number; version?: number }> {
  if (flushing) return { flushed: 0, failed: 0 };
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }

  const now = Date.now();
  const eligible: OutboxEntry[] = [];
  for (const entry of memoryQueue.values()) {
    if (entry.status === "pending") {
      eligible.push(entry);
    } else if (
      entry.status === "failed" &&
      (opts?.force || (opts?.includeDueFailed && entry.nextRetryAt <= now))
    ) {
      eligible.push(entry);
    }
  }

  if (eligible.length === 0) {
    return { flushed: 0, failed: 0 };
  }

  flushing = true;
  let flushedCount = 0;
  let failedCount = 0;
  let latestVersion: number | undefined;
  const sender = customSender ?? defaultSender;
  const webhook =
    opts?.webhook ??
    (typeof window !== "undefined" ? window.localStorage.getItem("dynamo-webhook") ?? "" : "");

  emit();

  try {
    for (let i = 0; i < eligible.length; i += OUTBOX_BATCH_SIZE) {
      const chunk = eligible.slice(i, i + OUTBOX_BATCH_SIZE);
      for (const entry of chunk) {
        entry.status = "syncing";
      }
      emit();

      // Snapshot the updates sent so concurrent edits during flight are preserved
      const sentSnapshots = new Map<string, Record<string, any>>();
      const payloadItems = chunk.map((entry) => {
        const snap = { ...entry.updates };
        sentSnapshots.set(entry.ID_Key, snap);
        return {
          ID_Key: entry.ID_Key,
          ...(entry.cty_QT ? { cty_QT: entry.cty_QT } : {}),
          updates: snap,
        };
      });

      const res = await sender({ items: payloadItems, webhook: webhook || undefined });
      if (res.ok) {
        if (typeof res.version === "number") latestVersion = res.version;
        const idsToDelete: string[] = [];
        for (const entry of chunk) {
          const sent = sentSnapshots.get(entry.ID_Key) ?? {};
          const current = memoryQueue.get(entry.ID_Key);
          if (!current) continue;

          // Keep only keys that changed while request was in-flight
          const remaining: Record<string, any> = {};
          for (const [k, v] of Object.entries(current.updates)) {
            if (!(k in sent) || current.updates[k] !== sent[k]) {
              remaining[k] = v;
            }
          }
          if (Object.keys(remaining).length === 0) {
            memoryQueue.delete(entry.ID_Key);
            idsToDelete.push(entry.ID_Key);
          } else {
            current.updates = remaining;
            current.status = "pending";
            current.attempts = 0;
            current.nextRetryAt = 0;
            current.lastError = undefined;
            void persistEntry(current);
          }
          flushedCount++;
        }
        await deleteEntries(idsToDelete);
      } else {
        const failNow = Date.now();
        for (const entry of chunk) {
          const current = memoryQueue.get(entry.ID_Key);
          if (!current) continue;
          current.attempts = (current.attempts || 0) + 1;
          current.status = "failed";
          current.lastError = res.error;
          current.nextRetryAt = failNow + computeBackoffMs(current.attempts);
          void persistEntry(current);
          failedCount++;
        }
      }
    }
  } finally {
    flushing = false;
    emit();
    if (failedCount > 0) scheduleNextRetry();
    // If new edits arrived during flight, schedule another flush
    let hasPending = false;
    for (const entry of memoryQueue.values()) {
      if (entry.status === "pending") {
        hasPending = true;
        break;
      }
    }
    if (hasPending) scheduleFlush(OUTBOX_DEBOUNCE_MS);
  }

  return { flushed: flushedCount, failed: failedCount, version: latestVersion };
}

export async function retryAllFailed(): Promise<{ flushed: number; failed: number }> {
  for (const entry of memoryQueue.values()) {
    if (entry.status === "failed") {
      entry.status = "pending";
      entry.nextRetryAt = 0;
      void persistEntry(entry);
    }
  }
  emit();
  return flushSyncOutbox({ force: true });
}

export function getOutboxSnapshot(): OutboxStatusSnapshot {
  return getSnapshot();
}

export function useOutboxStatus(): OutboxStatusSnapshot & { retryAllFailed: () => Promise<{ flushed: number; failed: number }> } {
  const [snap, setSnap] = useState<OutboxStatusSnapshot>(() => getSnapshot());

  useEffect(() => {
    return subscribeOutbox(setSnap);
  }, []);

  return {
    ...snap,
    retryAllFailed,
  };
}
