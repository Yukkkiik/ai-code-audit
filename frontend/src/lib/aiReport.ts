import { ApiError, apiFetch } from "./api.ts";
import { isAuditId } from "./audit.ts";
import type { AiReport, AiReportCoverage } from "./types.ts";

// Backend sinkron (D-11): satu panggilan menunggu LLM sampai AI_TIMEOUT_SECONDS (250 dtk di lokal). Batas klien harus lebih besar,
// kalau tidak browser memutus request yang masih berjalan di server (kuota tetap terpakai). Sinkron dengan proxyTimeout di next.config.ts.
export const AI_REPORT_TIMEOUT_MS = 300_000;

function path(auditId: string) {
  // ID masuk ke path: tolak yang bukan ULID sebelum request.
  if (!isAuditId(auditId)) throw new ApiError(404, "NOT_FOUND", "Audit tidak ditemukan.");
  return `/audits/${auditId}/ai-report`;
}

// Hanya user pemilik audit (A-49): sengaja tanpa X-Guest-Token. Satu panggilan = satu rekomendasi gabungan SAST + SCA = paling banyak 1 kuota.
export async function requestAiReport(auditId: string): Promise<AiReport> {
  const { data } = await apiFetch<AiReport>(path(auditId), { method: "POST", timeoutMs: AI_REPORT_TIMEOUT_MS });
  return data;
}

// null = belum ada. 404 juga dipakai backend untuk audit milik orang lain/guest; keduanya tampil sebagai "belum ada" di sini,
// dan POST yang membedakannya.
export async function getAiReport(auditId: string): Promise<AiReport | null> {
  // Di luar try: ID tidak valid adalah kesalahan pemanggil, bukan "belum ada".
  const url = path(auditId);
  try {
    return (await apiFetch<AiReport>(url)).data;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404 && e.code === "NOT_FOUND") return null;
    throw e;
  }
}

export type AiReportErrorKind = "quota" | "in_progress" | "not_ready" | "nothing" | "failed" | "not_owned" | "auth" | "network" | "other";

// Pesan ditulis di sini (bukan dari server) agar teks penyedia/exception tidak pernah sampai ke layar.
export function aiReportError(e: unknown): { kind: AiReportErrorKind; message: string } {
  if (!(e instanceof ApiError)) return { kind: "other", message: "Rekomendasi gagal dimuat. Coba lagi." };
  switch (e.code) {
    case "AI_QUOTA_EXCEEDED":
      return { kind: "quota", message: "Kuota AI harian Anda sudah habis." };
    case "AI_REPORT_IN_PROGRESS":
      return { kind: "in_progress", message: "Rekomendasi untuk audit ini sedang diproses." };
    case "AUDIT_NOT_READY":
      return { kind: "not_ready", message: "Pemindaian belum selesai, rekomendasi belum dapat dibuat." };
    case "VALIDATION_FAILED":
      return { kind: "nothing", message: "Tidak ada temuan atau kerentanan untuk dibuatkan rekomendasi." };
    case "UPSTREAM_ERROR":
    case "UPSTREAM_TIMEOUT":
      return { kind: "failed", message: "Layanan AI gagal memberikan jawaban. Kuota Anda dikembalikan; coba lagi sebentar lagi." };
    case "NETWORK":
      return { kind: "network", message: "Koneksi terputus. Server mungkin masih memproses; muat ulang halaman untuk memeriksa hasilnya sebelum mencoba lagi." };
    case "UNAUTHENTICATED":
      return { kind: "auth", message: "Sesi login berakhir. Login lagi untuk meminta rekomendasi." };
    case "NOT_FOUND":
      return { kind: "not_owned", message: "Rekomendasi AI hanya tersedia untuk audit yang dibuat saat login." };
    default:
      return { kind: "other", message: "Rekomendasi gagal dimuat. Coba lagi." };
  }
}

// Tahap tanpa hasil (null) bukan 0; 0 temuan bukan berarti aman.
export function describeAiCoverage(c: AiReportCoverage): string[] {
  const sast = c.sast === null
    ? "SAST: tahap ini tidak punya hasil."
    : c.sast.findings_total === 0
      ? "SAST: 0 temuan; hasil kosong bukan jaminan aman."
      : `SAST: ${c.sast.findings_included} dari ${c.sast.findings_total} temuan dianalisis.`;
  const sca = c.sca === null
    ? "SCA: tahap ini tidak punya hasil."
    : c.sca.advisories_total === 0
      ? "SCA: tidak ada kerentanan dependensi di OSV.dev; hasil kosong bukan jaminan aman."
      : `SCA: ${c.sca.advisories_included} dari ${c.sca.advisories_total} advisori unik dianalisis (${c.sca.vulnerability_rows_total} kerentanan dependensi).`;
  return [sast, sca];
}
