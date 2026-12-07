"use client";
import type { ReactNode } from "react";
import type { Load } from "@/components/audit/useLoad";
import { btn } from "@/components/ui";

// Loading, error + "Coba lagi" per bagian agar gagal satu tidak menyembunyikan yang lain.
export function Boundary<T>({ state, reload, children }: { state: Load<T>; reload: () => void; children: (data: T) => ReactNode }) {
  if (state.status === "loading") return <div role="status" aria-label="Memuat" className="h-32 animate-pulse rounded-3xl bg-surface" />;
  if (state.status === "error")
    return (
      <div role="alert" className="rounded-3xl bg-pink-soft p-5 text-sm text-pink-ink">
        {state.message} <button className={`${btn.secondary} ml-2`} onClick={reload}>Coba lagi</button>
      </div>
    );
  return <>{children(state.data)}</>;
}
