"use client";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { useReadyAudit } from "@/components/audit/AuditProvider";
import { useLoad, type Load } from "@/components/audit/useLoad";
import { useSession } from "@/components/ui/Session";
import { Badge, btn, card, Empty, Pagination, SeverityBadge, severityLabel } from "@/components/ui";
import { findings as sampleFindings, metrics as sampleMetrics, sastScan } from "@/lib/mock";
import { describeTool, getFindings, getMetrics } from "@/lib/results";
import type { Finding, Metric, SastScanMeta } from "@/lib/types";

const PER_PAGE = 15; // default backend
const SAMPLE_PER_PAGE = 3;
const SAMPLE_METRICS_PER_PAGE = 2;
const filters = {
  severity: ["critical", "high", "medium", "low", "info"],
  tool: ["semgrep", "eslint"],
  category: ["security", "quality", "best_practice"],
} as const;
const filterLabel = { severity: "Keparahan", tool: "Tool", category: "Kategori" };
type Query = { severity: string; tool: string; category: string };
type Loaded<T> = { rows: T[]; lastPage: number; scan: Pick<SastScanMeta, "note" | "tools"> | null };

// Loading, error + "Coba lagi" per bagian agar gagal satu tidak menyembunyikan yang lain.
function Boundary<T>({ state, reload, children }: { state: Load<T>; reload: () => void; children: (data: T) => ReactNode }) {
  if (state.status === "loading") return <div role="status" aria-label="Memuat" className="h-32 animate-pulse rounded-3xl bg-surface" />;
  if (state.status === "error")
    return (
      <div role="alert" className="rounded-3xl bg-pink-soft p-5 text-sm text-pink-ink">
        {state.message} <button className={`${btn.secondary} ml-2`} onClick={reload}>Coba lagi</button>
      </div>
    );
  return <>{children(state.data)}</>;
}

export function SastView({ empty }: { empty: boolean }) {
  const { audit, sample } = useReadyAudit();
  const { loggedIn, openLogin } = useSession();
  return (
    <div className="space-y-4">
      {!loggedIn && (
        <section className={`${card} flex flex-wrap items-center justify-between gap-3`}>
          <p className="text-sm text-muted">Halaman ini hanya menampilkan temuan. Rekomendasi perbaikan tersedia untuk pengguna yang login.</p>
          <button className={btn.primary} onClick={openLogin}>Login untuk rekomendasi perbaikan</button>
        </section>
      )}
      <Findings auditId={audit.id} sample={sample} empty={empty} />
      <MetricsTable auditId={audit.id} sample={sample} empty={empty} />
    </div>
  );
}

function Findings({ auditId, sample, empty }: { auditId: string; sample: boolean; empty: boolean }) {
  const [query, setQuery] = useState<Query>({ severity: "", tool: "", category: "" });
  const [page, setPage] = useState(1);
  const keys = Object.keys(filters) as (keyof typeof filters)[];

  const load = useCallback(async (): Promise<Loaded<Finding>> => {
    const res = await getFindings(auditId, { page, per_page: PER_PAGE, severity: query.severity || undefined, tool: query.tool || undefined, category: query.category || undefined });
    return { rows: res.data, lastPage: res.meta.last_page, scan: res.meta.scan };
  }, [auditId, page, query]);
  const real = useLoad(load, !sample);

  const sampleLoaded = useMemo<Loaded<Finding>>(() => {
    const all = empty ? [] : sampleFindings.filter((f) => keys.every((k) => !query[k] || f[k] === query[k]));
    return { rows: all.slice((page - 1) * SAMPLE_PER_PAGE, page * SAMPLE_PER_PAGE), lastPage: Math.ceil(all.length / SAMPLE_PER_PAGE), scan: empty ? null : sastScan };
  }, [empty, query, page, keys]);
  const state: Load<Loaded<Finding>> = sample ? { status: "ready", data: sampleLoaded } : real.state;

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        {keys.map((key) => (
          <label key={key} className="text-sm font-semibold">{filterLabel[key]}
            <select value={query[key]} onChange={(e) => { setQuery({ ...query, [key]: e.target.value }); setPage(1); }} className="mt-1 w-full rounded-full border border-line bg-white px-4 py-2 font-normal hover:border-ink">
              <option value="">Semua</option>
              {filters[key].map((v) => <option key={v} value={v}>{key === "severity" ? severityLabel[v as keyof typeof severityLabel] : v}</option>)}
            </select>
          </label>
        ))}
      </div>
      <Boundary state={state} reload={real.reload}>
        {({ rows, lastPage, scan }) => (
          <>
            {scan && (
              <div className="rounded-2xl bg-surface p-4 text-sm text-muted">
                {scan.note && <p>{scan.note}</p>}
                {scan.tools.length > 0 && <ul className="mt-1 font-mono text-xs">{scan.tools.map((t) => <li key={t.tool}>{describeTool(t)}</li>)}</ul>}
              </div>
            )}
            {rows.length === 0 ? (
              <Empty title="Tidak ada temuan untuk ditampilkan"><strong>Hasil kosong bukan berarti aman.</strong> Ubah filter bila ada.</Empty>
            ) : (
              <ul className="space-y-3">
                {rows.map((f) => (
                  <li key={f.id} className={card}>
                    <div className="flex flex-wrap items-center gap-2"><SeverityBadge severity={f.severity} /><Badge>{f.tool}</Badge><Badge>{f.category}</Badge>{f.cwe && <Badge>{f.cwe}</Badge>}</div>
                    <h2 className="mt-3 break-words font-semibold">{f.message}</h2>
                    <p className="break-all font-mono text-xs text-muted">{f.file_path}:{f.line_start} · {f.rule_id}</p>
                    <pre tabIndex={0} className="my-3 overflow-x-auto rounded-2xl bg-surface p-3 font-mono text-xs">{f.code_snippet}</pre>
                  </li>
                ))}
              </ul>
            )}
            <Pagination page={page} total={lastPage} onChange={setPage} />
          </>
        )}
      </Boundary>
    </>
  );
}

