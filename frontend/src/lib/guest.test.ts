import assert from "node:assert/strict";
import { test } from "node:test";
import { getGuestToken, saveGuestToken } from "./guest.ts";

const memory = () => {
  const map = new Map<string, string>();
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) };
};

test("token disimpan per audit dan tidak tertukar", () => {
  const store = memory();
  saveGuestToken("A", "t1", store);
  saveGuestToken("B", "t2", store);
  assert.equal(getGuestToken("A", store), "t1");
  assert.equal(getGuestToken("B", store), "t2");
  assert.equal(getGuestToken("C", store), null);
});

test("storage yang menolak akses tidak melempar", () => {
  const broken = {
    getItem: () => { throw new Error("denied"); },
    setItem: () => { throw new Error("denied"); },
  };
  assert.doesNotThrow(() => saveGuestToken("A", "t", broken));
  assert.equal(getGuestToken("A", broken), null);
});
