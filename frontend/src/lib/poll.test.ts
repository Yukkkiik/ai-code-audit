import assert from "node:assert/strict";
import { test } from "node:test";
import { ApiError } from "./api.ts";
import { MAX_FAILURES, nextDelay, pollAudit } from "./poll.ts";
import type { Audit, AuditStatus } from "./types.ts";

const audit = (status: AuditStatus) => ({ id: "x", status }) as Audit;
const run = (loads: Array<AuditStatus | Error>, extra: Partial<Parameters<typeof pollAudit>[0]> = {}) => {
  const waits: number[] = [];
  const seen: AuditStatus[] = [];
  const promise = pollAudit({
    load: async () => {
      const next = loads.shift();
      if (next === undefined) throw new Error("load berlebih");
      if (next instanceof Error) throw next;
      return audit(next);
    },
    onUpdate: (a) => seen.push(a.status),
    signal: new AbortController().signal,
    wait: async (ms) => void waits.push(ms),
    ...extra,
  });
  return { promise, waits, seen };
};

test("berhenti di status final", async () => {
  const r = run(["queued", "ingesting", "scanning", "completed"]);
  assert.equal(await r.promise, "final");
  assert.deepEqual(r.seen, ["queued", "ingesting", "scanning", "completed"]);
  assert.equal(r.waits.length, 3);
});

test("partial dan failed juga final", async () => {
  assert.equal(await run(["partial"]).promise, "final");
  assert.equal(await run(["failed"]).promise, "final");
});

test("interval 2 detik naik bertahap, maksimal 5 detik", () => {
  assert.equal(nextDelay(0, 0), 2000);
  assert.ok(nextDelay(3, 0) > nextDelay(0, 0));
  assert.equal(nextDelay(100, 0), 5000);
});

test("backoff saat gagal, tetapi dibatasi", () => {
  assert.ok(nextDelay(0, 2) > nextDelay(0, 0));
  assert.ok(nextDelay(0, 20) <= 15000);
});

test("gagal sementara pulih, gagal beruntun menyerah", async () => {
  const net = new ApiError(0, "NETWORK", "x");
  assert.equal(await run([net, net, "completed"]).promise, "final");
  const r = run(Array.from({ length: MAX_FAILURES }, () => net));
  assert.equal(await r.promise, "error");
});

test("404 langsung notfound tanpa mengulang", async () => {
  const r = run([new ApiError(404, "NOT_FOUND", "x")]);
  assert.equal(await r.promise, "notfound");
  assert.equal(r.waits.length, 0);
});

test("melewati batas waktu menjadi timeout", async () => {
  let t = 0;
  const r = run(["queued", "queued", "queued"], { now: () => (t += 10 * 60 * 1000) });
  assert.equal(await r.promise, "timeout");
});

test("abort menghentikan polling", async () => {
  const controller = new AbortController();
  const r = run(["queued", "queued"], { signal: controller.signal, wait: async () => controller.abort() });
  assert.equal(await r.promise, "aborted");
  assert.deepEqual(r.seen, ["queued"]);
});
