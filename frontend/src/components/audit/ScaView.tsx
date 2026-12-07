"use client";
import { ExternalLink } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { useReadyAudit } from "@/components/audit/AuditProvider";
import { Boundary } from "@/components/audit/Boundary";
import { GuestCta } from "@/components/audit/GuestCta";
import { useLoad, type Load } from "@/components/audit/useLoad";
import { useRemediations } from "@/components/audit/useRemediations";
import { RemediationModal } from "@/components/modals/RemediationModal";
import { Badge, btn, card, Empty, Pagination, SeverityBadge, severityLabel } from "@/components/ui";
import { Modal } from "@/components/ui/Modal";
import { useSession } from "@/components/ui/Session";
import { dependencies as sampleDeps, scaScan, vulnerabilities as sampleVulns } from "@/lib/mock";
import { describeCoverage, describeDependencyCheck, getDependencies, getVulnerabilities, getVulnerabilityDetail, httpUrls, readableVectors } from "@/lib/results";
import type { Dependency, Remediation, ScaScanMeta, VulnerabilityItem } from "@/lib/types";

const DEP_PER_PAGE = 25;
const ADV_PER_PAGE = 15; // default backend
const SAMPLE_PER_PAGE = 3;
const depFilters = {
  scope: ["Cakupan", ["production", "development"]],
  relation: ["Relasi", ["direct", "transitive"]],
  version_status: ["Status versi", ["exact", "unresolved"]],
} as const;
type DepQuery = { scope: string; relation: string; version_status: string };
type Loaded<T> = { rows: T[]; lastPage: number; scan: ScaScanMeta | null };

const sampleScan: ScaScanMeta = { status: "completed", message: null, coverage: scaScan.coverage, note: scaScan.note };
const sampleEmptyScan: ScaScanMeta = { ...sampleScan, note: "Tidak ada dependensi yang diperiksa ke OSV.dev; ini bukan jaminan bebas kerentanan." };

export function ScaView({ empty }: { empty: boolean }) {
  const { audit, sample } = useReadyAudit();
  return (
    <div className="space-y-4">
      <GuestCta />
      <Dependencies auditId={audit.id} sample={sample} empty={empty} />
      <Advisories auditId={audit.id} sample={sample} empty={empty} />
    </div>
  );
}

