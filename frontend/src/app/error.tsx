"use client";
import { btn, container, ErrorState } from "@/components/ui";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <div className={`${container} space-y-4 py-16 text-center`}>
      <ErrorState message="Terjadi kesalahan." />
      <button className={btn.secondary} onClick={reset}>Coba lagi</button>
    </div>
  );
}
