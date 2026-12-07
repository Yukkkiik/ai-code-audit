import { ApiError, apiFetch } from "./api.ts";
import { isAuditId } from "./audit.ts";
import { getFindings, getVulnerabilities } from "./results.ts";
import type { Remediation, Severity } from "./types.ts";

export type TargetType = "finding" | "vulnerability";
export type RemediationTarget = { key: string; type: TargetType; id: number; severity: Severity; title: string; location: string };

// Backend sinkron (D-11) dengan AI_TIMEOUT_SECONDS=60 + connect 5 dtk + margin; bawaan klien 15 dtk memutus request yang masih berjalan di server.
export const REMEDIATION_TIMEOUT_MS = 90_000;
const PER_PAGE = 100; // maksimum backend
const MAX_LIST_PAGES = 5;
// Urutan sama dengan ringkasan: kerentanan unknown di atas medium.
const ORDER: Severity[] = ["critical", "high", "unknown", "medium", "low", "info"];

export const remediationKey = (auditId: string, type: TargetType, id: number) => `${auditId}:${type}:${id}`;

function basePath(auditId: string) {
  // ID masuk ke path: tolak yang bukan ULID sebelum request.
  if (!isAuditId(auditId)) throw new ApiError(404, "NOT_FOUND", "Audit tidak ditemukan.");
  return `/audits/${auditId}/remediations`;
}

// Hanya user pemilik audit (A-49): sengaja tanpa X-Guest-Token. Sinkron; satu panggilan = satu target = paling banyak 1 kuota.
export async function requestRemediation(auditId: string, target: Pick<RemediationTarget, "type" | "id">): Promise<Remediation> {
  const body = target.type === "finding" ? { finding_id: target.id } : { vulnerability_id: target.id };
  const { data } = await apiFetch<Remediation>(basePath(auditId), { method: "POST", body, timeoutMs: REMEDIATION_TIMEOUT_MS });
  return data;
}

// Terbaru dulu. Hanya yang completed: baris gagal/ditolak validator tidak punya isi untuk ditampilkan.
export async function listRemediations(auditId: string): Promise<Remediation[]> {
  const rows: Remediation[] = [];
  for (let page = 1; page <= MAX_LIST_PAGES; page++) {
    const res = await apiFetch<Remediation[]>(`${basePath(auditId)}?page=${page}&per_page=${PER_PAGE}`);
    rows.push(...res.data);
    if (page >= (res.meta as { last_page: number }).last_page) break;
  }
  return rows.filter((r) => r.status === "completed");
}

// Target teratas yang belum punya rekomendasi: SAST lalu SCA per keparahan, berhenti saat `limit` terpenuhi.
export async function collectTargets(auditId: string, limit: number, skip: Set<string>): Promise<RemediationTarget[]> {
  const out: RemediationTarget[] = [];
  const take = async (fetchPage: (page: number) => Promise<{ rows: RemediationTarget[]; lastPage: number }>) => {
    for (let page = 1; out.length < limit; page++) {
      const { rows, lastPage } = await fetchPage(page);
      for (const t of rows) if (!skip.has(t.key) && out.length < limit) out.push(t);
      if (page >= lastPage) return;
    }
  };
  for (const severity of ORDER) {
    if (out.length >= limit) break;
    // Filter keparahan backend berbeda: SAST tanpa unknown, SCA tanpa info.
    if (severity !== "unknown")
      await take(async (page) => {
        const res = await getFindings(auditId, { page, per_page: PER_PAGE, severity });
        const rows = res.data.map((f) => ({ key: remediationKey(auditId, "finding", f.id), type: "finding" as const, id: f.id, severity: f.severity, title: f.message, location: `${f.file_path}:${f.line_start}` }));
        return { rows, lastPage: res.meta.last_page };
      });
    if (severity !== "info" && out.length < limit)
      await take(async (page) => {
        const res = await getVulnerabilities(auditId, { page, per_page: PER_PAGE, severity });
        const rows = res.data.map((v) => ({ key: remediationKey(auditId, "vulnerability", v.id), type: "vulnerability" as const, id: v.id, severity: v.severity, title: v.summary ?? v.osv_id, location: `${v.dependency.name}@${v.dependency.version}` }));
        return { rows, lastPage: res.meta.last_page };
      });
  }
  return out;
}
