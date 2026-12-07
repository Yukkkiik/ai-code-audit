"use client";
import type { ReactNode } from "react";
import { AuditHeader } from "@/components/audit/AuditHeader";
import { useAudit } from "@/components/audit/AuditProvider";
import { btn, container, Empty, Loading } from "@/components/ui";
import { TriangleAlert } from "lucide-react";

export function AuditShell({ children }: { children: ReactNode }) {
  const { audit, state, retry } = useAudit();
  let body: ReactNode;
  if (state === "notfound") {
    body = <Empty title="Audit tidak ditemukan">Periksa tautannya. Audit tamu hanya dapat dibuka di peramban yang membuatnya.</Empty>;
  } else if (!audit) {
    body = state === "loading" ? <Loading label="Memuat status audit…" /> : <Failed state={state} retry={retry} />;
  } else {
    body = (
      <>
        <AuditHeader audit={audit} />
        {state !== "ready" && <Failed state={state} retry={retry} />}
        {children}
      </>
    );
  }
  return <div className={`${container} space-y-6 py-8`}>{body}</div>;
}

// Muncul bila polling berhenti sebelum status final; hasil terakhir yang diterima tetap ditampilkan.
function Failed({ state, retry }: { state: "loading" | "error" | "timeout" | "ready" | "notfound"; retry: () => void }) {
  const message = state === "timeout" ? "Audit berjalan lebih lama dari biasanya." : "Status audit gagal dimuat.";
  return (
    <div role="alert" className="rounded-3xl bg-pink-soft px-6 py-8 text-center text-pink-ink">
      <TriangleAlert className="mx-auto mb-3" strokeWidth={1.75} aria-hidden />
      <p className="font-semibold">{message}</p>
      <button className={`${btn.secondary} mt-4`} onClick={retry}>{state === "timeout" ? "Periksa lagi" : "Coba lagi"}</button>
    </div>
  );
}
