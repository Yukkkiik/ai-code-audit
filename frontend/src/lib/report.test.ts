import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { ApiError } from "./api.ts";
import { canExport, exportAvailability, getReport, reportError, reportFilename } from "./report.ts";

const ID = "01m976f00gwbsz2awvbd20ergk";
const g = globalThis as unknown as { fetch: unknown; sessionStorage?: unknown };
const realFetch = g.fetch;

afterEach(() => {
  g.fetch = realFetch;
  delete g.sessionStorage;
});

function stub(respond: () => Response | Promise<Response>) {
  const calls: { url: string; init: RequestInit }[] = [];
  g.fetch = async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return respond();
  };
  return calls;
}
const file = (body: BodyInit, type: string, status = 200) => new Response(body, { status, headers: { "Content-Type": type } });
const err = (code: string, status: number) => file(JSON.stringify({ error: { code, message: `pesan ${code}`, details: null } }), "application/json", status);

test("getReport: GET ke endpoint kontrak dengan cookie dan token guest bila ada, isi utuh", async () => {
  g.sessionStorage = { getItem: () => "token-tamu", setItem: () => {} };
  let calls = stub(() => file("%PDF-1.7 isi", "application/pdf"));
  assert.equal(await (await getReport(ID, "pdf")).text(), "%PDF-1.7 isi");
  assert.equal(calls[0].url, `/api/v1/audits/${ID}/report.pdf`);
  assert.equal(calls[0].init.method, "GET");
  assert.equal(calls[0].init.credentials, "include");
  assert.equal(new Headers(calls[0].init.headers).get("X-Guest-Token"), "token-tamu");
  assert.match(new Headers(calls[0].init.headers).get("Accept") ?? "", /^application\/pdf/);

  // Dokumen laporan bukan amplop {data}.
  calls = stub(() => file('{"report":{"version":1}}', "application/json"));
  assert.equal(await (await getReport(ID, "json")).text(), '{"report":{"version":1}}');
  assert.equal(calls[0].url, `/api/v1/audits/${ID}/report.json`);
});

test("getReport: tanpa token guest (audit milik akun) header X-Guest-Token tidak dikirim", async () => {
  g.sessionStorage = { getItem: () => null, setItem: () => {} };
  const calls = stub(() => file('{"report":{"version":1}}', "application/json"));
  await getReport(ID, "json");
  assert.equal(new Headers(calls[0].init.headers).get("X-Guest-Token"), null);
});

test("exportAvailability: audit contoh selalu ditolak, belum selesai nonaktif, selesai/sebagian aktif", () => {
  assert.equal(exportAvailability("completed", true), "sample");
  assert.equal(exportAvailability("queued", true), "sample");
  assert.equal(exportAvailability("completed", false), "ready");
  assert.equal(exportAvailability("partial", false), "ready");
  for (const status of ["queued", "ingesting", "scanning", "failed"] as const) assert.equal(exportAvailability(status, false), "not_ready");
});

test("ID audit tidak valid ditolak tanpa request", async () => {
  const calls = stub(() => file("{}", "application/json"));
  await assert.rejects(getReport("../x", "json"), { status: 404 });
  assert.equal(calls.length, 0);
});

test("JSON terpotong dengan status 200 ditolak, begitu pula tipe isi yang salah", async () => {
  stub(() => file('{"report":{"version":1},"sca":{"vulnerabilities":[', "application/json"));
  await assert.rejects(getReport(ID, "json"), { code: "BAD_RESPONSE" });
  stub(() => file("<html>proxy</html>", "text/html"));
  await assert.rejects(getReport(ID, "pdf"), { code: "BAD_RESPONSE" });
});

test("error server menjadi ApiError, termasuk 500 berisi potongan laporan", async () => {
  for (const [code, status] of [["UNAUTHENTICATED", 401], ["NOT_FOUND", 404], ["AUDIT_NOT_READY", 409]] as const) {
    stub(() => err(code, status));
    await assert.rejects(getReport(ID, "pdf"), { status, code });
  }
  stub(() => file('{"report":{"a":[{"error":{"code":"INTERNAL_ERROR"}}', "application/json", 500));
  await assert.rejects(getReport(ID, "json"), { status: 500, code: "UNKNOWN" });
});

test("koneksi putus saat isi diunduh menjadi NETWORK", async () => {
  const broken = new ReadableStream({ start: (c) => c.error(new TypeError("terminated 127.0.0.1")) });
  stub(() => file(broken, "application/pdf"));
  await assert.rejects(getReport(ID, "pdf"), (e: ApiError) => e.code === "NETWORK" && !e.message.includes("127.0.0.1"));
});

test("reportError: jenis dan pesan per keadaan, tanpa teks server", () => {
  const of = (status: number, code: string) => reportError(new ApiError(status, code, "teks server /var/www"));
  assert.equal(of(401, "UNAUTHENTICATED").kind, "auth");
  assert.equal(of(404, "NOT_FOUND").kind, "not_owned");
  assert.doesNotMatch(of(404, "NOT_FOUND").message, /dibuat saat login/i);
  assert.match(of(409, "AUDIT_NOT_READY").message, /selesai/i);
  assert.match(of(429, "RATE_LIMITED").message, /terlalu banyak/i);
  assert.match(of(500, "INTERNAL_ERROR").message, /server/i);
  assert.match(of(502, "UNKNOWN").message, /server/i);
  assert.match(of(0, "NETWORK").message, /koneksi/i);
  assert.match(of(200, "BAD_RESPONSE").message, /tidak lengkap/i);
  for (const e of [of(500, "INTERNAL_ERROR"), of(418, "LAIN"), reportError(new Error("/var/www"))]) assert.ok(!e.message.includes("/var/www"));
});

test("canExport hanya completed dan partial; nama berkas sama dengan server", () => {
  assert.deepEqual((["queued", "ingesting", "scanning", "completed", "partial", "failed"] as const).filter(canExport), ["completed", "partial"]);
  assert.equal(reportFilename(ID, "pdf"), `auditkode-${ID}.pdf`);
});
