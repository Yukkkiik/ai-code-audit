"use client";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Badge, btn, SampleLabel } from "@/components/ui";
import { Modal } from "@/components/ui/Modal";
import { useSession } from "@/components/ui/Session";
import { diffLines } from "@/lib/diff";
import type { Remediation } from "@/lib/types";

export function RemediationModal({ title, result, onClose, sample = false }: { title: string; result: Remediation; onClose: () => void; sample?: boolean }) {
  const [copied, setCopied] = useState<"ok" | "gagal" | null>(null);
  return (
    <Modal title="Rekomendasi AI" onClose={onClose} wide>
      <p className="mb-4 flex flex-wrap items-center gap-2 text-sm text-muted">{sample && <SampleLabel />} {title}</p>
        <div className="space-y-4">
          <p className="rounded-2xl bg-amber-soft p-3 text-sm text-amber-ink">{result.advisory_notice}</p>
          {result.source === "static_template" && <Badge>Template, bukan jawaban AI</Badge>}
          {result.suggested_code !== null && (
            <>
              <pre className="overflow-x-auto rounded-2xl bg-surface p-3 font-mono text-xs leading-6" aria-label="Perbandingan kode asli dan saran">
                {diffLines(result.original_code, result.suggested_code).map((line, i) => (
                  <div key={i} className={line.type === "removed" ? "bg-pink-soft" : line.type === "added" ? "bg-green-soft" : ""}>
                    {line.type === "removed" ? "- " : line.type === "added" ? "+ " : "  "}{line.text}
                  </div>
                ))}
              </pre>
              <button
                className={btn.secondary}
                onClick={() => navigator.clipboard.writeText(result.suggested_code!).then(() => setCopied("ok"), () => setCopied("gagal"))}
              >
                {copied === "ok" ? <Check size={16} /> : <Copy size={16} />}
                {copied === "ok" ? "Tersalin" : copied === "gagal" ? "Gagal menyalin" : "Salin kode saran"}
              </button>
            </>
          )}
          <dl className="space-y-3 text-sm">
            {([["Akar masalah", result.root_cause], ["Dampak", result.impact], ["Rekomendasi", result.recommendation], ["Alasan", result.rationale]] as const).map(([term, text]) => (
              <div key={term}><dt className="font-semibold">{term}</dt><dd className="text-muted">{text}</dd></div>
            ))}
          </dl>
        </div>
    </Modal>
  );
}

export function QuotaModal({ onClose }: { onClose: () => void }) {
  const { quota } = useSession();
  return (
    <Modal title="Kuota AI hari ini habis" onClose={onClose}>
      <p className="text-sm text-muted">
        {quota.used} dari {quota.limit} permintaan terpakai. Kuota direset pada <span className="font-mono">{quota.resets_on}</span> pukul 00:00 WIB.
      </p>
      <button className={`${btn.primary} mt-5 w-full`} onClick={onClose}>Mengerti</button>
    </Modal>
  );
}
