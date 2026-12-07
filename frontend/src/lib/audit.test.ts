import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { ApiError } from "./api.ts";
import { createAudit, getAudit, isAuditId, isFinal, submitError } from "./audit.ts";
import { getGuestToken } from "./guest.ts";

const ID = "01JD3X5W8Q2G7B9N4K6M1R0T2Y";
const g = globalThis as unknown as { fetch: unknown; document?: { cookie: string }; sessionStorage?: unknown };
const realFetch = g.fetch;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

function stub(responses: Response[], cookie = "XSRF-TOKEN=t") {
  const calls: { url: string; init: RequestInit }[] = [];
  const map = new Map<string, string>();
  g.sessionStorage = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) };
  g.document = { cookie };
  g.fetch = async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return responses.shift()!;
  };
  return calls;
}

afterEach(() => {
  g.fetch = realFetch;
  delete g.document;
  delete g.sessionStorage;
});

test("isAuditId hanya menerima ULID", () => {
  assert.ok(isAuditId(ID));
  // Backend (HasUlids) menghasilkan huruf kecil.
  assert.ok(isAuditId("01m976f00gwbsz2awvbd20ergk"));
  for (const bad of ["", "abc", ID + "x", "../../etc", "01JD3X5W8Q2G7B9N4K6M1R0T2I"]) assert.ok(!isAuditId(bad), bad);
});

test("isFinal", () => {
  for (const s of ["completed", "partial", "failed"] as const) assert.ok(isFinal(s));
  for (const s of ["queued", "ingesting", "scanning"] as const) assert.ok(!isFinal(s));
});

test("createAudit git: JSON, token guest disimpan, tidak muncul di URL", async () => {
  const calls = stub([json({ data: { audit: { id: ID, status: "queued" }, guest_token: "rahasia" } }, 202)]);
  const audit = await createAudit({ kind: "git", url: "https://github.com/u/r" });
  assert.equal(audit.id, ID);
  assert.equal(calls[0].url, "/api/v1/audits");
  assert.equal(calls[0].init.body, '{"source_type":"git","repository_url":"https://github.com/u/r"}');
  assert.equal(getGuestToken(ID), "rahasia");
  assert.ok(!calls.some((c) => c.url.includes("rahasia")));
});

test("createAudit zip: multipart, user login tanpa token", async () => {
  const calls = stub([json({ data: { audit: { id: ID, status: "queued" } } }, 202)]);
  await createAudit({ kind: "zip", file: new File(["PK"], "a.zip") });
  const body = calls[0].init.body as FormData;
  assert.equal(body.get("source_type"), "zip");
  assert.ok(body.get("file") instanceof File);
  assert.equal(getGuestToken(ID), null);
});

test("getAudit mengirim X-Guest-Token bila ada, dan menolak ID tidak valid tanpa request", async () => {
  const calls = stub([json({ data: { audit: { id: ID, status: "queued" }, guest_token: "tok" } }, 202), json({ data: { id: ID } })]);
  await createAudit({ kind: "git", url: "https://github.com/u/r" });
  await getAudit(ID);
  assert.equal(calls[1].url, `/api/v1/audits/${ID}`);
  assert.equal(new Headers(calls[1].init.headers).get("X-Guest-Token"), "tok");
  await assert.rejects(getAudit("../x"), (e: ApiError) => e.status === 404);
  assert.equal(calls.length, 2);
});

test("submitError memilih pesan field, lalu pesan umum", () => {
  assert.equal(submitError(new ApiError(422, "VALIDATION_FAILED", "x", { repository_url: ["Host tidak didukung."] })), "Host tidak didukung.");
  assert.equal(submitError(new ApiError(422, "VALIDATION_FAILED", "x", { file: ["Bukan ZIP."] })), "Bukan ZIP.");
  assert.equal(submitError(new ApiError(429, "RATE_LIMITED", "Batas harian tercapai.")), "Batas harian tercapai.");
  assert.equal(submitError(new Error("boom /var/www")), "Audit tidak dapat dibuat. Coba lagi nanti.");
});
