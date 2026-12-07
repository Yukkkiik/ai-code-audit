import { ApiError, apiFetch } from "./api.ts";
import { guestHeaders, isAuditId } from "./audit.ts";
import type { Finding, Metric, Paginated, SastScanMeta, ScaCoverage, ScaScanMeta, VulnSeverity } from "./types.ts";

const VULN_SEVERITIES: VulnSeverity[] = ["critical", "high", "medium", "low", "unknown"];

type FindingQuery = { page?: number; per_page?: number; severity?: string; tool?: string; category?: string };

function path(id: string, resource: string, query: Record<string, string | number | undefined>) {
  // ID masuk ke path: tolak yang bukan ULID sebelum request.
  if (!isAuditId(id)) throw new ApiError(404, "NOT_FOUND", "Audit tidak ditemukan.");
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (value !== undefined) params.set(key, String(value));
  return `/audits/${id}/${resource}?${params}`;
}

export async function getFindings(id: string, query: FindingQuery = {}) {
  const res = await apiFetch<Finding[]>(path(id, "findings", query), { headers: guestHeaders(id) });
  return res as unknown as Paginated<Finding, SastScanMeta>;
}

export async function getMetrics(id: string, query: { scope: "file" | "function"; page?: number; per_page?: number }) {
  const res = await apiFetch<Metric[]>(path(id, "metrics", query), { headers: guestHeaders(id) });
  return res as unknown as Paginated<Metric, SastScanMeta>;
}

// Angka tool bernilai null bila tool tidak selesai; jangan ditulis 0.
export function describeTool(t: SastScanMeta["tools"][number]): string {
  if (t.status !== "completed" || t.files_scanned === null || t.findings_count === null) return `${t.tool} · tidak selesai`;
  return `${t.tool} · selesai · ${t.files_scanned} file · ${t.findings_count} temuan`;
}

// Jumlah kerentanan per keparahan = meta.total tiap filter `severity`; tanpa endpoint baru. Daftar advisori ada di 10.6.
export async function getVulnerabilitySummary(id: string): Promise<{ counts: Record<VulnSeverity, number>; scan: ScaScanMeta }> {
  const results = await Promise.all(
    VULN_SEVERITIES.map((severity) => apiFetch<unknown[]>(path(id, "vulnerabilities", { per_page: 1, severity }), { headers: guestHeaders(id) })),
  );
  const meta = results.map((r) => r.meta as { total: number; scan: ScaScanMeta });
  const counts = Object.fromEntries(VULN_SEVERITIES.map((s, i) => [s, meta[i].total])) as Record<VulnSeverity, number>;
  return { counts, scan: meta[0].scan };
}

// Teks cakupan tidak pernah menyebut "aman"/"bersih": hasil kosong dan dependensi tak diperiksa dibedakan.
export function describeCoverage(c: ScaCoverage): string[] {
  const lines = [`${c.checked} dari ${c.dependencies_total} dependensi diperiksa ke OSV.`];
  if (c.not_checked > 0) lines.push(`${c.not_checked} tidak diperiksa${c.unresolved > 0 ? ` (${c.unresolved} tanpa versi pasti)` : ""}.`);
  if (c.check_failed > 0) lines.push(`${c.check_failed} gagal diperiksa.`);
  if (c.advisories === 0) lines.push("Tidak ada kerentanan dependensi ditemukan di OSV.dev. Ini bukan jaminan bebas kerentanan.");
  // Satu baris = pasangan (dependensi, advisori): advisori yang sama di beberapa paket dihitung per paket.
  else lines.push(`${c.advisories} kerentanan dependensi ditemukan${c.advisories_without_detail > 0 ? `, ${c.advisories_without_detail} tanpa detail` : ""}.`);
  return lines;
}
