"use client";
import { Download, Printer, Sparkles } from "lucide-react";
import { useState } from "react";
import { QuotaModal, RemediationModal } from "@/components/modals/RemediationModal";
import { Badge, btn, card, SeverityBadge } from "@/components/ui";
import { useSession } from "@/components/ui/Session";
import { findings, mockRemediation, vulnerabilities, type RemediationTarget } from "@/lib/mock";
import type { Audit, Remediation, Severity } from "@/lib/types";

const order: Severity[] = ["critical", "high", "unknown", "medium", "low", "info"];
const hasResults = (status: string) => status === "completed" || status === "partial";

type Row = RemediationTarget & { severity: Severity; title: string; location: string };

function rowsFor(audit: Audit): Row[] {
  const sast: Row[] = hasResults(audit.sast.status)
    ? findings.map((f) => ({ key: `${audit.id}:finding:${f.id}`, finding: f, severity: f.severity, title: f.message, location: `${f.file_path}:${f.line_start}` }))
    : [];
  const sca: Row[] = hasResults(audit.sca.status)
    ? vulnerabilities.map((v) => ({ key: `${audit.id}:vulnerability:${v.id}`, vulnerability: v, severity: v.severity, title: v.summary ?? v.osv_id, location: `${v.dependency.name}@${v.dependency.version}` }))
    : [];
  return [...sast, ...sca].sort((a, b) => order.indexOf(a.severity) - order.indexOf(b.severity));
}

function download(audit: Audit, items: { row: Row; result: Remediation }[], total: number) {
  const data = {
    contoh: true,
    audit: { id: audit.id, repository_name: audit.repository_name },
    // Cakupan ditulis eksplisit agar laporan sebagian tidak terbaca lengkap.
    coverage: { total_targets: total, with_recommendation: items.length },
    remediations: items.map(({ row, result }) => ({ severity: row.severity, title: row.title, location: row.location, ...result })),
  };
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `rekomendasi-${audit.id}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

const mockRequest = (target: RemediationTarget) => new Promise<Remediation | null>((resolve) => setTimeout(() => resolve(mockRemediation(target)), 500));

// Hanya untuk audit contoh; audit nyata memakai AiReportLive.
export function AiReport({ audit }: { audit: Audit }) {
  const { loggedIn, openLogin, quota, recommendations, requesting, requestAll } = useSession();
  const [open, setOpen] = useState<{ title: string; result: Remediation } | null>(null);
  const [exhausted, setExhausted] = useState(false);
  const rows = rowsFor(audit);
  if (rows.length === 0) return null;

  if (!loggedIn)
    return (
      <section className={card}>
        <h2 className="font-semibold">Rekomendasi AI</h2>
        <p className="mt-1 text-sm text-muted">Login untuk meminta rekomendasi perbaikan bagi semua temuan sekaligus.</p>
        <button className={`${btn.secondary} mt-3`} onClick={openLogin}><Sparkles size={16} />Login untuk rekomendasi perbaikan</button>
      </section>
    );

  const done = rows.flatMap((row) => {
    const state = recommendations[row.key];
    return state?.status === "done" ? [{ row, result: state.result }] : [];
  });
  const pending = rows.filter((row) => recommendations[row.key]?.status !== "done");

  return (
    <section className={`${card} print-area`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Rekomendasi AI</h2>
        <div className="flex flex-wrap gap-2 print:hidden">
          <button className={btn.primary} disabled={requesting || pending.length === 0} onClick={() => (quota.remaining === 0 ? setExhausted(true) : void requestAll(pending, mockRequest))}>
            <Sparkles size={16} />{requesting ? "Memproses…" : done.length ? `Minta sisanya (${pending.length})` : `Minta semua (${pending.length})`}
          </button>
          <button className={btn.secondary} disabled={requesting || done.length === 0} onClick={() => download(audit, done, rows.length)}><Download size={16} />JSON</button>
          <button className={btn.secondary} disabled={requesting || done.length === 0} onClick={() => window.print()}><Printer size={16} />Cetak / PDF</button>
        </div>
      </div>
      <p className="mt-2 hidden break-all text-sm print:block">Data contoh · {audit.repository_name} · <span className="font-mono">{audit.id}</span></p>
      <p role="status" className="mt-2 text-sm text-muted">
        {done.length} dari {rows.length} temuan punya rekomendasi. Sisa kuota {quota.remaining} dari {quota.limit}; tiap temuan memakai paling banyak 1.
        {pending.length > quota.remaining && ` Kuota tidak cukup untuk semua; diproses dari keparahan tertinggi.`}
      </p>
      <p className="mt-1 text-xs text-muted">Saran bersifat advisory, tidak diterapkan otomatis, dan wajib ditinjau developer.</p>
      <ul className="mt-3 divide-y divide-line">
        {rows.map((row) => {
          const state = recommendations[row.key];
          return (
            <li key={row.key} className="py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="min-w-0 flex-1 basis-60"><span className="block text-sm font-semibold">{row.title}</span><span className="block break-all font-mono text-xs text-muted">{row.location}</span></span>
                <SeverityBadge severity={row.severity} />
                {state?.status === "done" ? (
                  <button className={`${btn.secondary} print:hidden`} onClick={() => setOpen({ title: row.title, result: state.result })}>Lihat</button>
                ) : (
                  <Badge>{state?.status === "loading" ? "diproses" : state?.status === "failed" ? "gagal, kuota utuh" : state?.status === "quota" ? "menunggu kuota" : "belum diminta"}</Badge>
                )}
              </div>
              {state?.status === "done" && (
                <div className="mt-2 hidden space-y-1 text-sm print:block">
                  {state.result.source === "static_template" && <p>Template, bukan jawaban AI.</p>}
                  <p><strong>Akar masalah:</strong> {state.result.root_cause}</p>
                  <p><strong>Dampak:</strong> {state.result.impact}</p>
                  <p><strong>Rekomendasi:</strong> {state.result.recommendation}</p>
                  <p><strong>Alasan:</strong> {state.result.rationale}</p>
                  <pre className="whitespace-pre-wrap font-mono text-xs">{state.result.original_code}</pre>
                  {state.result.suggested_code !== null && <pre className="whitespace-pre-wrap font-mono text-xs">Saran:{"\n"}{state.result.suggested_code}</pre>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {open && <RemediationModal title={open.title} result={open.result} onClose={() => setOpen(null)} sample />}
      {exhausted && <QuotaModal onClose={() => setExhausted(false)} />}
    </section>
  );
}
