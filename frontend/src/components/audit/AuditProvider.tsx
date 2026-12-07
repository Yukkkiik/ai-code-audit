"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { isAuditId } from "@/lib/audit";
import { audits as samples } from "@/lib/mock";
import { pollById, type PollOutcome } from "@/lib/poll";
import type { Audit } from "@/lib/types";

type State = "loading" | "ready" | "notfound" | "error" | "timeout";
type Value = { audit: Audit | null; state: State; sample: boolean; retry: () => void };

const Context = createContext<Value | null>(null);

export function useAudit() {
  const value = useContext(Context);
  if (!value) throw new Error("useAudit harus di dalam AuditProvider");
  return value;
}

// Hanya dipakai di bawah AuditShell, yang merender anak hanya saat audit sudah dimuat.
export function useReadyAudit(): { audit: Audit; sample: boolean } {
  const { audit, sample } = useAudit();
  if (!audit) throw new Error("Audit belum dimuat");
  return { audit, sample };
}

// Tab tersembunyi tidak perlu polling; lanjut saat terlihat lagi.
const whenVisible = (signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    if (!document.hidden || signal.aborted) return resolve();
    const done = () => {
      document.removeEventListener("visibilitychange", onChange);
      signal.removeEventListener("abort", done);
      resolve();
    };
    const onChange = () => { if (!document.hidden) done(); };
    document.addEventListener("visibilitychange", onChange);
    signal.addEventListener("abort", done, { once: true });
  });

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    if (signal.aborted) return resolve();
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => { clearTimeout(timer); resolve(); }, { once: true });
  }).then(() => whenVisible(signal));

const outcomeState: Record<Exclude<PollOutcome, "aborted">, State> = { final: "ready", notfound: "notfound", error: "error", timeout: "timeout" };

// ID contoh memakai data mock; selain itu audit dimuat dari API dan di-polling sampai status final.
export function AuditProvider({ id, children }: { id: string; children: ReactNode }) {
  const sample = samples.find((a) => a.id === id) ?? null;
  const [audit, setAudit] = useState<Audit | null>(sample);
  const [state, setState] = useState<State>(sample ? "ready" : isAuditId(id) ? "loading" : "notfound");
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (sample || !isAuditId(id)) return;
    const controller = new AbortController();
    void pollById(id, {
      onUpdate: (next) => { setAudit(next); setState("ready"); },
      signal: controller.signal,
      wait,
    }).then((outcome) => {
      if (outcome !== "aborted") setState(outcomeState[outcome]);
    });
    return () => controller.abort();
  }, [id, sample, run]);

  const retry = () => { setState(audit ? "ready" : "loading"); setRun((n) => n + 1); };
  return <Context.Provider value={{ audit, state, sample: sample !== null, retry }}>{children}</Context.Provider>;
}
