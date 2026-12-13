"use client";
import { Download, FileJson, FileText, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { btn, SampleLabel } from "@/components/ui";
import { Modal } from "@/components/ui/Modal";
import { useSession } from "@/components/ui/Session";
import { getGuestToken } from "@/lib/guest";
import { exportAvailability, getReport, reportError, reportFilename, type ReportError, type ReportFormat } from "@/lib/report";
import type { Audit } from "@/lib/types";

const formats = [
  { format: "pdf", label: "PDF", Icon: FileText, note: "Ringkasan untuk dibaca, maksimal 100 baris per daftar." },
  { format: "json", label: "JSON", Icon: FileJson, note: "Data lengkap semua temuan, metrik, dependensi, dan advisori." },
] as const;

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // Ditunda: sebagian browser baru membaca blob setelah click() selesai.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function ExportButton({ audit, sample }: { audit: Audit; sample: boolean }) {
  const { loggedIn, status, openLogin, refresh } = useSession();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<ReportFormat | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<ReportError | null>(null);
  const availability = exportAvailability(audit.status, sample);
  const ready = availability === "ready";
  // Token guest di browser ini = audit dibuat sebagai tamu: server mengirim varian tanpa rekomendasi AI (A-62).
  const guestAudit = getGuestToken(audit.id) !== null;

  if (availability === "sample")
    return <p className="flex max-w-sm flex-wrap items-center gap-2 text-sm text-muted"><SampleLabel /> Ekspor hanya tersedia untuk audit nyata.</p>;

  const show = () => {
    setSaved(null);
    setError(null);
    setOpen(true);
  };

  const download = async (format: ReportFormat) => {
    if (busy) return;
    setSaved(null);
    setError(null);
    setBusy(format);
    try {
      const name = reportFilename(audit.id, format);
      save(await getReport(audit.id, format), name);
      setSaved(name);
    } catch (e) {
      const failure = reportError(e);
      setError(failure);
      // Samakan navbar dan halaman dengan sesi di server yang sudah berakhir (tamu tidak punya sesi).
      if (failure.kind === "auth" && loggedIn) void refresh();
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <button
        className={btn.secondary}
        disabled={!ready || status === "loading"}
        title={ready ? undefined : "Laporan hanya tersedia untuk audit yang selesai atau selesai sebagian"}
        onClick={show}
      >
        <Download size={16} strokeWidth={1.75} /> Ekspor
      </button>
      {open && (
        <Modal title="Ekspor laporan" onClose={() => setOpen(false)}>
          <p className="text-sm text-muted">
            {guestAudit
              ? "Laporan memuat hasil SAST dan SCA. Rekomendasi AI tersedia untuk audit yang dibuat saat login."
              : "Laporan memuat hasil SAST, SCA, dan rekomendasi AI yang sudah tersimpan, tanpa memakai kuota AI."}{" "}
            Tahap yang gagal atau dilewati ditulis eksplisit; hasil kosong bukan jaminan bebas kerentanan.
          </p>
          {error && <p role="alert" className="mt-4 rounded-2xl bg-pink-soft p-3 text-sm text-pink-ink">{error.message}</p>}
          {error?.kind === "auth" ? (
            <button className={`${btn.primary} mt-4 w-full`} onClick={() => { setOpen(false); openLogin(); }}>Login lagi</button>
          ) : error?.kind !== "not_owned" && (
            <ul className="mt-4 grid gap-4">
              {formats.map(({ format, label, Icon, note }) => (
                <li key={format}>
                  {/* aria-disabled, bukan disabled: fokus keyboard tidak hilang dari modal saat memproses. */}
                  <button className={`${btn.secondary} w-full aria-disabled:cursor-not-allowed aria-disabled:opacity-40`} aria-disabled={busy !== null} aria-describedby={`export-${format}`} onClick={() => void download(format)}>
                    {busy === format ? <LoaderCircle size={16} strokeWidth={1.75} className="animate-spin" /> : <Icon size={16} strokeWidth={1.75} />}
                    {busy === format ? `Menyiapkan ${label}…` : `Unduh ${label}`}
                  </button>
                  <p id={`export-${format}`} className="mt-1 text-center text-xs text-muted">{note}</p>
                </li>
              ))}
            </ul>
          )}
          <p role="status" className="mt-4 min-h-5 break-all text-sm text-muted">
            {busy && "Menyiapkan laporan…"}
            {saved && <>Unduhan dimulai: <span className="block font-mono text-xs">{saved}</span></>}
          </p>
        </Modal>
      )}
    </>
  );
}
