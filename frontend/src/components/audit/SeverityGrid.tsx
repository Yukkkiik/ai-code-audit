import { severityLabel } from "@/components/ui";
import type { Severity } from "@/lib/types";

// Kotak hitungan per keparahan; dipakai SAST dan SCA agar tampil sama.
export function SeverityGrid<K extends Severity>({ counts }: { counts: Record<K, number> }) {
  return (
    <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
      {(Object.keys(counts) as K[]).map((key) => (
        <div key={key} className="rounded-2xl bg-surface p-3"><dt className="text-xs text-muted">{severityLabel[key]}</dt><dd className="text-2xl font-bold">{counts[key]}</dd></div>
      ))}
    </dl>
  );
}
