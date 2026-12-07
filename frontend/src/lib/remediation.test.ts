import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { collectTargets, listRemediations, REMEDIATION_TIMEOUT_MS, remediationKey, requestRemediation } from "./remediation.ts";

const ID = "01m976f00gwbsz2awvbd20ergk";
const g = globalThis as unknown as { fetch: unknown; document?: { cookie: string } };
const realFetch = g.fetch;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const page = (data: unknown[], last_page = 1) => ({ data, meta: { current_page: 1, per_page: 100, total: data.length, last_page } });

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

test("requestRemediation mengirim tepat satu target dan tanpa token guest", async () => {
  const calls = route(() => json({ data: { id: 9, source: "llm" } }, 201));
  await requestRemediation(ID, { type: "finding", id: 123 });
  await requestRemediation(ID, { type: "vulnerability", id: 45 });
  assert.equal(calls[0].url.pathname, `/api/v1/audits/${ID}/remediations`);
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.body, '{"finding_id":123}');
  assert.equal(calls[1].init.body, '{"vulnerability_id":45}');
  assert.equal(new Headers(calls[0].init.headers).get("X-Guest-Token"), null);
});

test("requestRemediation tidak ikut batas 15 dtk: LLM sinkron bisa puluhan detik", async () => {
  let signal: AbortSignal | null | undefined;
  route((_u, init) => { signal = init.signal; return json({ data: { id: 1 } }, 201); });
  await requestRemediation(ID, { type: "finding", id: 1 });
  // AbortSignal.timeout(15_000) sudah abort setelah 15 dtk; yang dipakai harus lebih lama dari AI_TIMEOUT_SECONDS (60).
  assert.ok(signal && !signal.aborted);
  assert.ok(REMEDIATION_TIMEOUT_MS > 60_000);
});

test("requestRemediation menolak ID audit tidak valid tanpa request", async () => {
  const calls = route(() => json({ data: {} }));
  await assert.rejects(requestRemediation("../x", { type: "finding", id: 1 }), { status: 404 });
  assert.equal(calls.length, 0);
});

test("listRemediations menggabungkan halaman dan membuang yang tidak completed", async () => {
  const calls = route((url) =>
    url.searchParams.get("page") === "2"
      ? json(page([{ id: 1, status: "completed" }], 2))
      : json(page([{ id: 3, status: "failed" }, { id: 2, status: "completed" }], 2)),
  );
  const rows = await listRemediations(ID);
  assert.deepEqual(rows.map((r) => r.id), [2, 1]);
  assert.equal(calls[0].url.searchParams.get("per_page"), "100");
});

test("collectTargets: SAST lalu SCA per keparahan, lewati yang sudah ada, berhenti di batas", async () => {
  const f = (id: number, severity: string) => ({ id, severity, message: `m${id}`, file_path: "a.js", line_start: 1 });
  const v = (id: number, severity: string) => ({ id, severity, osv_id: `GHSA-${id}`, summary: null, dependency: { name: "p", version: "1.0.0" } });
  const data: Record<string, unknown[]> = {
    "findings:critical": [f(1, "critical")], "findings:high": [f(2, "high"), f(3, "high")],
    "vulnerabilities:high": [v(10, "high")], "vulnerabilities:unknown": [v(11, "unknown")],
  };
  const calls = route((url) => {
    const resource = url.pathname.split("/").pop();
    return json(page(data[`${resource}:${url.searchParams.get("severity")}`] ?? []));
  });
  const skip = new Set([remediationKey(ID, "finding", 2)]);
  const targets = await collectTargets(ID, 3, skip);
  assert.deepEqual(targets.map((t) => t.key), [remediationKey(ID, "finding", 1), remediationKey(ID, "finding", 3), remediationKey(ID, "vulnerability", 10)]);
  assert.deepEqual([targets[2].title, targets[2].location], ["GHSA-10", "p@1.0.0"]);
  const asked = calls.map((c) => `${c.url.pathname.split("/").pop()}:${c.url.searchParams.get("severity")}`);
  assert.ok(!asked.includes("findings:unknown"), "temuan SAST tidak punya keparahan unknown");
  assert.ok(!asked.includes("vulnerabilities:info"), "kerentanan SCA tidak punya keparahan info");
  assert.ok(!asked.includes("vulnerabilities:unknown"), "berhenti setelah batas tercapai");
});
