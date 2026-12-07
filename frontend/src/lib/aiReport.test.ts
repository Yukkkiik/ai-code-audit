import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { ApiError } from "./api.ts";
import { AI_REPORT_TIMEOUT_MS, aiReportError, describeAiCoverage, getAiReport, requestAiReport } from "./aiReport.ts";

const ID = "01m976f00gwbsz2awvbd20ergk";
const g = globalThis as unknown as { fetch: unknown; document?: { cookie: string } };
const realFetch = g.fetch;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const err = (code: string, status: number) => json({ error: { code, message: `pesan ${code}`, details: null } }, status);

afterEach(() => {
  g.fetch = realFetch;
  delete g.document;
});

function route(handler: (url: URL, init: RequestInit) => Response) {
  const calls: { url: URL; init: RequestInit }[] = [];
  g.document = { cookie: "XSRF-TOKEN=t" };
  g.fetch = async (url: string, init: RequestInit) => {
    const u = new URL(url, "http://x");
    calls.push({ url: u, init });
    return handler(u, init);
  };
  return calls;
}

test("requestAiReport: POST tanpa body dan tanpa token guest, hasil dibuka dari envelope", async () => {
  const calls = route(() => json({ data: { id: 3 } }, 201));
  const report = await requestAiReport(ID);
  assert.equal(report.id, 3);
  assert.equal(calls[0].url.pathname, `/api/v1/audits/${ID}/ai-report`);
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.body, undefined);
  assert.equal(new Headers(calls[0].init.headers).get("X-Guest-Token"), null);
  assert.equal(new Headers(calls[0].init.headers).get("X-XSRF-TOKEN"), "t");
});

test("requestAiReport memakai batas waktu panjang, di atas timeout LLM backend (250 dtk di lokal)", async () => {
  let signal: AbortSignal | null | undefined;
  route((_u, init) => { signal = init.signal; return json({ data: { id: 1 } }, 201); });
  await requestAiReport(ID);
  assert.ok(signal && !signal.aborted);
  assert.ok(AI_REPORT_TIMEOUT_MS > 250_000);
});

test("ID audit tidak valid ditolak tanpa request", async () => {
  const calls = route(() => json({ data: {} }));
  await assert.rejects(requestAiReport("../x"), { status: 404 });
  await assert.rejects(getAiReport("../x"), { status: 404 });
  assert.equal(calls.length, 0);
});

test("getAiReport: 404 berarti belum ada (null), 200 diurai, 401 dan 5xx dilempar", async () => {
  route(() => err("NOT_FOUND", 404));
  assert.equal(await getAiReport(ID), null);
  route(() => json({ data: { id: 9 } }));
  assert.equal((await getAiReport(ID))?.id, 9);
  route(() => err("UNAUTHENTICATED", 401));
  await assert.rejects(getAiReport(ID), { status: 401 });
  route(() => err("INTERNAL_ERROR", 500));
  await assert.rejects(getAiReport(ID), { status: 500 });
});

test("aiReportError memilih jenis dan pesan tanpa teks penyedia", () => {
  const kind = (code: string, status: number) => aiReportError(new ApiError(status, code, `pesan ${code}`)).kind;
  assert.equal(kind("AI_QUOTA_EXCEEDED", 429), "quota");
  assert.equal(kind("AI_REPORT_IN_PROGRESS", 409), "in_progress");
  assert.equal(kind("AUDIT_NOT_READY", 409), "not_ready");
  assert.equal(kind("VALIDATION_FAILED", 422), "nothing");
  assert.equal(kind("UPSTREAM_ERROR", 502), "failed");
  assert.equal(kind("UPSTREAM_TIMEOUT", 504), "failed");
  assert.equal(kind("NOT_FOUND", 404), "not_owned");
  assert.equal(kind("UNAUTHENTICATED", 401), "auth");
  assert.equal(kind("NETWORK", 0), "network");
  assert.equal(aiReportError(new Error("boom /var/www secret")).kind, "other");
  assert.ok(!aiReportError(new Error("boom /var/www secret")).message.includes("/var/www"));
  assert.match(aiReportError(new ApiError(502, "UPSTREAM_ERROR", "x")).message, /kuota.*dikembalikan/i);
});

test("describeAiCoverage: bagian tanpa hasil bukan 0, dan 0 temuan bukan aman", () => {
  const lines = describeAiCoverage({ sast: null, sca: { advisories_total: 121, advisories_included: 50, vulnerability_rows_total: 134 } });
  assert.match(lines[0], /SAST.*tidak punya hasil/i);
  assert.ok(!/\b0\b/.test(lines[0]));
  assert.match(lines[1], /50 dari 121 advisori unik.*134 kerentanan dependensi/);

  const empty = describeAiCoverage({ sast: { findings_total: 0, findings_included: 0 }, sca: null });
  assert.match(empty[0], /0 temuan.*bukan jaminan aman/i);
  assert.match(empty[1], /SCA.*tidak punya hasil/i);

  assert.match(describeAiCoverage({ sast: { findings_total: 42, findings_included: 42 }, sca: null })[0], /42 dari 42 temuan/);
});
