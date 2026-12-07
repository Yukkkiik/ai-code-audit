import { ApiError } from "./api.ts";
import type { Remediation } from "./types.ts";

export type ItemState = { status: "done"; result: Remediation } | { status: "failed" } | { status: "quota" } | { status: "loading" };

// Kontrak: satu target per POST /remediations, dan hanya jawaban LLM yang memakai kuota.
export async function runBatch<T extends { key: string }>(
  targets: T[],
  quota: number,
  request: (target: T) => Promise<Remediation | null>,
  update: (key: string, state: ItemState) => void,
  onSpend: () => void,
  cancelled: () => boolean = () => false,
) {
  for (const target of targets) {
    if (cancelled()) return;
    if (quota <= 0) {
      update(target.key, { status: "quota" });
      continue;
    }
    update(target.key, { status: "loading" });
    // Kuota bisa habis di server walau hitungan klien masih sisa (mis. dipakai di tab lain).
    let serverQuotaGone = false;
    const result = await request(target).catch((e) => {
      serverQuotaGone = e instanceof ApiError && e.code === "AI_QUOTA_EXCEEDED";
      return null;
    });
    if (cancelled()) return;
    if (serverQuotaGone) {
      quota = 0;
      update(target.key, { status: "quota" });
      continue;
    }
    if (!result) {
      update(target.key, { status: "failed" });
      continue;
    }
    update(target.key, { status: "done", result });
    if (result.source === "llm") {
      quota--;
      onSpend();
    }
  }
}