function Dependencies({ auditId, sample, empty }: { auditId: string; sample: boolean; empty: boolean }) {
  const [query, setQuery] = useState<DepQuery>({ scope: "", relation: "", version_status: "" });
  const [page, setPage] = useState(1);
  const keys = Object.keys(depFilters) as (keyof typeof depFilters)[];
  const filtered = keys.some((k) => query[k]);

  const load = useCallback(async (): Promise<Loaded<Dependency>> => {
    const res = await getDependencies(auditId, { page, per_page: DEP_PER_PAGE, scope: query.scope || undefined, relation: query.relation || undefined, version_status: query.version_status || undefined });
    return { rows: res.data, lastPage: res.meta.last_page, scan: res.meta.scan };
  }, [auditId, page, query]);
  const real = useLoad(load, !sample);

  const sampleLoaded = useMemo<Loaded<Dependency>>(() => {
    const all = empty ? [] : sampleDeps.filter((d) => keys.every((k) => !query[k] || d[k] === query[k]));
    return { rows: all.slice((page - 1) * SAMPLE_PER_PAGE, page * SAMPLE_PER_PAGE), lastPage: Math.ceil(all.length / SAMPLE_PER_PAGE), scan: empty ? sampleEmptyScan : sampleScan };
  }, [empty, query, page, keys]);
  const state: Load<Loaded<Dependency>> = sample ? { status: "ready", data: sampleLoaded } : real.state;

  return (
    <section className={card}>
      <h2 className="font-semibold">Dependensi</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {keys.map((key) => (
          <label key={key} className="text-sm font-semibold">{depFilters[key][0]}
            <select value={query[key]} onChange={(e) => { setQuery({ ...query, [key]: e.target.value }); setPage(1); }} className="mt-1 w-full rounded-full border border-line bg-white px-4 py-2 font-normal hover:border-ink">
              <option value="">Semua</option>
              {depFilters[key][1].map((v) => <option key={v}>{v}</option>)}
            </select>
          </label>
        ))}
      </div>
      <div className="mt-3">
        <Boundary state={state} reload={real.reload}>
          {({ rows, lastPage, scan }) => (
            <>
              {scan && (
                <div className="mb-3 rounded-2xl bg-surface p-4 text-sm text-muted">
                  <ul>{describeCoverage(scan.coverage).map((line) => <li key={line}>{line}</li>)}</ul>
                  {scan.note && scan.coverage.advisories > 0 && <p className="mt-1">{scan.note}</p>}
                </div>
              )}
              {rows.length === 0 ? (
                filtered ? <p className="text-sm text-muted">Tidak ada dependensi yang cocok dengan filter.</p>
                  : <Empty title="Tidak ada dependensi tercatat">Pastikan repositori memuat package.json atau package-lock.json.</Empty>
              ) : (
                <div tabIndex={0} className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead className="text-muted"><tr>{["Paket", "Versi", "Cakupan", "Relasi", "Advisori"].map((h) => <th key={h} className="py-2 pr-3 font-semibold">{h}</th>)}</tr></thead>
                    <tbody className="divide-y divide-line">
                      {rows.map((d) => (
                        <tr key={d.id} className="hover:bg-surface">
                          <td className="break-all py-3 pr-3 font-semibold">{d.name}</td>
                          <td className="pr-3 font-mono text-xs">{d.version ?? <span title={d.unresolved_reason ?? undefined}>{d.declared_spec} (tanpa versi pasti)</span>}</td>
                          <td className="pr-3">{d.scope}</td><td className="pr-3">{d.relation}</td>
                          <td>{d.vulnerabilities_count === null ? <Badge tone="bg-amber-soft text-amber-ink">{describeDependencyCheck(d)}</Badge> : describeDependencyCheck(d)}</td>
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

function Advisories({ auditId, sample, empty }: { auditId: string; sample: boolean; empty: boolean }) {
  const [severity, setSeverity] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<VulnerabilityItem | null>(null);
  // Tombol "Lihat" hanya untuk rekomendasi yang sudah ada; meminta baru dilakukan dari Ringkasan.
  const remediations = useRemediations(auditId, !sample);
  const [open, setOpen] = useState<{ title: string; result: Remediation } | null>(null);

  const load = useCallback(async (): Promise<Loaded<VulnerabilityItem>> => {
    const res = await getVulnerabilities(auditId, { page, per_page: ADV_PER_PAGE, severity: severity || undefined });
    return { rows: res.data, lastPage: res.meta.last_page, scan: res.meta.scan };
  }, [auditId, page, severity]);
  const real = useLoad(load, !sample);

  const sampleLoaded = useMemo<Loaded<VulnerabilityItem>>(() => {
    const all = empty ? [] : sampleVulns.filter((v) => !severity || v.severity === severity);
    return { rows: all.slice((page - 1) * SAMPLE_PER_PAGE, page * SAMPLE_PER_PAGE), lastPage: Math.ceil(all.length / SAMPLE_PER_PAGE), scan: null };
  }, [empty, severity, page]);
  const state: Load<Loaded<VulnerabilityItem>> = sample ? { status: "ready", data: sampleLoaded } : real.state;

  return (
    <section className={card}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Advisori</h2>
        <select aria-label="Filter keparahan advisori" value={severity} onChange={(e) => { setSeverity(e.target.value); setPage(1); }} className="rounded-full border border-line bg-white px-4 py-2 text-sm hover:border-ink">
          <option value="">Semua keparahan</option>
          {(["critical", "high", "unknown", "medium", "low"] as const).map((s) => <option key={s} value={s}>{severityLabel[s]}</option>)}
        </select>
      </div>
      <p className="mt-2 text-xs text-muted">Satu baris = satu pasangan paket dan advisori; advisori yang sama dapat muncul pada beberapa paket.</p>
      <div className="mt-2">
        <Boundary state={state} reload={real.reload}>
          {({ rows, lastPage, scan }) => (
            <>
              {rows.length === 0 ? (
                <Empty title="Tidak ada advisori untuk ditampilkan"><strong>Hasil kosong bukan berarti aman.</strong></Empty>
              ) : (
                <ul className="divide-y divide-line">
                  {rows.map((v) => (
                    <li key={v.id} className="flex items-center gap-2">
                      <button onClick={() => setSelected(v)} className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl py-3 text-left hover:bg-surface">
                        <span className="min-w-0">
                          <span className="block break-words text-sm font-semibold">{v.summary ?? "Detail advisori tidak tersedia"}</span>
                          <span className="block break-all font-mono text-xs text-muted">{v.dependency.name}@{v.dependency.version} · {v.osv_id}</span>
                        </span>
                        <SeverityBadge severity={v.severity} />
                      </button>
                      {!sample && remediations.get("vulnerability", v.id) && <button className={btn.secondary} onClick={() => setOpen({ title: v.summary ?? v.osv_id, result: remediations.get("vulnerability", v.id)! })}>Lihat rekomendasi</button>}
                    </li>
                  ))}
                </ul>
              )}
              {scan?.note && <p className="mt-3 text-xs text-muted">{scan.note}</p>}
              <div className="mt-3"><Pagination page={page} total={lastPage} onChange={setPage} /></div>
            </>
          )}
        </Boundary>
      </div>
      {selected && <AdvisoryModal auditId={auditId} sample={sample} item={selected} onClose={() => setSelected(null)} />}
      {open && <RemediationModal title={open.title} result={open.result} onClose={() => setOpen(null)} />}
    </section>
  );
}

function AdvisoryModal({ auditId, sample, item, onClose }: { auditId: string; sample: boolean; item: VulnerabilityItem; onClose: () => void }) {
  const { loggedIn, openLogin } = useSession();
  // Guest tidak pernah meminta endpoint detail: details dan reference_urls hanya untuk user login.
  const wantDetail = loggedIn && item.detail_available;
  const load = useCallback(
    () => (sample ? Promise.resolve(sampleVulns.find((v) => v.id === item.id)!) : getVulnerabilityDetail(auditId, item.id)),
    [auditId, sample, item.id],
  );
  const { state, reload } = useLoad(load, wantDetail);

  return (
    <Modal title={item.osv_id} onClose={onClose} wide>
      <div className="space-y-3 text-sm">
        <div className="flex flex-wrap gap-2"><SeverityBadge severity={item.severity} />{item.aliases?.map((a) => <Badge key={a}>{a}</Badge>)}</div>
        <p className="font-semibold">{item.summary ?? "Detail advisori tidak tersedia"}</p>
        <p className="break-all font-mono text-xs">{item.dependency.name}@{item.dependency.version} · {item.dependency.scope} · {item.dependency.relation}</p>
        {item.published_at && <p className="text-xs text-muted">Dipublikasikan {new Date(item.published_at).toLocaleDateString("id-ID")}</p>}
        {!loggedIn ? (
          <div className="rounded-2xl bg-violet-soft p-4 text-violet-ink">
            <p>Login untuk melihat detail advisori, referensi, dan rekomendasi perbaikan.</p>
            <button className={`${btn.primary} mt-3`} onClick={openLogin}>Masuk dengan Google</button>
          </div>
        ) : !item.detail_available ? (
          <p className="text-muted">Detail advisori tidak berhasil diambil saat pemindaian.</p>
        ) : (
          <Boundary state={state} reload={reload}>
            {(detail) => (
              <>
                <p className="whitespace-pre-wrap break-words text-muted">{detail.details ?? "Detail advisori tidak tersedia."}</p>
                {readableVectors(detail.severity_vectors).map((v) => <p key={v} className="break-all font-mono text-xs text-muted">{v}</p>)}
                <ul>{httpUrls(detail.reference_urls ?? []).map((u) => (
                  <li key={u}><a href={u} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all text-blue-ink underline">{u}<ExternalLink size={14} /></a></li>
                ))}</ul>
                <p className="text-muted">Rekomendasi AI diminta dari tab Ringkasan.</p>
              </>
            )}
          </Boundary>
        )}
      </div>
    </Modal>
  );
}
