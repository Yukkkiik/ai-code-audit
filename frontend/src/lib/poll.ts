import { ApiError } from "./api.ts";
import { getAudit, isFinal } from "./audit.ts";
import type { Audit } from "./types.ts";

export const MAX_FAILURES = 5;
// Job audit maksimal 600 detik (FLOWS.md §4); beri sedikit lebih.
export const MAX_DURATION_MS = 15 * 60 * 1000;

export type PollOutcome = "final" | "timeout" | "error" | "notfound" | "aborted";

// 2 detik, naik 0,5 detik per polling sampai 5 detik; gagal menggandakan jeda (maks 15 detik).
export function nextDelay(attempt: number, failures: number): number {
  const base = Math.min(2000 + attempt * 500, 5000);
  return failures > 0 ? Math.min(base * 2 ** failures, 15000) : base;
}

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    if (signal.aborted) return resolve();
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => { clearTimeout(timer); resolve(); }, { once: true });
  });

type Options = {
  load: () => Promise<Audit>;
  onUpdate: (audit: Audit) => void;
  signal: AbortSignal;
  wait?: (ms: number, signal: AbortSignal) => Promise<void>;
  now?: () => number;
};

export async function pollAudit({ load, onUpdate, signal, wait = sleep, now = Date.now }: Options): Promise<PollOutcome> {
  const start = now();
  let attempt = 0;
  let failures = 0;
  while (!signal.aborted) {
    try {
      const audit = await load();
      if (signal.aborted) break;
      failures = 0;
      onUpdate(audit);
      if (isFinal(audit.status)) return "final";
    } catch (e) {
      if (signal.aborted) break;
      if (e instanceof ApiError && e.status === 404) return "notfound";
      if (++failures >= MAX_FAILURES) return "error";
    }
    if (now() - start > MAX_DURATION_MS) return "timeout";
    await wait(nextDelay(attempt++, failures), signal);
  }
  return "aborted";
}

export const pollById = (id: string, opts: Omit<Options, "load">) => pollAudit({ ...opts, load: () => getAudit(id) });
