import { Inbox, TriangleAlert } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Severity } from "@/lib/types";

const base = "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition duration-300 ease-spring enabled:hover:scale-[1.04] enabled:active:scale-95 [a&]:hover:scale-[1.04] [a&]:active:scale-95 disabled:cursor-not-allowed disabled:opacity-40";
export const btn = {
  primary: `${base} bg-ink text-white enabled:hover:bg-black/80 [a&]:hover:bg-black/80`,
  secondary: `${base} border border-line bg-white text-ink enabled:hover:border-ink [a&]:hover:border-ink`,
};

export const card = "rounded-3xl border border-line bg-white p-5 sm:p-6 shadow-soft";
export const container = "mx-auto w-full max-w-[1180px] px-4 sm:px-6";

export const severityLabel: Record<Severity, string> = {
  critical: "Kritis", high: "Tinggi", medium: "Sedang", low: "Rendah", info: "Info", unknown: "Tidak diketahui",
};
const severityTone: Record<Severity, string> = {
  critical: "bg-pink-soft text-pink-ink", high: "bg-amber-soft text-amber-ink", medium: "bg-blue-soft text-blue-ink",
  low: "bg-surface text-muted", info: "bg-surface text-muted", unknown: "bg-surface text-muted",
};

export function Badge({ children, tone = "bg-surface text-muted" }: { children: ReactNode; tone?: string }) {
  return <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{children}</span>;
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  return <Badge tone={severityTone[severity]}>{severityLabel[severity]}</Badge>;
}

export function SampleLabel() {
  return <Badge tone="bg-amber-soft text-amber-ink">contoh</Badge>;
}

export function Loading({ label }: { label: string }) {
  return (
    <div role="status" className="space-y-3">
      <p className="text-sm text-muted">{label}</p>
      {[0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-3xl bg-surface" />)}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-3xl bg-surface px-6 py-12 text-center">
      <Inbox className="mx-auto mb-3 text-muted" strokeWidth={1.75} aria-hidden />
      <h2 className="font-semibold">{title}</h2>
      <div className="mx-auto mt-1 max-w-md text-sm text-muted">{children}</div>
    </div>
  );
}

export function ErrorState({ message, retryHref }: { message: string; retryHref?: string }) {
  return (
    <div role="alert" className="rounded-3xl bg-pink-soft px-6 py-10 text-center text-pink-ink">
      <TriangleAlert className="mx-auto mb-3" strokeWidth={1.75} aria-hidden />
      <p className="font-semibold">{message}</p>
      {retryHref && <Link href={retryHref} className={`${btn.secondary} mt-4`}>Coba lagi</Link>}
    </div>
  );
}

export function Pagination({ page, total, onChange }: { page: number; total: number; onChange: (page: number) => void }) {
  if (total <= 1) return null;
  return (
    <nav aria-label="Paginasi" className="flex items-center justify-center gap-3 text-sm">
      <button className={btn.secondary} disabled={page <= 1} onClick={() => onChange(page - 1)}>Sebelumnya</button>
      <span className="text-muted">Halaman {page} dari {total}</span>
      <button className={btn.secondary} disabled={page >= total} onClick={() => onChange(page + 1)}>Berikutnya</button>
    </nav>
  );
}
