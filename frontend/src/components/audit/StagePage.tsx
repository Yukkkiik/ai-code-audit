"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { useReadyAudit } from "@/components/audit/AuditProvider";
import { btn, Empty, ErrorState, Loading } from "@/components/ui";
import { toPreview } from "@/lib/preview";

// State bersama halaman SAST dan SCA. Pratinjau ?contoh= hanya untuk audit contoh.
export function StagePage({ stage, children }: { stage: "sast" | "sca"; children: (empty: boolean) => ReactNode }) {
  const { audit, sample } = useReadyAudit();
  const params = useSearchParams();
  const preview = sample ? toPreview(params.get("contoh") ?? undefined) : undefined;
  const root = `/audits/${audit.id}`;
  if (preview === "loading") return <Loading label="Memuat hasil…" />;
  if (preview === "error") return <ErrorState message="Hasil gagal dimuat." retryHref={`${root}/${stage}`} />;
  const { status, error } = audit[stage];
  if (status === "failed" || status === "skipped" || audit.status === "failed")
    return <Empty title={`Tidak ada hasil ${stage.toUpperCase()}`}>{error ?? audit.error?.message ?? "Tahap dilewati."} Ini bukan berarti aman.</Empty>;
  if (status === "pending" || status === "running") {
    // Audit berjalan = 409 AUDIT_NOT_READY; audit sudah berakhir = tahap tidak selesai.
    const running = ["queued", "ingesting", "scanning"].includes(audit.status);
    return (
      <Empty title={running ? "Hasil belum siap" : `Pemeriksaan ${stage.toUpperCase()} tidak selesai`}>
        {running ? "Pemindaian masih berjalan." : "Ini bukan berarti aman."}
        <br />
        <Link href={root} className={`${btn.secondary} mt-3`}>Lihat status</Link>
      </Empty>
    );
  }
  // Hasil SCA nyata baru tersedia di 10.6.
  if (!sample && stage === "sca")
    return <Empty title={`Hasil ${stage.toUpperCase()} belum ditampilkan`}>Tampilan hasil belum terhubung ke backend di versi ini. Status tahap ada di Ringkasan.</Empty>;
  return (
    <>
      {status === "partial" && <p role="status" className="rounded-2xl bg-amber-soft p-4 text-sm text-amber-ink">Pemeriksaan tidak lengkap. {error}</p>}
      {children(preview === "kosong")}
    </>
  );
}
