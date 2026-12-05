"use client";
import { Download, FileJson, FileText } from "lucide-react";
import { useState } from "react";
import { btn } from "@/components/ui";
import { Modal } from "@/components/ui/Modal";
import { useSession } from "@/components/ui/Session";
import type { AuditStatus } from "@/lib/types";

export function ExportButton({ status }: { status: AuditStatus }) {
  const { loggedIn, openLogin } = useSession();
  const [open, setOpen] = useState(false);
  const ready = status === "completed" || status === "partial";
  return (
    <>
      <button className={btn.secondary} disabled={!ready} onClick={() => (loggedIn ? setOpen(true) : openLogin())}>
        <Download size={16} strokeWidth={1.75} /> {loggedIn ? "Ekspor" : "Login untuk ekspor"}
      </button>
      {open && (
        <Modal title="Ekspor laporan" onClose={() => setOpen(false)}>
          <p className="text-sm text-muted">Ekspor belum tersedia di backend. Tahap yang gagal atau dilewati akan ditulis eksplisit di laporan.</p>
          <div className="mt-4 grid gap-3">
            <button className={btn.secondary} disabled><FileText size={16} /> PDF (belum tersedia)</button>
            <button className={btn.secondary} disabled><FileJson size={16} /> JSON (belum tersedia)</button>
          </div>
        </Modal>
      )}
    </>
  );
}
