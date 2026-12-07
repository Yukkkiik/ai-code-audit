"use client";
import { Check, Circle, LoaderCircle, Minus, TriangleAlert, X } from "lucide-react";
import Link from "next/link";
import { AiReport } from "@/components/audit/AiReport";
import { AiReportLive } from "@/components/audit/AiReportLive";
import { useReadyAudit } from "@/components/audit/AuditProvider";
import { ScaSummary } from "@/components/audit/ScaSummary";
import { SeverityGrid } from "@/components/audit/SeverityGrid";
import { TopFindings } from "@/components/audit/TopFindings";
import { ExportButton } from "@/components/modals/ExportButton";
import { Badge, card, Empty, ErrorState, SeverityBadge } from "@/components/ui";
import { findings, vulnerabilities } from "@/lib/mock";
import type { AuditStatus, StageStatus } from "@/lib/types";

const statusLabel: Record<AuditStatus, string> = {
  queued: "Dalam antrean", ingesting: "Mengambil repositori", scanning: "Memindai",
  completed: "Selesai", partial: "Selesai sebagian", failed: "Gagal",
};
const stageLabel: Record<StageStatus, string> = {
  pending: "Menunggu", running: "Berjalan", completed: "Selesai", partial: "Sebagian", failed: "Gagal", skipped: "Dilewati",
};
const stageIcon = { pending: Circle, running: LoaderCircle, completed: Check, partial: TriangleAlert, failed: X, skipped: Minus };

export function StatusBadge({ status }: { status: AuditStatus }) {
  const tone = status === "completed" ? "bg-green-soft text-green-ink" : status === "failed" ? "bg-pink-soft text-pink-ink" : status === "partial" ? "bg-amber-soft text-amber-ink" : "bg-blue-soft text-blue-ink";
  return <Badge tone={tone}>{statusLabel[status]}</Badge>;
}

export function Summary() {
  const { audit, sample } = useReadyAudit();
  const running = ["queued", "ingesting", "scanning"].includes(audit.status);
  const by = audit.summary.findings_by_severity;
  // Temuan utama contoh hanya untuk audit contoh; audit nyata memakai TopFindings dan AiReportLive.
  const top = sample ? findings.slice(0, 3) : [];
  const sampleVulns = { critical: 0, high: 0, medium: 0, low: 0, unknown: 0, ...Object.fromEntries(Object.entries(Object.groupBy(vulnerabilities, (v) => v.severity)).map(([k, v]) => [k, v?.length ?? 0])) };

  return (
    <div className="space-y-4">
      <section className={card} aria-live="polite">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-semibold">Status pemindaian <StatusBadge status={audit.status} /></h2><ExportButton status={audit.status} /></div>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {([["SAST", audit.sast], ["SCA", audit.sca]] as const).map(([name, stage]) => {
            const Icon = stageIcon[stage.status];
            return (
              <li key={name} className="rounded-2xl bg-surface p-4">
                <p className="flex items-center gap-2 text-sm font-semibold"><Icon size={16} className={stage.status === "running" ? "animate-spin text-blue" : "text-muted"} />{name}: {stageLabel[stage.status]}</p>
                {/* Backend mengisi pesan tahap juga saat berhasil; merah hanya untuk gagal, kuning untuk sebagian. */}
                {stage.error && <p className={`mt-1 text-sm ${stage.status === "failed" ? "text-pink-ink" : stage.status === "partial" ? "text-amber-ink" : "text-muted"}`}>{stage.error}</p>}
              </li>
            );
          })}
        </ul>
        {running && <p className="mt-3 text-sm text-muted">Pemindaian berjalan di background.</p>}
      </section>

      {audit.status === "failed" && <ErrorState message={`${audit.error?.message ?? "Audit gagal."} (${audit.error?.code ?? "PROCESSING_FAILED"})`} />}

      {!running && audit.status !== "failed" && (
        <>
          <section className="grid gap-4 md:grid-cols-[1fr_2fr]">
            <div className="rounded-3xl bg-blue-soft p-6 text-blue-ink">
              <h2 className="text-sm">Skor kesehatan (SAST saja)</h2>
              <p className="text-5xl font-bold">{audit.health_score ?? "—"}</p>
              <p className="text-sm">{audit.health_score === null ? "Tidak dihitung" : { good: "Baik", fair: "Cukup", poor: "Buruk" }[audit.health_category!]}</p>
            </div>
            <div className={`${card} space-y-6`}>
              <div>
                <h2 className="font-semibold">Temuan SAST per keparahan</h2>
                {by ? <SeverityGrid counts={by} /> : <p className="mt-3 text-sm text-muted">Tidak diperiksa.</p>}
                {by && Object.values(by).every((n) => n === 0) && <p className="mt-3 text-sm"><strong>Tidak ada temuan yang tercatat. Ini bukan jaminan kode bebas kerentanan.</strong></p>}
              </div>
              <div>
                <h2 className="font-semibold">Kerentanan dependensi per keparahan</h2>
                {sample ? (
                  <>
                    <SeverityGrid counts={sampleVulns} />
                    {!!audit.summary.dependencies_unresolved && <p className="mt-3 text-sm text-muted">{audit.summary.dependencies_unresolved} paket tanpa versi pasti tidak diperiksa.</p>}
                  </>
                ) : <ScaSummary audit={audit} />}
              </div>
            </div>
          </section>

          <section className={card}>
            <h2 className="font-semibold">Temuan utama</h2>
            {!sample ? (
              <TopFindings audit={audit} />
            ) : !by ? (
              <p className="mt-3 text-sm text-muted">SAST tidak diperiksa.</p>
            ) : top.length === 0 ? (
              <Empty title="Tidak ada temuan yang tercatat">Ini bukan jaminan kode bebas kerentanan.</Empty>
            ) : (
              <ul className="mt-2 divide-y divide-line">
                {top.map((f) => (
                  <li key={f.id}>
                    <Link href={`/audits/${audit.id}/sast`} className="flex items-center justify-between gap-3 rounded-xl py-3 hover:bg-surface">
                      <span className="min-w-0"><span className="block text-sm font-semibold">{f.message}</span><span className="block break-all font-mono text-xs text-muted">{f.file_path}:{f.line_start} · {f.rule_id}</span></span>
                      <SeverityBadge severity={f.severity} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
          {sample ? <AiReport audit={audit} /> : <AiReportLive audit={audit} />}
        </>
      )}
    </div>
  );
}
