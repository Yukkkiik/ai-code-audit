import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { ApiError } from "./api.ts";
import { describeCoverage, describeDependencyCheck, describeTool, getDependencies, getFindings, getMetrics, getVulnerabilities, getVulnerabilityDetail, getVulnerabilitySummary, httpUrls, readableVectors } from "./results.ts";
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

test("getFindings meneruskan semua filter dan halaman", async () => {
  const calls = stub(json({ data: [], meta: { scan: {} } }));
  await getFindings(ID, { page: 2, per_page: 15, severity: "high", tool: "semgrep", category: "security" });
  const q = new URL(calls[0].url, "http://x").searchParams;
  assert.deepEqual(Object.fromEntries(q), { page: "2", per_page: "15", severity: "high", tool: "semgrep", category: "security" });
});

test("getMetrics: scope, halaman, header guest; MI null tetap null", async () => {
  const calls = stub(json({ data: [{ file_path: "a.js", maintainability_index: null }], meta: { scan: {} } }));
  saveGuestToken(ID, "tok");
  const res = await getMetrics(ID, { scope: "function", page: 3, per_page: 15 });
  assert.equal(calls[0].url, `/api/v1/audits/${ID}/metrics?scope=function&page=3&per_page=15`);
  assert.equal(new Headers(calls[0].init.headers).get("X-Guest-Token"), "tok");
  assert.equal(res.data[0].maintainability_index, null);
  await assert.rejects(getMetrics("../x", { scope: "file" }), (e: ApiError) => e.status === 404);
});

test("describeTool: angka null menjadi tidak selesai, bukan 0", () => {
  assert.equal(describeTool({ tool: "semgrep", status: "completed", files_scanned: 14, findings_count: 4 }), "semgrep · selesai · 14 file · 4 temuan");
  assert.equal(describeTool({ tool: "eslint", status: "failed", files_scanned: null, findings_count: null }), "eslint · tidak selesai");
  assert.equal(describeTool({ tool: "eslint", status: "completed", files_scanned: 0, findings_count: 0 }), "eslint · selesai · 0 file · 0 temuan");
});

test("getDependencies meneruskan semua filter dan halaman", async () => {
  const calls = stub(json({ data: [], meta: { scan: {} } }));
  await getDependencies(ID, { page: 2, per_page: 25, scope: "production", relation: "direct", version_status: "unresolved" });
  const q = new URL(calls[0].url, "http://x").searchParams;
  assert.equal(new URL(calls[0].url, "http://x").pathname, `/api/v1/audits/${ID}/dependencies`);
  assert.deepEqual(Object.fromEntries(q), { page: "2", per_page: "25", scope: "production", relation: "direct", version_status: "unresolved" });
});

test("getVulnerabilities: severity dan halaman, header guest", async () => {
  const calls = stub(json({ data: [], meta: { scan: {} } }));
  saveGuestToken(ID, "tok");
  await getVulnerabilities(ID, { page: 3, per_page: 15, severity: "high" });
  assert.equal(calls[0].url, `/api/v1/audits/${ID}/vulnerabilities?page=3&per_page=15&severity=high`);
  assert.equal(new Headers(calls[0].init.headers).get("X-Guest-Token"), "tok");
});

test("getVulnerabilityDetail: path benar, ID bukan integer positif ditolak tanpa request", async () => {
  const calls = stub(json({ data: { id: 45, details: "x" } }));
  const res = await getVulnerabilityDetail(ID, 45);
  assert.equal(calls[0].url, `/api/v1/audits/${ID}/vulnerabilities/45`);
  assert.equal(res.id, 45);
  for (const bad of [0, -1, 1.5, Number.NaN]) await assert.rejects(getVulnerabilityDetail(ID, bad), (e: ApiError) => e.status === 404);
  await assert.rejects(getVulnerabilityDetail("../x", 1), (e: ApiError) => e.status === 404);
  assert.equal(calls.length, 1);
});

test("describeDependencyCheck: null tidak pernah ditulis 0", () => {
  assert.equal(describeDependencyCheck({ vulnerabilities_count: 3, osv_status: "queried" }), "3");
  assert.equal(describeDependencyCheck({ vulnerabilities_count: 0, osv_status: "queried" }), "0");
  assert.equal(describeDependencyCheck({ vulnerabilities_count: null, osv_status: "failed" }), "gagal diperiksa");
  assert.equal(describeDependencyCheck({ vulnerabilities_count: null, osv_status: "not_queried" }), "tidak diperiksa");
});

test("httpUrls hanya http(s); readableVectors hanya string yang utuh", () => {
  assert.deepEqual(httpUrls(["https://a.dev/x", "http://b.dev", "javascript:alert(1)", "data:text/html,x", "ftp://c"]), ["https://a.dev/x", "http://b.dev"]);
  assert.deepEqual(readableVectors([{ type: "CVSS_V3", score: "CVSS:3.1/AV:N" }, { type: 1 }, "x", null]), ["CVSS_V3: CVSS:3.1/AV:N"]);
  assert.deepEqual(readableVectors(null), []);
});
