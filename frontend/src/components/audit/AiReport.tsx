"use client";
import { Sparkles } from "lucide-react";
import { AiReportView } from "@/components/audit/AiReportView";
import { btn, card, SampleLabel } from "@/components/ui";
import { useSession } from "@/components/ui/Session";
import { mockAiReport } from "@/lib/mock";

// Hanya untuk audit contoh (tanpa API); audit nyata memakai AiReportLive. Guest tidak melihat rekomendasi.
export function AiReport() {
  const { loggedIn, openLogin } = useSession();

  if (!loggedIn)
    return (
      <section className={card}>
        <h2 className="font-semibold">Rekomendasi AI</h2>
        <p className="mt-1 text-sm text-muted">Login untuk meminta rekomendasi perbaikan satu project (SAST dan SCA sekaligus).</p>
        <button className={`${btn.secondary} mt-3`} onClick={openLogin}><Sparkles size={16} />Login untuk rekomendasi perbaikan</button>
      </section>
    );

  return (
    <section className={card}>
      <h2 className="flex items-center gap-2 font-semibold">Rekomendasi AI <SampleLabel /></h2>
      <AiReportView report={mockAiReport} />
    </section>
  );
}
