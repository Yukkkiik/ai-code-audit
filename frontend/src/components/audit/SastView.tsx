"use client";
import { useState } from "react";
import { Badge, card, Empty, Pagination, SeverityBadge, severityLabel } from "@/components/ui";
import { findings, metrics, sastScan } from "@/lib/mock";

const PER_PAGE = 3;
const METRICS_PER_PAGE = 2;
const filters = {
  severity: ["critical", "high", "medium", "low", "info"],
  tool: ["semgrep", "eslint"],
  category: ["security", "quality", "best_practice"],
} as const;
const filterLabel = { severity: "Keparahan", tool: "Tool", category: "Kategori" };

export function SastView({ empty }: { empty: boolean }) {
  const [query, setQuery] = useState({ severity: "", tool: "", category: "" });
  const [page, setPage] = useState(1);
  const [scope, setScope] = useState<"file" | "function">("file");
  const [metricPage, setMetricPage] = useState(1);
  const keys = Object.keys(filters) as (keyof typeof filters)[];
  const rows = empty ? [] : findings.filter((f) => keys.every((k) => !query[k] || f[k] === query[k]));
  const metricRows = empty ? [] : metrics.filter((m) => m.scope === scope);

  return (
    <div className="space-y-4">
      <p className="rounded-2xl bg-surface p-4 text-sm text-muted">
        {empty ? "Semgrep: 0 temuan. ESLint: 0 temuan. Ini bukan jaminan bebas kerentanan." : `${sastScan.note} Hasil kosong bukan berarti aman.`}
      </p>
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

      {rows.length === 0 ? (
        <Empty title="Tidak ada temuan untuk ditampilkan">Ubah filter bila ada. Hasil kosong bukan berarti aman.</Empty>
      ) : (
        <ul className="space-y-3">
          {rows.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((f) => (
            <li key={f.id} className={card}>
              <div className="flex flex-wrap items-center gap-2"><SeverityBadge severity={f.severity} /><Badge>{f.tool}</Badge><Badge>{f.category}</Badge>{f.cwe && <Badge>{f.cwe}</Badge>}</div>
              <h2 className="mt-3 font-semibold">{f.message}</h2>
              <p className="break-all font-mono text-xs text-muted">{f.file_path}:{f.line_start} · {f.rule_id}</p>
              <pre tabIndex={0} className="my-3 overflow-x-auto rounded-2xl bg-surface p-3 font-mono text-xs">{f.code_snippet}</pre>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={page} total={Math.ceil(rows.length / PER_PAGE)} onChange={setPage} />

      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">Metrik kode</h2>
          <div role="group" aria-label="Cakupan metrik" className="flex gap-1">
            {(["file", "function"] as const).map((s) => (
              <button key={s} aria-pressed={scope === s} onClick={() => { setScope(s); setMetricPage(1); }} className={`rounded-full px-3 py-1 text-sm ${scope === s ? "bg-ink text-white" : "hover:bg-surface"}`}>{s === "file" ? "File" : "Fungsi"}</button>
            ))}
          </div>
        </div>
        {scope === "function" && <p className="mt-2 text-xs text-muted">Hanya fungsi berkompleksitas tertinggi yang disimpan.</p>}
        {metricRows.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Tidak ada metrik tersimpan; ini bukan indikasi kompleksitas rendah.</p>
        ) : (
          <div tabIndex={0} className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-muted"><tr>{["Lokasi", "LOC", "SLOC", "Kompleksitas", "Maintainability"].map((h) => <th key={h} className="py-2 pr-3 font-semibold">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {metricRows.slice((metricPage - 1) * METRICS_PER_PAGE, metricPage * METRICS_PER_PAGE).map((m) => (
                  <tr key={`${m.file_path}:${m.function_name}`} className="hover:bg-surface">
                    <td className="py-2 pr-3 font-mono text-xs">{m.file_path}{m.function_name && ` · ${m.function_name}()`}</td>
                    <td>{m.loc}</td><td>{m.sloc}</td><td>{m.cyclomatic_complexity}</td><td>{m.maintainability_index ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-3"><Pagination page={metricPage} total={Math.ceil(metricRows.length / METRICS_PER_PAGE)} onChange={setMetricPage} /></div>
      </section>
    </div>
  );
}
