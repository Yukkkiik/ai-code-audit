import { Badge } from "@/components/ui";
import { describeAiCoverage } from "@/lib/aiReport";
import type { AiReport, AiReportSection } from "@/lib/types";

// Semua teks berasal dari LLM (tidak tepercaya): hanya dirender sebagai teks React, tanpa HTML mentah dan tanpa tautan otomatis.
function Section({ title, section, absent }: { title: string; section: AiReportSection<number | string> | null; absent: string }) {
  return (
    <section>
      <h3 className="font-semibold">{title}</h3>
      {section === null ? (
        <p className="mt-1 text-sm text-muted">{absent}</p>
      ) : (
        <>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm">{section.summary}</p>
          {section.priorities.length === 0 ? (
            <p className="mt-2 text-sm text-muted">Tidak ada prioritas yang disusun. Ini bukan jaminan aman.</p>
          ) : (
            <ol className="mt-3 space-y-3">
              {section.priorities.map((p, i) => (
                <li key={i} className="rounded-2xl bg-surface p-4 text-sm">
                  <p className="font-semibold"><span className="text-muted">{i + 1}.</span> <span className="break-words">{p.title}</span></p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-muted">{p.reason}</p>
                  <p className="mt-1 whitespace-pre-wrap break-words"><strong>Tindakan:</strong> {p.action}</p>
                  {p.refs.length > 0 && (
                    <p className="mt-2 flex flex-wrap gap-1.5" aria-label="Referensi">
                      {p.refs.map((r) => <Badge key={String(r)}><span className="break-all font-mono">{typeof r === "number" ? `#${r}` : r}</span></Badge>)}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </section>
  );
}

export function AiReportView({ report }: { report: AiReport }) {
  const { content } = report;
  return (
    <div className="mt-4 space-y-5">
      <ul className="space-y-1 rounded-2xl bg-surface p-4 text-sm text-muted">
        {describeAiCoverage(report.coverage).map((line) => <li key={line}>{line}</li>)}
      </ul>
      <p className="whitespace-pre-wrap break-words text-sm">{content.overview}</p>
      <Section title="Analisis kode (SAST)" section={content.sast} absent="Tahap SAST tidak punya hasil, jadi tidak ada rekomendasi untuk bagian ini." />
      <Section title="Dependensi (SCA)" section={content.sca} absent="Tahap SCA tidak punya hasil, jadi tidak ada rekomendasi untuk bagian ini." />
      <section>
        <h3 className="font-semibold">Langkah lanjutan</h3>
        <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm">
          {content.next_steps.map((step, i) => <li key={i} className="whitespace-pre-wrap break-words">{step}</li>)}
        </ol>
      </section>
      <p className="rounded-2xl bg-amber-soft p-3 text-sm text-amber-ink">{report.advisory_notice}</p>
      {report.model && <p className="text-xs text-muted">Dibuat oleh <span className="font-mono">{report.model}</span>.</p>}
    </div>
  );
}
