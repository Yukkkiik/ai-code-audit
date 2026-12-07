"use client";
import { Sparkles } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { AiReportView } from "@/components/audit/AiReportView";
import { useLoad } from "@/components/audit/useLoad";
import { QuotaModal } from "@/components/modals/QuotaModal";
import { btn, card } from "@/components/ui";
import { useSession } from "@/components/ui/Session";
import { aiReportError, getAiReport, requestAiReport, type AiReportErrorKind } from "@/lib/aiReport";
import { getGuestToken } from "@/lib/guest";
import type { Audit, AiReport } from "@/lib/types";

const hasResults = (status: string) => status === "completed" || status === "partial";
const WATCH_INTERVAL_MS = 5000;
const WATCH_MAX_TRIES = 60;

// Rekomendasi AI per audit nyata (A-51): satu tombol, satu hasil gabungan SAST + SCA, 1 kuota. Hasil yang sudah ada tampil tanpa kuota.
export function AiReportLive({ audit }: { audit: Audit }) {
  const { loggedIn, status, openLogin, quota, refresh } = useSession();
  const active = loggedIn && status === "ready" && (hasResults(audit.sast.status) || hasResults(audit.sca.status));
  const load = useCallback(() => getAiReport(audit.id), [audit.id]);
  const { state, reload } = useLoad(load, active);
  const [created, setCreated] = useState<AiReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [watching, setWatching] = useState(false);
  const [error, setError] = useState<{ kind: AiReportErrorKind; message: string } | null>(null);
  const [exhausted, setExhausted] = useState(false);

  // 409 AI_REPORT_IN_PROGRESS (mis. kembali ke halaman ini saat proses masih berjalan): tanyakan hasilnya berkala.
  useEffect(() => {
    if (!watching) return;
    let tries = 0;
    let stopped = false;
    const timer = setInterval(async () => {
      tries++;
      try {
        const found = await getAiReport(audit.id);
        if (stopped) return;
        if (found) {
          setCreated(found);
          setWatching(false);
          setError(null);
          void refresh();
        } else if (tries >= WATCH_MAX_TRIES) {
          setWatching(false);
          setError({ kind: "in_progress", message: "Rekomendasi belum selesai. Muat ulang halaman nanti untuk memeriksanya." });
        }
      } catch {
        if (!stopped && tries >= WATCH_MAX_TRIES) setWatching(false);
      }
    }, WATCH_INTERVAL_MS);
    return () => { stopped = true; clearInterval(timer); };
  }, [watching, audit.id, refresh]);

  if (!hasResults(audit.sast.status) && !hasResults(audit.sca.status)) return null;

  if (!loggedIn)
    return (
      <section className={card}>
        <h2 className="font-semibold">Rekomendasi AI</h2>
        <p className="mt-1 text-sm text-muted">Login untuk meminta rekomendasi perbaikan satu project (SAST dan SCA sekaligus).</p>
        <button className={`${btn.secondary} mt-3`} onClick={openLogin}><Sparkles size={16} />Login untuk rekomendasi perbaikan</button>
      </section>
    );

  // Token guest di browser ini = audit dibuat sebagai tamu; backend menolaknya untuk user login (A-49) sampai fitur klaim ada.
  const guestAudit = getGuestToken(audit.id) !== null || error?.kind === "not_owned";
  if (guestAudit)
    return (
      <section className={card}>
        <h2 className="font-semibold">Rekomendasi AI</h2>
        <p className="mt-1 text-sm text-muted">Audit ini dibuat sebagai tamu. Rekomendasi AI hanya tersedia untuk audit yang dibuat saat login; memindahkan audit tamu ke akun belum tersedia.</p>
      </section>
    );

  const report = created ?? (state.status === "ready" ? state.data : null);

  const start = async () => {
    if (quota.remaining === 0) return setExhausted(true);
    setError(null);
    setBusy(true);
    try {
      setCreated(await requestAiReport(audit.id));
    } catch (e) {
      const failure = aiReportError(e);
      if (failure.kind === "quota") setExhausted(true);
      else if (failure.kind === "in_progress") setWatching(true);
      else setError(failure);
    } finally {
      setBusy(false);
      // Kuota di server yang menentukan (terpakai bila sukses, kembali bila gagal).
      void refresh();
    }
  };

  const working = busy || watching;

  return (
    <section className={card}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Rekomendasi AI</h2>
        {!report && (
          <button className={btn.primary} disabled={working || state.status === "loading"} onClick={() => void start()}>
            <Sparkles size={16} />{working ? "Memproses…" : "Minta rekomendasi"}
          </button>
        )}
      </div>

      <p role="status" className="mt-2 text-sm text-muted">
        {working && "Memproses rekomendasi untuk seluruh audit. Biasanya 1–2 menit; tab jangan ditutup. "}
        {!working && state.status === "loading" && !created && "Memeriksa rekomendasi yang sudah ada… "}
        {!working && report && "Rekomendasi untuk audit ini sudah dibuat dan tidak memakai kuota lagi."}
        {!working && !report && state.status !== "loading" && `Satu rekomendasi untuk SAST dan SCA sekaligus memakai 1 kuota. Sisa kuota ${quota.remaining} dari ${quota.limit} hari ini.`}
      </p>
      {state.status === "error" && !created && (
        <p role="alert" className="mt-2 text-sm text-pink-ink">{state.message} <button className={`${btn.secondary} ml-2`} onClick={reload}>Coba lagi</button></p>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-pink-ink">{error.message}</p>}
      {!report && <p className="mt-1 text-xs text-muted">Saran bersifat advisory, tidak diterapkan otomatis, dan wajib ditinjau developer.</p>}

      {report && <AiReportView report={report} />}
      {exhausted && <QuotaModal onClose={() => setExhausted(false)} />}
    </section>
  );
}
