"use client";
import { useCallback } from "react";
import { SeverityGrid } from "@/components/audit/SeverityGrid";
import { useLoad } from "@/components/audit/useLoad";
import { btn } from "@/components/ui";
import { describeCoverage, getVulnerabilitySummary } from "@/lib/results";
import type { Audit } from "@/lib/types";

// Kerentanan dependensi per keparahan dan cakupan SCA dari backend. Daftar advisori ada di halaman Dependensi.
export function ScaSummary({ audit }: { audit: Audit }) {
  const hasData = audit.sca.status === "completed" || audit.sca.status === "partial";
  const load = useCallback(() => getVulnerabilitySummary(audit.id), [audit.id]);
  const { state, reload } = useLoad(load, hasData);

  if (!hasData) return <p className="mt-3 text-sm text-muted">Tidak diperiksa.</p>;
  if (state.status === "loading") return <div role="status" aria-label="Memuat ringkasan SCA" className="mt-3 h-20 animate-pulse rounded-2xl bg-surface" />;
  if (state.status === "error")
    return (
      <p role="alert" className="mt-3 text-sm text-pink-ink">
        {state.message} <button className={`${btn.secondary} ml-2`} onClick={reload}>Coba lagi</button>
      </p>
    );
  const { counts, scan } = state.data;
  return (
    <>
      <SeverityGrid counts={counts} />
      <div className="mt-3 text-sm text-muted">
        <ul>{describeCoverage(scan.coverage).map((line) => <li key={line}>{line}</li>)}</ul>
        {scan.note && scan.coverage.advisories > 0 && <p className="mt-1">{scan.note}</p>}
      </div>
    </>
  );
}
