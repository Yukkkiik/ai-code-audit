"use client";
import { ChevronRight, FileArchive, GitBranch } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { StatusBadge } from "@/components/audit/Summary";
import { btn, card, Empty, ErrorState, Loading, Pagination } from "@/components/ui";
import { useSession } from "@/components/ui/Session";
import { audits } from "@/lib/mock";
import type { Preview } from "@/lib/preview";

const PER_PAGE = 2;

export function HistoryView({ preview }: { preview: Preview }) {
  const { loggedIn, openLogin } = useSession();
  const [page, setPage] = useState(1);
  if (!loggedIn)
    return <Empty title="Riwayat hanya untuk pengguna login"><button className={`${btn.primary} mt-3`} onClick={openLogin}>Masuk dengan Google</button></Empty>;
  if (preview === "loading") return <Loading label="Memuat riwayat…" />;
  if (preview === "error") return <ErrorState message="Riwayat gagal dimuat." retryHref="/history" />;
  if (preview === "kosong")
    return <Empty title="Belum ada audit"><Link href="/#mulai" className={`${btn.primary} mt-3`}>Mulai audit</Link></Empty>;
  return (
    <div className="space-y-4">
      <ul className="space-y-3">
        {audits.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((a) => {
          const Icon = a.source_type === "zip" ? FileArchive : GitBranch;
          return (
            <li key={a.id}>
              <Link href={`/audits/${a.id}`} className={`${card} flex items-center gap-4 transition hover:border-ink`}>
                <Icon size={20} strokeWidth={1.75} className="shrink-0 text-violet" />
                <span className="min-w-0 flex-1">
                  <span className="block break-all font-semibold">{a.repository_name}</span>
                  <span className="block text-xs text-muted">{new Date(a.created_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" })} WIB · Skor SAST {a.health_score ?? "tidak dihitung"}</span>
                </span>
                <StatusBadge status={a.status} />
                <ChevronRight size={18} className="hidden shrink-0 sm:block" />
              </Link>
            </li>
          );
        })}
      </ul>
      <Pagination page={page} total={Math.ceil(audits.length / PER_PAGE)} onChange={setPage} />
    </div>
  );
}
