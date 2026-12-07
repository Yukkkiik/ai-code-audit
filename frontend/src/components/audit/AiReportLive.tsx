"use client";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { useRemediations } from "@/components/audit/useRemediations";
import { QuotaModal, RemediationModal } from "@/components/modals/RemediationModal";
import { Badge, btn, card, SeverityBadge } from "@/components/ui";
import { useSession } from "@/components/ui/Session";
import { ApiError } from "@/lib/api";
import { collectTargets, requestRemediation, type RemediationTarget } from "@/lib/remediation";
import type { Audit, Remediation } from "@/lib/types";

const hasResults = (status: string) => status === "completed" || status === "partial";

// Rekomendasi AI untuk audit nyata (10.7): satu POST per temuan/kerentanan, berurutan dari keparahan tertinggi, sampai kuota habis.
export function AiReportLive({ audit }: { audit: Audit }) {
  const { loggedIn, openLogin, quota, recommendations, requesting, requestAll, refresh } = useSession();
  const remediations = useRemediations(audit.id, true);
  const [targets, setTargets] = useState<RemediationTarget[]>([]);
  const [open, setOpen] = useState<{ title: string; result: Remediation } | null>(null);
  const [exhausted, setExhausted] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!hasResults(audit.sast.status) && !hasResults(audit.sca.status)) return null;

  if (!loggedIn)
    return (
      <section className={card}>
        <h2 className="font-semibold">Rekomendasi AI</h2>
        <p className="mt-1 text-sm text-muted">Login untuk meminta rekomendasi perbaikan bagi temuan dan kerentanan dependensi.</p>
        <button className={`${btn.secondary} mt-3`} onClick={openLogin}><Sparkles size={16} />Login untuk rekomendasi perbaikan</button>
      </section>
    );

  if (remediations.notOwned)
    return (
      <section className={card}>
        <h2 className="font-semibold">Rekomendasi AI</h2>
        <p className="mt-1 text-sm text-muted">Audit ini dibuat sebagai tamu. Rekomendasi AI hanya tersedia untuk audit yang dibuat saat login; memindahkan audit tamu ke akun belum tersedia.</p>
      </section>
    );

  const ready = remediations.state.status === "ready";
  const settled = targets.filter((t) => ["done", "failed", "quota"].includes(recommendations[t.key]?.status ?? "")).length;
  const total = remediations.byKey.size;

  const start = async () => {
    if (quota.remaining === 0) return setExhausted(true);
    setError(null);
    setPreparing(true);
    try {
      const next = await collectTargets(audit.id, quota.remaining, new Set(remediations.byKey.keys()));
      setTargets(next);
      if (next.length > 0) await requestAll(next, (target) => requestRemediation(audit.id, target));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Target rekomendasi gagal dimuat.");
    } finally {
      setPreparing(false);
    }
    // Kuota di server yang menentukan: ambil ulang setelah batch.
    await refresh();
  };

  return (
    <section className={card}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Rekomendasi AI</h2>
        <button className={btn.primary} disabled={!ready || requesting || preparing} onClick={() => void start()}>
          <Sparkles size={16} />{preparing || requesting ? "Memproses…" : "Minta rekomendasi"}
        </button>
      </div>
      <p role="status" className="mt-2 text-sm text-muted">
        {remediations.state.status === "loading" && "Memuat rekomendasi sebelumnya…"}
        {remediations.state.status === "error" && remediations.state.message}
        {requesting && `Memproses ${settled} dari ${targets.length} target. Tiap permintaan ke AI bisa 20–60 detik; tab jangan ditutup. `}
        {ready && `${total} rekomendasi tersedia. Sisa kuota ${quota.remaining} dari ${quota.limit}; tiap permintaan memakai paling banyak 1. Diproses dari keparahan tertinggi, SAST dan SCA bersama.`}
      </p>
      {remediations.state.status === "error" && <button className={`${btn.secondary} mt-2`} onClick={remediations.reload}>Coba lagi</button>}
      <p className="mt-1 text-xs text-muted">Saran bersifat advisory, tidak diterapkan otomatis, dan wajib ditinjau developer. Rekomendasi sebelumnya dibuka dari tombol &quot;Lihat rekomendasi&quot; di halaman SAST dan SCA.</p>
      {error && <p role="alert" className="mt-2 text-sm text-pink-ink">{error}</p>}
      {targets.length > 0 && (
        <ul className="mt-3 divide-y divide-line">
          {targets.map((t) => {
            const state = recommendations[t.key];
            return (
              <li key={t.key} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span className="min-w-0 flex-1 basis-60"><span className="block break-words text-sm font-semibold">{t.title}</span><span className="block break-all font-mono text-xs text-muted">{t.location}</span></span>
                <SeverityBadge severity={t.severity} />
                {state?.status === "done" ? (
                  <button className={btn.secondary} onClick={() => setOpen({ title: t.title, result: state.result })}>Lihat</button>
                ) : (
                  <Badge>{state?.status === "loading" ? "diproses" : state?.status === "failed" ? "gagal, kuota utuh" : state?.status === "quota" ? "menunggu kuota" : "antre"}</Badge>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {open && <RemediationModal title={open.title} result={open.result} onClose={() => setOpen(null)} />}
      {exhausted && <QuotaModal onClose={() => setExhausted(false)} />}
    </section>
  );
}
