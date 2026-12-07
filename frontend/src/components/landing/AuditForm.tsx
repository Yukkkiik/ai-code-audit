"use client";
import { ArrowRight, Clock, FileArchive, Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type DragEvent, type FormEvent } from "react";
import { btn } from "@/components/ui";
import { FolderDrop } from "@/components/landing/FolderDrop";
import { createAudit, submitError } from "@/lib/audit";
import { gitUrlError, zipError } from "@/lib/validate";

export function AuditForm() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [sending, setSending] = useState(false);

  const pick = (next: File | undefined) => {
    if (!next) return;
    const problem = zipError(next);
    setError(problem);
    setFile(problem ? null : next);
    if (!problem) setUrl("");
  };
  const drop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (sending) return;
    // Folder mentah tidak didukung kontrak API; hanya .zip.
    if (e.dataTransfer.items[0]?.webkitGetAsEntry()?.isDirectory) return setError("Folder belum bisa diunggah langsung. Kompres menjadi .zip dulu.");
    if (e.dataTransfer.files.length > 1) return setError("Unggah satu berkas .zip saja.");
    pick(e.dataTransfer.files[0]);
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const problem = file ? null : gitUrlError(url.trim());
    setError(problem);
    if (problem) return;
    setSending(true);
    try {
      const audit = await createAudit(file ? { kind: "zip", file } : { kind: "git", url: url.trim() });
      router.push(`/audits/${audit.id}`);
    } catch (err) {
      setError(submitError(err));
      setSending(false);
    }
  };

  return (
    <div id="mulai" className="mx-auto mt-8 w-full max-w-2xl scroll-mt-24">
      <form
        onSubmit={submit}
        noValidate
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false); }}
        onDrop={drop}
        className="space-y-4"
      >
        <input ref={input} type="file" accept=".zip" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
        <FolderDrop file={file} dragging={dragging && !sending} disabled={sending} onBrowse={() => input.current?.click()} onRemove={() => setFile(null)} />
        <p className="text-xs text-muted">atau tempel URL repositori publik</p>
        <div className={`flex flex-col gap-2 rounded-[28px] border bg-white p-2 shadow-soft transition sm:flex-row sm:rounded-full ${error ? "border-pink" : "border-line"}`}>
          <input
            type="url"
            value={url}
            disabled={sending || !!file}
            onChange={(e) => { setUrl(e.target.value); setError(null); }}
            placeholder={file ? "Memakai berkas ZIP" : "https://github.com/user/repo.git"}
            aria-label="URL Git repositori publik"
            aria-invalid={!!error}
            aria-describedby="form-error"
            className="min-w-0 flex-1 rounded-full bg-transparent px-4 py-2.5 text-sm"
          />
        <button className={btn.primary} disabled={sending || (!file && !url.trim())}>
          {sending ? "Membuat audit…" : <>Mulai audit <ArrowRight size={16} /></>}
        </button>
        </div>
      </form>
      <p id="form-error" role="alert" className="mt-2 min-h-5 text-sm text-pink-ink">{error}</p>
      <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-muted">
        <li className="flex items-center gap-1.5"><FileArchive size={14} /> Maksimal 50 MB</li>
        <li className="flex items-center gap-1.5"><Lock size={14} /> Kode tidak dijalankan</li>
        <li className="flex items-center gap-1.5"><Clock size={14} /> Berjalan di background</li>
      </ul>
    </div>
  );
}
