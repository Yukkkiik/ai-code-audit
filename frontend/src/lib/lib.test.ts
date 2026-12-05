import assert from "node:assert/strict";
import { test } from "node:test";
import { runBatch } from "./batch.ts";
import { diffLines } from "./diff.ts";
import type { Remediation } from "./types.ts";
import { gitUrlError, MAX_ZIP_BYTES, zipError } from "./validate.ts";

test("zip: ekstensi dan batas 50 MB", () => {
  assert.equal(zipError({ name: "a.ZIP", size: MAX_ZIP_BYTES }), null);
  assert.ok(zipError({ name: "a.zip", size: MAX_ZIP_BYTES + 1 }));
  assert.ok(zipError({ name: "a.tar.gz", size: 1 }));
});

test("URL Git mengikuti aturan kontrak", () => {
  assert.equal(gitUrlError("https://github.com/user/repo.git"), null);
  for (const bad of [
    "bukan url",
    "http://github.com/u/r",
    "https://t:x@github.com/u/r",
    "https://github.com:8443/u/r",
    "https://github.com/u/r?x=1",
    "https://github.com/u/r#a",
    "https://127.0.0.1/u/r",
    "https://github.com.evil.com/u/r",
    "https://github.com/user",
  ])
    assert.ok(gitUrlError(bad), bad);
});

test("diff menandai baris yang berubah", () => {
  assert.deepEqual(
    diffLines("a\nb\nc", "a\nx\nc").map((l) => l.type),
    ["same", "removed", "added", "same"],
  );
});

test("batch berhenti saat kuota habis; template dan gagal tidak memakai kuota", async () => {
  const targets = ["llm1", "gagal", "template", "llm2", "llm3"].map((key) => ({ key }));
  const states = new Map<string, string>();
  let spent = 0;
  await runBatch(
    targets,
    2,
    async ({ key }) => (key === "gagal" ? null : ({ source: key === "template" ? "static_template" : "llm" } as Remediation)),
    (key, state) => states.set(key, state.status),
    () => spent++,
  );
  assert.equal(spent, 2);
  assert.deepEqual([...states.values()], ["done", "failed", "done", "done", "quota"]);
});
