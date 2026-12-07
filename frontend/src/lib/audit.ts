import { ApiError, apiFetch } from "./api.ts";
import { getGuestToken, saveGuestToken } from "./guest.ts";
import type { Audit, AuditCreated, AuditStatus, Page } from "./types.ts";

const ULID = /^[0-9A-HJKMNP-TV-Z]{26}$/i;
const FINAL: AuditStatus[] = ["completed", "partial", "failed"];

export const isAuditId = (id: string) => ULID.test(id);
export const isFinal = (status: AuditStatus) => FINAL.includes(status);

export const HISTORY_PER_PAGE = 15; // default backend

export type AuditInput = { kind: "zip"; file: File } | { kind: "git"; url: string };

export async function createAudit(input: AuditInput): Promise<Audit> {
  let body: FormData | Record<string, string>;
  if (input.kind === "zip") {
    body = new FormData();
    body.set("source_type", "zip");
    body.set("file", input.file);
  } else {
    body = { source_type: "git", repository_url: input.url };
  }
  const { data } = await apiFetch<AuditCreated>("/audits", { method: "POST", body });
  if (data.guest_token) saveGuestToken(data.audit.id, data.guest_token);
  return data.audit;
}

export async function getAudit(id: string): Promise<Audit> {
  // ID masuk ke path: tolak yang bukan ULID sebelum request.
  if (!isAuditId(id)) throw new ApiError(404, "NOT_FOUND", "Audit tidak ditemukan.");
  const { data } = await apiFetch<Audit>(`/audits/${id}`, { headers: guestHeaders(id) });
  return data;
}

// Riwayat milik akun login (server yang membatasi). Sengaja tanpa X-Guest-Token: audit tamu tidak punya pemilik akun.
export async function getAuditHistory(page: number): Promise<Page<Audit>> {
  const n = Number.isFinite(page) ? Math.max(1, Math.trunc(page)) : 1;
  const res = await apiFetch<Audit[]>(`/audits?page=${n}&per_page=${HISTORY_PER_PAGE}`);
  return res as unknown as Page<Audit>;
}

export function guestHeaders(id: string): Record<string, string> | undefined {
  const token = getGuestToken(id);
  return token ? { "X-Guest-Token": token } : undefined;
}

export function submitError(e: unknown): string {
  if (e instanceof ApiError) return e.details?.file?.[0] ?? e.details?.repository_url?.[0] ?? e.message;
  return "Audit tidak dapat dibuat. Coba lagi nanti.";
}
