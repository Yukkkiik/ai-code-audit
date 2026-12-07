import { HistoryView } from "@/components/audit/HistoryView";
import { container, SampleLabel } from "@/components/ui";
import { toPreview } from "@/lib/preview";

export default async function HistoryPage({ searchParams }: { searchParams: Promise<{ contoh?: string }> }) {
  const preview = toPreview((await searchParams).contoh);
  return (
    <div className={`${container} space-y-6 py-8`}>
      <h1 className="flex items-center gap-2 text-3xl font-bold tracking-tight">Riwayat audit {preview && <SampleLabel />}</h1>
      <HistoryView preview={preview} />
    </div>
  );
}
