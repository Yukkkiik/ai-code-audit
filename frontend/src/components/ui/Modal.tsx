"use client";
import { X } from "lucide-react";
import { useId, useLayoutEffect, useRef, type ReactNode } from "react";

// <dialog>.showModal(): Escape, fokus terkunci (latar inert), dan fokus kembali ditangani browser.
export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  // Layout effect: close() harus jalan selagi dialog masih di DOM agar fokus kembali ke pemicu.
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      onKeyDown={(e) => {
        // <dialog> bawaan membiarkan Tab keluar ke browser; putar di ujung.
        if (e.key !== "Tab") return;
        const items = e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input, select, textarea, [tabindex="0"]');
        const first = items[0];
        const last = items[items.length - 1];
        if (document.activeElement === (e.shiftKey ? first : last)) {
          e.preventDefault();
          (e.shiftKey ? last : first)?.focus();
        }
      }}
      className={`m-auto max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-[28px] bg-white p-0 text-ink shadow-soft ${wide ? "max-w-3xl" : "max-w-md"}`}
    >
      <div className="p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={id} className="text-xl font-bold tracking-tight">{title}</h2>
          <button onClick={onClose} aria-label="Tutup" className="rounded-full p-2 hover:bg-surface"><X size={18} strokeWidth={1.75} /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
