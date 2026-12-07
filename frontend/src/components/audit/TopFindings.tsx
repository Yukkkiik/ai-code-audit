"use client";
import Link from "next/link";
import { useCallback } from "react";
import { useLoad } from "@/components/audit/useLoad";
import { btn, SeverityBadge } from "@/components/ui";
import { getFindings } from "@/lib/results";
import type { Audit } from "@/lib/types";

const TOP = 5;

// Temuan SAST teratas (backend sudah mengurutkan dari yang paling parah). Hanya data deteksi, tanpa rekomendasi.
export function TopFindings({ audit }: { audit: Audit }) {
  const hasData = audit.sast.status === "completed" || audit.sast.status === "partial";
  const load = useCallback(() => getFindings(audit.id, { per_page: TOP }), [audit.id]);
  const { state, reload } = useLoad(load, hasData);

  if (!hasData) return <p className="mt-3 text-sm text-muted">SAST tidak diperiksa.</p>;
  if (state.status === "loading") return <div role="status" aria-label="Memuat temuan" className="mt-3 h-24 animate-pulse rounded-2xl bg-surface" />;
  if (state.status === "error")
    return (
      <div role="alert" className="mt-3 rounded-2xl bg-pink-soft p-4 text-sm text-pink-ink">
        {state.message} <button className={`${btn.secondary} ml-2`} onClick={reload}>Coba lagi</button>
      </div>
    );
  const { data, meta } = state.data;
  return (
    <>
      {data.length === 0 ? (
        <p className="mt-3 text-sm text-muted">Tidak ada temuan untuk ditampilkan.</p>
      ) : (
        <ul className="mt-2 divide-y divide-line">
          {data.map((f) => (
            <li key={f.id}>
              <Link href={`/audits/${audit.id}/sast`} className="flex items-center justify-between gap-3 rounded-xl py-3 hover:bg-surface">
                <span className="min-w-0">
                  <span className="block break-words text-sm font-semibold">{f.message}</span>
                  <span className="block break-all font-mono text-xs text-muted">{f.file_path}:{f.line_start} · {f.rule_id}</span>
                </span>
                <SeverityBadge severity={f.severity} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {meta.scan.note && <p className="mt-3 text-xs text-muted">{meta.scan.note}</p>}
    </>
  );
}
