import { notFound } from "next/navigation";
import { Summary } from "@/components/audit/Summary";
import { Empty, ErrorState, Loading } from "@/components/ui";
import { audits } from "@/lib/mock";
import { toPreview, type PageProps } from "@/lib/preview";

export default async function AuditPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const { contoh, baru } = await searchParams;
  const preview = toPreview(contoh);
  const audit = audits.find((a) => a.id === id);
  if (!audit) notFound();
  if (preview === "loading") return <Loading label="Memuat status audit…" />;
  if (preview === "error") return <ErrorState message="Status audit gagal dimuat." retryHref={`/audits/${id}`} />;
  if (preview === "kosong" && audit.status === "failed") return <Empty title="Belum ada hasil" />;
  return <Summary key={id} audit={audit} simulate={baru === "1"} empty={preview === "kosong"} />;
}
