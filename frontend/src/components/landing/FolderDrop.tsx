"use client";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { FileArchive, X } from "lucide-react";
import { useRef, useState } from "react";

gsap.registerPlugin(useGSAP);

type Props = { file: File | null; dragging: boolean; disabled: boolean; onBrowse: () => void; onRemove: () => void };

// Folder "membuka mulut" saat berkas diseret ke atasnya, lalu menelan berkas yang diterima.
export function FolderDrop({ file, dragging, disabled, onBrowse, onRemove }: Props) {
  const scope = useRef<HTMLDivElement>(null);
  const [peek, setPeek] = useState(false);
  const open = dragging ? 1 : peek && !disabled ? 0.3 : 0;

  useGSAP(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const time = reduce ? 0 : open === 1 ? 0.7 : 0.9;
    gsap.to("[data-flap]", { rotationX: -30 * open, scaleX: 1 - 0.14 * open, y: 6 * open, duration: time, ease: "elastic.out(1, 0.55)", overwrite: "auto" });
    gsap.to("[data-paper]", { y: -64 * open, rotation: (i) => (i ? 7 : -6) * open, duration: time, ease: "back.out(2)", stagger: reduce ? 0 : 0.05, overwrite: "auto" });
    gsap.to("[data-glow]", { opacity: 0.55 + 0.45 * open, scale: 1 + 0.12 * open, duration: time, overwrite: "auto" });
  }, { dependencies: [open], scope });

  useGSAP(() => {
    if (!file || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.timeline()
      .fromTo("[data-meal]", { y: -40, scale: 1, opacity: 1 }, { y: 90, scale: 0.6, duration: 0.55, ease: "back.in(1.6)" })
      .set("[data-meal]", { opacity: 0 })
      .fromTo("[data-folder]", { scaleX: 1.05, scaleY: 0.93 }, { scaleX: 1, scaleY: 1, duration: 0.8, ease: "elastic.out(1, 0.35)" });
  }, { dependencies: [file], scope });

  return (
    <div ref={scope} className="relative mx-auto w-full max-w-sm">
      <div data-folder className="relative h-60 overflow-hidden rounded-[28px] bg-ink text-left text-white shadow-soft [perspective:700px]">
        <div data-glow aria-hidden className="absolute inset-0 opacity-55 [background:radial-gradient(60%_55%_at_25%_20%,#3b6cf6_0%,transparent_70%),radial-gradient(45%_45%_at_70%_10%,#dbe4ff_0%,transparent_65%),radial-gradient(50%_60%_at_90%_35%,#5a4bd6_0%,transparent_70%)]" />
        <span data-paper aria-hidden className="absolute left-12 top-28 h-32 w-28 rounded-xl bg-white/95 shadow-soft" />
        <span data-paper aria-hidden className="absolute right-14 top-28 h-32 w-28 rounded-xl bg-white/80 shadow-soft" />
        <span data-meal aria-hidden className="absolute left-1/2 top-6 -ml-6 flex size-12 items-center justify-center rounded-2xl bg-white text-ink opacity-0"><FileArchive size={22} /></span>
        <div data-flap className="absolute inset-x-0 bottom-0 h-44 origin-bottom">
          <svg aria-hidden viewBox="0 0 384 36" preserveAspectRatio="none" className="block h-9 w-full fill-[#1f2025]">
            <path d="M0 36V16Q0 0 16 0H152Q162 0 169 7L186 24Q192 30 202 30H368Q384 30 384 36Z" />
          </svg>
          <div className="h-[calc(100%-2.25rem+1px)] -translate-y-px bg-[#1f2025]" />
          <div className="absolute inset-0 flex flex-col justify-between p-5">
            <div>
              <p className="font-semibold">{dragging ? "Lepaskan di sini" : file ? "Berkas diterima" : "Taruh proyekmu"}</p>
              <p className="text-sm text-white/60">{file ? "Siap diaudit" : "Seret .zip atau klik untuk memilih"}</p>
            </div>
            <div className="flex items-end justify-between gap-3">
              <p className="shrink-0"><span className="text-3xl font-semibold">{file ? (file.size / 1024 / 1024).toFixed(1) : "50"}</span> <span className="text-sm text-white/70">{file ? "MB" : "MB maks"}</span></p>
              <p className="min-w-0 truncate font-mono text-sm">{file ? file.name : ".zip"}</p>
            </div>
          </div>
        </div>
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={onBrowse}
        onPointerEnter={() => setPeek(true)}
        onPointerLeave={() => setPeek(false)}
        onFocus={() => setPeek(true)}
        onBlur={() => setPeek(false)}
        aria-label={file ? `Ganti berkas ${file.name}` : "Unggah berkas .zip, maksimal 50 MB"}
        className="absolute inset-0 rounded-[28px]"
      />
      {file && (
        <button type="button" aria-label="Hapus berkas" disabled={disabled} onClick={onRemove} className="absolute right-3 top-3 rounded-full bg-white p-2 text-ink shadow-soft hover:scale-110">
          <X size={16} />
        </button>
      )}
    </div>
  );
}
