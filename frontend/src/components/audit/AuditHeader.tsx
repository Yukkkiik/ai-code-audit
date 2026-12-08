"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAudit } from "@/components/audit/AuditProvider";
import { ExportButton } from "@/components/modals/ExportButton";
import { SampleLabel } from "@/components/ui";
import type { Audit } from "@/lib/types";

export function AuditHeader({ audit }: { audit: Audit }) {
  const path = usePathname();
  const { sample } = useAudit();
  // Hasil SAST/SCA baru bisa dibuka setelah pemindaian selesai.
  const running = ["queued", "ingesting", "scanning"].includes(audit.status);
  const root = `/audits/${audit.id}`;
  return (
    <header className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold tracking-tight sm:text-3xl"><span className="break-all">{audit.repository_name}</span>{sample && <SampleLabel />}</h1>
          <p className="mt-1 break-all font-mono text-xs text-muted">{audit.id}{audit.commit_sha && ` · ${audit.commit_sha.slice(0, 7)}`}</p>
        </div>
        {/* Di Ringkasan, tombol ekspor ada di kartu status agar mengikuti status terkini. */}
        {path !== root && <ExportButton audit={audit} sample={sample} />}
      </div>
      <nav aria-label="Bagian audit" className="flex gap-2 overflow-x-auto p-1">
        {[["Ringkasan", root], ["Temuan SAST", `${root}/sast`], ["Dependensi", `${root}/sca`]].map(([label, href]) => (
          running && href !== root ? (
            <span key={href} aria-disabled="true" title="Hasil belum siap" className="whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold text-muted opacity-40">{label}</span>
          ) : (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${path === href ? "bg-ink text-white" : "text-muted hover:bg-surface"}`}>{label}</Link>
          )
        ))}
      </nav>
    </header>
  );
}
