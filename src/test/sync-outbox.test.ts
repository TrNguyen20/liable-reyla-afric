import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  computeBackoffMs,
  enqueueBatchSync,
  enqueueLotSync,
  flushSyncOutbox,
  getOutboxSnapshot,
  OUTBOX_BATCH_SIZE,
  OUTBOX_MAX_BACKOFF_MS,
  resetOutboxForTests,
  retryAllFailed,
  setOutboxSenderForTests,
} from "@/lib/sync-outbox";

describe("sync-outbox", () => {
  beforeEach(() => {
    resetOutboxForTests();
    setOutboxSenderForTests(null);
  });

  it("coalesces multiple patches for the same ID_Key before flush", async () => {
    const sentBatches: Array<Array<{ ID_Key: string; updates: Record<string, any> }>> = [];
    setOutboxSenderForTests(async ({ items }) => {
      sentBatches.push(items);
      return { ok: true, version: 12, updated: items.length };
    });

    enqueueLotSync("LOT-001", "YAMAICHI", { ncc_ket_qua_hrc: "58 HRC" });
    enqueueLotSync("LOT-001", "YAMAICHI", { ncc_ket_qua_qc: "PASS", ncc_tatus: "DONE" });

    expect(getOutboxSnapshot().pendingCount).toBe(1);

    const res = await flushSyncOutbox();
    expect(res.flushed).toBe(1);
    expect(res.failed).toBe(0);
    expect(res.version).toBe(12);
    expect(sentBatches).toHaveLength(1);
    expect(sentBatches[0]![0]).toEqual({
      ID_Key: "LOT-001",
      cty_QT: "YAMAICHI",
      updates: {
        ncc_ket_qua_hrc: "58 HRC",
        ncc_ket_qua_qc: "PASS",
        ncc_tatus: "DONE",
      },
    });
    expect(getOutboxSnapshot().pendingCount).toBe(0);
  });

  it("chunks large batches to at most OUTBOX_BATCH_SIZE (100) items per request", async () => {
    const chunkSizes: number[] = [];
    setOutboxSenderForTests(async ({ items }) => {
      chunkSizes.push(items.length);
      return { ok: true, version: 20, updated: items.length };
    });

    const entries = Array.from({ length: 245 }, (_, i) => ({
      idKey: `LOT-${i}`,
      vendor: "YAMAICHI",
      patch: { ncc_tatus: "HEAT" },
    }));
    enqueueBatchSync(entries);

    const res = await flushSyncOutbox();
    expect(res.flushed).toBe(245);
    expect(chunkSizes).toEqual([OUTBOX_BATCH_SIZE, OUTBOX_BATCH_SIZE, 45]);
    expect(getOutboxSnapshot().pendingCount).toBe(0);
  });

  it("marks entries failed with exponential backoff on error and recovers on retryAllFailed", async () => {
    let shouldFail = true;
    setOutboxSenderForTests(async ({ items }) => {
      if (shouldFail) return { ok: false, error: "GAS timeout" };
      return { ok: true, version: 99, updated: items.length };
    });

    enqueueLotSync("LOT-FAIL", "PROVISION", { ncc_ket_qua_hrc: "60 HRC" });
    const first = await flushSyncOutbox();
    expect(first.failed).toBe(1);
    expect(getOutboxSnapshot().failedCount).toBe(1);
    expect(getOutboxSnapshot().lastError).toBe("GAS timeout");

    shouldFail = false;
    const retried = await retryAllFailed();
    expect(retried.flushed).toBe(1);
    expect(retried.failed).toBe(0);
    expect(getOutboxSnapshot().failedCount).toBe(0);
    expect(getOutboxSnapshot().pendingCount).toBe(0);
  });

  it("computes exponential backoff capped at OUTBOX_MAX_BACKOFF_MS (60s)", () => {
    expect(computeBackoffMs(1, false)).toBe(1000);
    expect(computeBackoffMs(2, false)).toBe(2000);
    expect(computeBackoffMs(3, false)).toBe(4000);
    expect(computeBackoffMs(4, false)).toBe(8000);
    expect(computeBackoffMs(10, false)).toBe(OUTBOX_MAX_BACKOFF_MS);
  });

  it("preserves concurrent edits arriving while a flush is in-flight", async () => {
    let resolveInFlight!: () => void;
    const inFlight = new Promise<void>((resolve) => {
      resolveInFlight = resolve;
    });
    const sent: Array<Record<string, any>> = [];
    setOutboxSenderForTests(async ({ items }) => {
      sent.push({ ...items[0]!.updates });
      if (sent.length === 1) await inFlight;
      return { ok: true, version: sent.length, updated: 1 };
    });

    enqueueLotSync("LOT-CONC", "YAMAICHI", { ncc_ket_qua_hrc: "55 HRC" });
    const flushPromise = flushSyncOutbox();

    // User edits another field while first batch is still in flight
    enqueueLotSync("LOT-CONC", "YAMAICHI", { ncc_ket_qua_qc: "PASS" });
    resolveInFlight();
    await flushPromise;

    // Second edit must still be queued and flushed cleanly
    expect(getOutboxSnapshot().pendingCount).toBe(1);
    await flushSyncOutbox();
    expect(getOutboxSnapshot().pendingCount).toBe(0);
    expect(sent[0]).toEqual({ ncc_ket_qua_hrc: "55 HRC" });
    expect(sent[1]).toEqual({ ncc_ket_qua_qc: "PASS" });
  });
});
