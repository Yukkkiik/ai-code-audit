import assert from "node:assert/strict";
import { test } from "node:test";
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
