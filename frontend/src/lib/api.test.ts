import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { ApiError, apiFetch, getMe, logout } from "./api.ts";

type Call = { url: string; init: RequestInit };
const g = globalThis as unknown as { fetch: unknown; document?: { cookie: string } };
const realFetch = g.fetch;

function stub(responses: Array<Response | Error>, cookie = "") {
  const calls: Call[] = [];
  g.document = { cookie };
  g.fetch = async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const next = responses.shift();
    if (!next) throw new Error("tidak ada respons");
    if (next instanceof Error) throw next;
    return next;
  };
  return calls;
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const header = (call: Call, name: string) => new Headers(call.init.headers).get(name);

afterEach(() => {
  g.fetch = realFetch;
  delete g.document;
});

test("membuka envelope data dan meta, membawa kredensial tanpa cache", async () => {
  const calls = stub([json({ data: [1], meta: { total: 1 } })]);
  const res = await apiFetch<number[]>("/audits");
  assert.deepEqual(res, { data: [1], meta: { total: 1 } });
  assert.equal(calls[0].url, "/api/v1/audits");
  assert.equal(calls[0].init.credentials, "include");
  assert.equal(calls[0].init.cache, "no-store");
  assert.equal(header(calls[0], "X-XSRF-TOKEN"), null);
});

test("error envelope menjadi ApiError", async () => {
  stub([json({ error: { code: "VALIDATION_FAILED", message: "Tidak valid.", details: { file: ["x"] } } }, 422)]);
  await assert.rejects(apiFetch("/audits"), (e: ApiError) => {
    assert.ok(e instanceof ApiError);
    assert.deepEqual([e.status, e.code, e.message, e.details], [422, "VALIDATION_FAILED", "Tidak valid.", { file: ["x"] }]);
    return true;
  });
});

test("respons HTML tidak bocor ke pesan", async () => {
  stub([new Response("<html>Whoops /var/www/app/Secret.php</html>", { status: 500 })]);
  await assert.rejects(apiFetch("/audits"), (e: ApiError) => {
    assert.equal(e.status, 500);
    assert.ok(!e.message.includes("/var/www"));
    return true;
  });
});

test("jaringan gagal menjadi ApiError NETWORK", async () => {
  stub([new TypeError("fetch failed: ECONNREFUSED 127.0.0.1")]);
  await assert.rejects(apiFetch("/audits"), (e: ApiError) => {
    assert.equal(e.code, "NETWORK");
    assert.ok(!e.message.includes("127.0.0.1"));
    return true;
  });
});

test("mutasi mengirim X-XSRF-TOKEN hasil decode cookie", async () => {
  const calls = stub([new Response(null, { status: 204 })], "a=1; XSRF-TOKEN=tok%3D%3D");
  await apiFetch("/auth/logout", { method: "POST" });
  assert.equal(calls.length, 1);
  assert.equal(header(calls[0], "X-XSRF-TOKEN"), "tok==");
});

test("tanpa cookie CSRF, ambil /sanctum/csrf-cookie dulu", async () => {
  const calls = stub([new Response(null, { status: 204 }), new Response(null, { status: 204 })]);
  await apiFetch("/auth/logout", { method: "POST" });
  assert.equal(calls[0].url, "/sanctum/csrf-cookie");
  assert.equal(calls[1].url, "/api/v1/auth/logout");
});

test("419 diulang sekali setelah cookie CSRF diperbarui", async () => {
  const calls = stub(
    [json({ error: { code: "CSRF_TOKEN_MISMATCH", message: "x", details: null } }, 419), new Response(null, { status: 204 }), new Response(null, { status: 204 })],
    "XSRF-TOKEN=t",
  );
  await apiFetch("/auth/logout", { method: "POST" });
  assert.deepEqual(calls.map((c) => c.url), ["/api/v1/auth/logout", "/sanctum/csrf-cookie", "/api/v1/auth/logout"]);
});

test("body JSON dan FormData", async () => {
  const calls = stub([json({ data: {} }), json({ data: {} })], "XSRF-TOKEN=t");
  await apiFetch("/audits", { method: "POST", body: { source_type: "git" } });
  const form = new FormData();
  await apiFetch("/audits", { method: "POST", body: form });
  assert.equal(calls[0].init.body, '{"source_type":"git"}');
  assert.equal(header(calls[0], "Content-Type"), "application/json");
  assert.equal(calls[1].init.body, form);
  assert.equal(header(calls[1], "Content-Type"), null);
});

test("getMe: 401 menjadi null, 5xx dilempar", async () => {
  stub([json({ error: { code: "UNAUTHENTICATED", message: "x", details: null } }, 401)]);
  assert.equal(await getMe(), null);
  stub([json({ error: { code: "INTERNAL_ERROR", message: "x", details: null } }, 500)]);
  await assert.rejects(getMe(), ApiError);
});

test("getMe dan logout memakai endpoint kontrak", async () => {
  const user = { id: 1, name: "A", email: "a@b.c", avatar_url: null, ai_quota: { limit: 10, used: 0, remaining: 10, resets_on: "2026-12-08" } };
  const calls = stub([json({ data: user }), new Response(null, { status: 204 })], "XSRF-TOKEN=t");
  assert.deepEqual(await getMe(), user);
  await logout();
  assert.deepEqual(calls.map((c) => [c.url, c.init.method]), [["/api/v1/auth/me", "GET"], ["/api/v1/auth/logout", "POST"]]);
});

test("timeoutMs per request: lambat tapi dalam batas berhasil, melewati batas menjadi NETWORK", async () => {
  g.document = { cookie: "" };
  g.fetch = (_url: string, init: RequestInit) =>
    new Promise<Response>((resolve, reject) => {
      const timer = setTimeout(() => resolve(json({ data: 1 })), 60);
      init.signal?.addEventListener("abort", () => { clearTimeout(timer); reject(new DOMException("aborted", "TimeoutError")); });
    });
  assert.deepEqual(await apiFetch("/audits", { timeoutMs: 1000 }), { data: 1 });
  await assert.rejects(apiFetch("/audits", { timeoutMs: 10 }), { code: "NETWORK" });
});
