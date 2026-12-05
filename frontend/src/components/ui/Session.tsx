"use client";
import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { LoginModal } from "@/components/modals/LoginModal";
import { runBatch, type ItemState } from "@/lib/batch";
import { aiQuota, mockRemediation, type RemediationTarget } from "@/lib/mock";
import type { AiQuota } from "@/lib/types";

type Session = {
  loggedIn: boolean;
  quota: AiQuota;
  openLogin: () => void;
  login: () => void;
  logout: () => void;
  recommendations: Record<string, ItemState>;
  requesting: boolean;
  requestAll: (targets: RemediationTarget[]) => void;
};

const Context = createContext<Session | null>(null);

export function useSession() {
  const value = useContext(Context);
  if (!value) throw new Error("useSession harus di dalam SessionProvider");
  return value;
}

// Sesi CONTOH di memori; hilang saat halaman dimuat ulang. Ganti dengan GET /auth/me dan GET /remediations saat integrasi.
export function SessionProvider({ children }: { children: ReactNode }) {
  const [loggedIn, setLoggedIn] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [quota, setQuota] = useState(aiQuota);
  const [recommendations, setRecommendations] = useState<Record<string, ItemState>>({});
  const [requesting, setRequesting] = useState(false);
  const generation = useRef(0);

  // Berjalan di sini agar tetap lanjut saat pengguna berpindah tab.
  const requestAll = async (targets: RemediationTarget[]) => {
    if (requesting) return;
    setRequesting(true);
    const run = generation.current;
    await runBatch(
      targets,
      quota.remaining,
      (target) => new Promise((resolve) => setTimeout(() => resolve(mockRemediation(target)), 500)),
      (key, state) => setRecommendations((all) => ({ ...all, [key]: state })),
      () => setQuota((q) => ({ ...q, used: q.used + 1, remaining: Math.max(0, q.remaining - 1) })),
      () => generation.current !== run,
    );
    if (generation.current === run) setRequesting(false);
  };

  const logout = () => {
    generation.current++;
    setLoggedIn(false);
    setRequesting(false);
    setRecommendations({});
  };

  return (
    <Context.Provider value={{ loggedIn, quota, openLogin: () => setLoginOpen(true), login: () => setLoggedIn(true), logout, recommendations, requesting, requestAll }}>
      {children}
      {loginOpen && <LoginModal onClose={() => setLoginOpen(false)} onSuccess={() => { setLoggedIn(true); setLoginOpen(false); }} />}
    </Context.Provider>
  );
}
