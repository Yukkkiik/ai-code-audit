"use client";
import { ChevronRight, FileArchive, GitBranch } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { Boundary } from "@/components/audit/Boundary";
import { StatusBadge } from "@/components/audit/Summary";
import { useLoad, type Load } from "@/components/audit/useLoad";
import { btn, card, Empty, ErrorState, Loading, Pagination } from "@/components/ui";
import { useSession } from "@/components/ui/Session";
import { getAuditHistory, isAuditId } from "@/lib/audit";
import type { Preview } from "@/lib/preview";
import type { Audit, Page } from "@/lib/types";

const SAMPLE_PER_PAGE = 2;
const GUEST_NOTE = "Audit yang dibuat sebagai tamu tidak masuk riwayat.";

export function HistoryView({ preview }: { preview: Preview }) {
  const { loggedIn, status, openLogin } = useSession();
  const [page, setPage] = useState(1);
  const load = useCallback(() => getAuditHistory(page), [page]);
  const real = useLoad(load, loggedIn && status === "ready" && !preview);

  const loginCta = <Empty title="Riwayat hanya untuk pengguna login"><button className={`${btn.primary} mt-3`} onClick={openLogin}>Masuk dengan Google</button></Empty>;

  if (preview === "loading") return <Loading label="Memuat riwayat…" />;
  if (preview === "error") return <ErrorState message="Riwayat gagal dimuat." retryHref="/history" />;
  if (!loggedIn) return status === "loading" ? <Loading label="Memeriksa sesi…" /> : loginCta;

  const state: Load<Page<Audit>> = preview === "kosong"
    ? { status: "ready", data: { data: [], meta: { current_page: 1, per_page: SAMPLE_PER_PAGE, total: 0, last_page: 1 } } }
    : real.state;

  // 401 saat memuat = sesi sudah berakhir: tampilkan ajakan login, bukan error umum.
  if (state.status === "error" && state.httpStatus === 401) return loginCta;

  return (
    <div className="space-y-4">
      <Boundary state={state} reload={real.reload}>
        {({ data, meta }) =>
          data.length === 0 ? (
            <Empty title={page > 1 ? "Tidak ada audit di halaman ini" : "Belum ada audit"}>
              {page > 1
                ? <button className={`${btn.secondary} mt-3`} onClick={() => setPage(1)}>Ke halaman 1</button>
                : <><p>{GUEST_NOTE}</p><Link href="/#mulai" className={`${btn.primary} mt-3`}>Mulai audit</Link></>}
            </Empty>
          ) : (
            <>
              <ul className="space-y-3">
                {data.map((a) => <AuditRow key={a.id} audit={a} />)}
              </ul>
              <p className="text-xs text-muted">{GUEST_NOTE}</p>
              <Pagination page={meta.current_page} total={meta.last_page} onChange={setPage} />
            </>
          )
        }
      </Boundary>
    </div>
  );
}

function AuditRow({ audit: a }: { audit: Audit }) {
  const Icon = a.source_type === "zip" ? FileArchive : GitBranch;
  // `id` berasal dari server, tetap divalidasi sebelum masuk ke href.
  const href = isAuditId(a.id) ? `/audits/${a.id}` : "#";
  return (
    <li>
      <Link href={href} className={`${card} flex items-center gap-4 transition hover:border-ink`}>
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
}
