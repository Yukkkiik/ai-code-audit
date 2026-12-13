import { ApiError, apiDownload } from "./api.ts";
import { guestHeaders, isAuditId } from "./audit.ts";
import type { AuditStatus } from "./types.ts";

export type ReportFormat = "pdf" | "json";

const TYPE: Record<ReportFormat, string> = { pdf: "application/pdf", json: "application/json" };
// Lebih lama dari bawaan 15 dtk: laporan dibuat saat diminta dan JSON memuat seluruh baris hasil.
const REPORT_TIMEOUT_MS = 60_000;

export const canExport = (status: AuditStatus) => status === "completed" || status === "partial";
export const reportFilename = (auditId: string, format: ReportFormat) => `auditkode-${auditId}.${format}`;
// Audit contoh tidak punya laporan di server, untuk siapa pun.
export const exportAvailability = (status: AuditStatus, sample: boolean) => (sample ? "sample" : canExport(status) ? "ready" : "not_ready");

// Pemilik audit (cookie sesi) atau pemegang guest token (A-62): token dikirim bila audit dibuat sebagai tamu di browser ini.
export async function getReport(auditId: string, format: ReportFormat): Promise<Blob> {
  // ID masuk ke path: tolak yang bukan ULID sebelum request.
  if (!isAuditId(auditId)) throw new ApiError(404, "NOT_FOUND", "Audit tidak ditemukan.");
  const blob = await apiDownload(`/audits/${auditId}/report.${format}`, TYPE[format], REPORT_TIMEOUT_MS, guestHeaders(auditId));
  if (format === "json") {
    // Berkas terpotong di jalan (mis. proxy) tidak boleh tersimpan sebagai laporan.
    try {
      JSON.parse(await blob.text());
    } catch {
      throw new ApiError(200, "BAD_RESPONSE", "Laporan tidak lengkap.");
    }
  }
  return blob;
}

export type ReportError = { kind: "auth" | "not_owned" | "other"; message: string };

// Pesan ditulis di sini, bukan dari server: 409 backend berbunyi "belum selesai" juga untuk audit yang gagal.
export function reportError(e: unknown): ReportError {
  const { status, code } = e instanceof ApiError ? e : { status: -1, code: "" };
  if (status === 401) return { kind: "auth", message: "Sesi login berakhir. Login lagi untuk mengunduh laporan." };
  if (status === 404) return { kind: "not_owned", message: "Laporan tidak ditemukan atau Anda tidak punya akses ke audit ini." };
  if (status === 409) return { kind: "other", message: "Laporan hanya tersedia untuk audit yang selesai atau selesai sebagian." };
  if (status === 429) return { kind: "other", message: "Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi." };
  if (status >= 500) return { kind: "other", message: "Server gagal membuat laporan. Coba lagi nanti." };
  if (code === "NETWORK") return { kind: "other", message: "Koneksi terputus atau terlalu lama. Periksa jaringan lalu coba lagi." };
  if (code === "BAD_RESPONSE") return { kind: "other", message: "Laporan yang diterima tidak lengkap dan tidak disimpan. Coba lagi." };
  return { kind: "other", message: "Laporan gagal diunduh. Coba lagi." };
}
