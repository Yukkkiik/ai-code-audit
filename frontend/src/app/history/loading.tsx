import { container, Loading } from "@/components/ui";

export default function HistoryLoading() {
  return <div className={`${container} py-8`}><Loading label="Memuat riwayat…" /></div>;
}
