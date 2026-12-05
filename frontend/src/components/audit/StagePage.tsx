import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { btn, Empty, ErrorState, Loading } from "@/components/ui";
import { audits } from "@/lib/mock";
import { toPreview, type PageProps } from "@/lib/preview";
import type { Audit } from "@/lib/types";

// State bersama halaman SAST dan SCA.
export async function StagePage({ params, searchParams, stage, children }: PageProps & { stage: "sast" | "sca"; children: (empty: boolean, audit: Audit) => ReactNode }) {
  const { id } = await params;
  const preview = toPreview((await searchParams).contoh);
  const audit = audits.find((a) => a.id === id);
  if (!audit) notFound();
  if (preview === "loading") return <Loading label="Memuat hasil…" />;
  if (preview === "error") return <ErrorState message="Hasil gagal dimuat." retryHref={`/audits/${id}/${stage}`} />;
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
        <Link href={`/audits/${id}`} className={`${btn.secondary} mt-3`}>Lihat status</Link>
      </Empty>
    );
  }
  return (
    <>
      {status === "partial" && <p role="status" className="rounded-2xl bg-amber-soft p-4 text-sm text-amber-ink">Pemeriksaan tidak lengkap. {error}</p>}
      {children(preview === "kosong", audit)}
    </>
  );
}
