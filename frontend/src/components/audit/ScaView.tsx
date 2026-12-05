"use client";
import { ExternalLink } from "lucide-react";
import { useState } from "react";
import { Badge, btn, card, Empty, Pagination, SeverityBadge, severityLabel } from "@/components/ui";
import { Modal } from "@/components/ui/Modal";
import { useSession } from "@/components/ui/Session";
import { dependencies, scaScan, vulnerabilities } from "@/lib/mock";
import type { Vulnerability } from "@/lib/types";

const PER_PAGE = 3;
const depFilters = {
  scope: ["Cakupan", ["production", "development"]],
  relation: ["Relasi", ["direct", "transitive"]],
  version_status: ["Status versi", ["exact", "unresolved"]],
} as const;

export function ScaView({ empty }: { empty: boolean }) {
  const { loggedIn, openLogin } = useSession();
  const [severity, setSeverity] = useState("");
  const [selected, setSelected] = useState<Vulnerability | null>(null);
  const [query, setQuery] = useState({ scope: "", relation: "", version_status: "" });
  const [depPage, setDepPage] = useState(1);
  const [page, setPage] = useState(1);
  const keys = Object.keys(depFilters) as (keyof typeof depFilters)[];
  const deps = dependencies.filter((d) => keys.every((k) => !query[k] || d[k] === query[k]));
  const advisories = empty ? [] : vulnerabilities.filter((v) => !severity || v.severity === severity);
  const c = scaScan.coverage;

  return (
    <div className="space-y-4">
      <p className="rounded-2xl bg-surface p-4 text-sm text-muted">
        {empty ? "Tidak ada dependensi yang diperiksa ke OSV.dev; ini bukan jaminan bebas kerentanan." : `${scaScan.note} Diperiksa ${c.checked} dari ${c.dependencies_total}; gagal ${c.check_failed}; tidak diperiksa ${c.not_checked}.`}
      </p>

      <section className={card}>
        <h2 className="font-semibold">Dependensi</h2>
        {empty ? <Empty title="Tidak ada dependensi tercatat">Pastikan repositori memuat package.json atau package-lock.json.</Empty> : (
          <>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {keys.map((key) => (
              <label key={key} className="text-sm font-semibold">{depFilters[key][0]}
                <select value={query[key]} onChange={(e) => { setQuery({ ...query, [key]: e.target.value }); setDepPage(1); }} className="mt-1 w-full rounded-full border border-line bg-white px-4 py-2 font-normal hover:border-ink">
                  <option value="">Semua</option>
                  {depFilters[key][1].map((v) => <option key={v}>{v}</option>)}
                </select>
              </label>
            ))}
          </div>
          {deps.length === 0 ? <p className="mt-3 text-sm text-muted">Tidak ada dependensi yang cocok dengan filter.</p> : (
          <div tabIndex={0} className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-muted"><tr>{["Paket", "Versi", "Cakupan", "Relasi", "Advisori"].map((h) => <th key={h} className="py-2 pr-3 font-semibold">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {deps.slice((depPage - 1) * PER_PAGE, depPage * PER_PAGE).map((d) => (
                  <tr key={d.id} className="hover:bg-surface">
                    <td className="py-3 pr-3 font-semibold">{d.name}</td>
                    <td className="pr-3 font-mono text-xs">{d.version ?? <span title={d.unresolved_reason ?? undefined}>{d.declared_spec} (tanpa versi pasti)</span>}</td>
                    <td className="pr-3">{d.scope}</td><td className="pr-3">{d.relation}</td>
                    <td>{d.vulnerabilities_count ?? <Badge tone="bg-amber-soft text-amber-ink">tidak diperiksa</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}
          <div className="mt-3"><Pagination page={depPage} total={Math.ceil(deps.length / PER_PAGE)} onChange={setDepPage} /></div>
          </>
        )}
      </section>

      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">Advisori</h2>
          <select aria-label="Filter keparahan advisori" value={severity} onChange={(e) => { setSeverity(e.target.value); setPage(1); }} className="rounded-full border border-line bg-white px-4 py-2 text-sm hover:border-ink">
            <option value="">Semua keparahan</option>
            {(["critical", "high", "unknown", "medium", "low"] as const).map((s) => <option key={s} value={s}>{severityLabel[s]}</option>)}
          </select>
        </div>
        {advisories.length === 0 ? <Empty title="Tidak ada advisori untuk ditampilkan">Hasil kosong bukan berarti aman.</Empty> : (
          <ul className="mt-2 divide-y divide-line">
            {advisories.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((v) => (
              <li key={v.id}>
                <button onClick={() => setSelected(v)} className="flex w-full items-center justify-between gap-3 rounded-xl py-3 text-left hover:bg-surface">
                  <span className="min-w-0"><span className="block text-sm font-semibold">{v.summary ?? "Detail advisori tidak tersedia"}</span><span className="block break-all font-mono text-xs text-muted">{v.dependency.name}@{v.dependency.version} · {v.osv_id}</span></span>
                  <SeverityBadge severity={v.severity} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3"><Pagination page={page} total={Math.ceil(advisories.length / PER_PAGE)} onChange={setPage} /></div>
      </section>

      {selected && (
        <Modal title={selected.osv_id} onClose={() => setSelected(null)} wide>
          <div className="space-y-3 text-sm">
            <div className="flex flex-wrap gap-2"><SeverityBadge severity={selected.severity} />{selected.aliases?.map((a) => <Badge key={a}>{a}</Badge>)}</div>
            <p className="font-semibold">{selected.summary ?? "Detail advisori tidak tersedia"}</p>
            <p className="font-mono text-xs">{selected.dependency.name}@{selected.dependency.version} · {selected.dependency.scope} · {selected.dependency.relation}</p>
            {loggedIn ? (
              <>
                <p className="whitespace-pre-wrap break-words text-muted">{selected.details ?? "Detail advisori tidak berhasil diambil."}</p>
                <ul>{selected.reference_urls.filter((u) => /^https?:\/\//.test(u)).map((u) => (
                  <li key={u}><a href={u} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all text-blue-ink underline">{u}<ExternalLink size={14} /></a></li>
                ))}</ul>
                <p className="text-muted">Rekomendasi AI untuk semua temuan ada di tab Ringkasan.</p>
              </>
            ) : (
              <div className="rounded-2xl bg-violet-soft p-4 text-violet-ink">
                <p>Login untuk melihat detail advisori, referensi, dan rekomendasi perbaikan.</p>
                <button className={`${btn.primary} mt-3`} onClick={openLogin}>Masuk dengan Google</button>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
