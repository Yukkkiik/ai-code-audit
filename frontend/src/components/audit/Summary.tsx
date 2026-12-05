"use client";
import { Check, Circle, LoaderCircle, Minus, TriangleAlert, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AiReport } from "@/components/audit/AiReport";
import { ExportButton } from "@/components/modals/ExportButton";
import { Badge, card, Empty, ErrorState, SeverityBadge, severityLabel } from "@/components/ui";
import { findings } from "@/lib/mock";
import type { Audit, AuditStatus, FindingSeverity, StageStatus } from "@/lib/types";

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

// Simulasi urutan status kontrak untuk audit baru. Integrasi: polling GET /audits/{id}.
function useSimulated(audit: Audit, simulate: boolean): Audit {
  const [step, setStep] = useState(simulate ? 0 : 3);
  useEffect(() => {
    if (step >= 3) return;
    const timer = window.setTimeout(() => setStep(step + 1), step === 2 ? 4000 : 2000);
    return () => clearTimeout(timer);
  }, [step]);
  if (step >= 3) return audit;
  const stage = { status: step === 2 ? "running" : "pending", error: null } as const;
  return {
    ...audit, status: (["queued", "ingesting", "scanning"] as const)[step], sast: stage, sca: stage,
    health_score: null, health_category: null,
    summary: { findings_by_severity: null, dependencies_total: null, dependencies_unresolved: null, vulnerabilities_total: null },
  };
}

export function Summary({ audit: source, simulate, empty }: { audit: Audit; simulate: boolean; empty: boolean }) {
  const audit = useSimulated(source, simulate);
  const router = useRouter();
  const done = simulate && audit === source;
  useEffect(() => {
    if (done) router.replace(`/audits/${source.id}`, { scroll: false });
  }, [done, router, source.id]);
  const running = ["queued", "ingesting", "scanning"].includes(audit.status);
  const by = empty ? { critical: 0, high: 0, medium: 0, low: 0, info: 0 } : audit.summary.findings_by_severity;
  const top = empty ? [] : findings.slice(0, 3);
  const vulnTotal = empty && audit.summary.vulnerabilities_total !== null ? 0 : audit.summary.vulnerabilities_total;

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
                {stage.error && <p className="mt-1 text-sm text-pink-ink">{stage.error}</p>}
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
              <p className="text-5xl font-bold">{empty ? "—" : (audit.health_score ?? "—")}</p>
              <p className="text-sm">{empty || audit.health_score === null ? "Tidak dihitung" : { good: "Baik", fair: "Cukup", poor: "Buruk" }[audit.health_category!]}</p>
            </div>
            <div className={card}>
              <h2 className="font-semibold">Temuan SAST per keparahan</h2>
              {by ? (
                <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {(Object.keys(by) as FindingSeverity[]).map((key) => (
                    <div key={key} className="rounded-2xl bg-surface p-3"><dt className="text-xs text-muted">{severityLabel[key]}</dt><dd className="text-2xl font-bold">{by[key]}</dd></div>
                  ))}
                </dl>
              ) : <p className="mt-3 text-sm text-muted">Tidak diperiksa.</p>}
              <p className="mt-4 text-sm">Kerentanan dependensi: <strong>{vulnTotal ?? "tidak diperiksa"}</strong></p>
              {!empty && !!audit.summary.dependencies_unresolved && <p className="text-sm text-muted">{audit.summary.dependencies_unresolved} paket tanpa versi pasti tidak diperiksa.</p>}
            </div>
          </section>

          <section className={card}>
            <h2 className="font-semibold">Temuan utama</h2>
            {!by ? (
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
          {!empty && <AiReport audit={audit} />}
        </>
      )}
    </div>
  );
}
