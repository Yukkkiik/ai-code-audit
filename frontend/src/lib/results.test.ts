import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { ApiError } from "./api.ts";
import { describeCoverage, getFindings, getVulnerabilitySummary } from "./results.ts";
import { saveGuestToken } from "./guest.ts";
import type { ScaCoverage } from "./types.ts";

const ID = "01m976f00gwbsz2awvbd20ergk";
const g = globalThis as unknown as { fetch: unknown; sessionStorage?: unknown };
const realFetch = g.fetch;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function stub(response: Response) {
  const calls: { url: string; init: RequestInit }[] = [];
  const map = new Map<string, string>();
  g.sessionStorage = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) };
  g.fetch = async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return response;
  };
  return calls;
}
afterEach(() => {
  g.fetch = realFetch;
  delete g.sessionStorage;
});

test("getFindings: query hanya berisi parameter yang diisi, meta.scan terbaca", async () => {
  const calls = stub(json({ data: [{ id: 1 }], meta: { current_page: 1, per_page: 5, total: 1, last_page: 1, scan: { note: "Semgrep: 1 temuan." } } }));
  const res = await getFindings(ID, { per_page: 5, severity: "high" });
  assert.equal(calls[0].url, `/api/v1/audits/${ID}/findings?per_page=5&severity=high`);
  assert.equal(res.data.length, 1);
  assert.equal(res.meta.scan.note, "Semgrep: 1 temuan.");
});

test("getFindings mengirim X-Guest-Token bila ada, dan menolak ID tidak valid", async () => {
  const calls = stub(json({ data: [], meta: { scan: {} } }));
  saveGuestToken(ID, "tok");
  await getFindings(ID);
  assert.equal(new Headers(calls[0].init.headers).get("X-Guest-Token"), "tok");
  await assert.rejects(getFindings("../x"), (e: ApiError) => e.status === 404);
  assert.equal(calls.length, 1);
});

test("getVulnerabilitySummary: satu request per keparahan, jumlah dari meta.total, meta.scan terbawa", async () => {
  const totals: Record<string, number> = { critical: 1, high: 4, medium: 7, low: 2, unknown: 0 };
  const scan = { status: "completed", message: null, coverage: {}, note: null };
  const urls: string[] = [];
  g.sessionStorage = { getItem: () => null, setItem: () => undefined };
  g.fetch = async (url: string) => {
    urls.push(url);
    const severity = new URL(url, "http://x").searchParams.get("severity")!;
    return json({ data: [], meta: { current_page: 1, per_page: 1, total: totals[severity], last_page: 1, scan } });
  };
  const res = await getVulnerabilitySummary(ID);
  assert.deepEqual(res.counts, totals);
  assert.deepEqual(res.scan, scan);
  assert.equal(urls.length, 5);
  assert.ok(urls.every((u) => u.startsWith(`/api/v1/audits/${ID}/vulnerabilities?per_page=1&severity=`)));
});

test("error 404 dilempar sebagai ApiError", async () => {
  stub(json({ error: { code: "NOT_FOUND", message: "x", details: null } }, 404));
  await assert.rejects(getFindings(ID), (e: ApiError) => e.status === 404);
});

test("describeCoverage jujur tentang yang tidak diperiksa dan tidak memakai kata aman/bersih", () => {
  const c: ScaCoverage = { dependencies_total: 12, checked: 9, check_failed: 1, not_checked: 2, unresolved: 2, advisories: 4, advisories_without_detail: 1 };
  const text = describeCoverage(c).join(" ");
  assert.match(text, /9 dari 12 dependensi diperiksa/);
  assert.match(text, /2 tidak diperiksa \(2 tanpa versi pasti\)/);
  assert.match(text, /1 gagal diperiksa/);
  assert.match(text, /4 kerentanan dependensi/);
  assert.match(text, /1 tanpa detail/);
  assert.doesNotMatch(text, /aman|bersih/i);
});

test("describeCoverage: semua diperiksa dan tanpa advisori tidak disebut aman", () => {
  const lines = describeCoverage({ dependencies_total: 3, checked: 3, check_failed: 0, not_checked: 0, unresolved: 0, advisories: 0, advisories_without_detail: 0 });
  assert.deepEqual(lines, ["3 dari 3 dependensi diperiksa ke OSV.", "Tidak ada kerentanan dependensi ditemukan di OSV.dev. Ini bukan jaminan bebas kerentanan."]);
});