function MetricsTable({ auditId, sample, empty }: { auditId: string; sample: boolean; empty: boolean }) {
  const [scope, setScope] = useState<"file" | "function">("file");
  const [page, setPage] = useState(1);

  const load = useCallback(async (): Promise<Loaded<Metric>> => {
    const res = await getMetrics(auditId, { scope, page, per_page: PER_PAGE });
    return { rows: res.data, lastPage: res.meta.last_page, scan: null };
  }, [auditId, scope, page]);
  const real = useLoad(load, !sample);

  const sampleLoaded = useMemo<Loaded<Metric>>(() => {
    const all = empty ? [] : sampleMetrics.filter((m) => m.scope === scope);
    return { rows: all.slice((page - 1) * SAMPLE_METRICS_PER_PAGE, page * SAMPLE_METRICS_PER_PAGE), lastPage: Math.ceil(all.length / SAMPLE_METRICS_PER_PAGE), scan: null };
  }, [empty, scope, page]);
  const state: Load<Loaded<Metric>> = sample ? { status: "ready", data: sampleLoaded } : real.state;

  return (
    <section className={card}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Metrik kode</h2>
        <div role="group" aria-label="Cakupan metrik" className="flex gap-1">
          {(["file", "function"] as const).map((s) => (
            <button key={s} aria-pressed={scope === s} onClick={() => { setScope(s); setPage(1); }} className={`rounded-full px-3 py-1 text-sm ${scope === s ? "bg-ink text-white" : "hover:bg-surface"}`}>{s === "file" ? "File" : "Fungsi"}</button>
          ))}
        </div>
      </div>
      {scope === "function" && <p className="mt-2 text-xs text-muted">Hanya fungsi berkompleksitas tertinggi yang disimpan.</p>}
      <div className="mt-3">
        <Boundary state={state} reload={real.reload}>
          {({ rows, lastPage }) => (
            <>
              {rows.length === 0 ? (
                <p className="text-sm text-muted">Tidak ada metrik tersimpan; ini bukan indikasi kompleksitas rendah.</p>
              ) : (
                <div tabIndex={0} className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="text-muted"><tr>{["Lokasi", "LOC", "SLOC", "Kompleksitas", "Maintainability", "Halstead V"].map((h) => <th key={h} className="py-2 pr-3 font-semibold">{h}</th>)}</tr></thead>
                    <tbody className="divide-y divide-line">
                      {rows.map((m) => (
                        <tr key={`${m.file_path}:${m.function_name}:${m.line_start}`} className="hover:bg-surface">
                          <td className="break-all py-2 pr-3 font-mono text-xs">{m.file_path}{m.function_name && ` · ${m.function_name}()`}</td>
                          <td>{m.loc}</td><td>{m.sloc}</td><td>{m.cyclomatic_complexity}</td><td>{m.maintainability_index ?? "—"}</td><td>{m.halstead_volume ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="mt-3"><Pagination page={page} total={lastPage} onChange={setPage} /></div>
            </>
          )}
        </Boundary>
      </div>
    </section>
  );
}
