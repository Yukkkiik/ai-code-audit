"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { LoginModal } from "@/components/modals/LoginModal";
import { getMe, logout as apiLogout } from "@/lib/api";
import { runBatch, type ItemState } from "@/lib/batch";
import type { AiQuota, Remediation, User } from "@/lib/types";

export const GOOGLE_LOGIN_URL = "/api/v1/auth/google/redirect";
const noQuota: AiQuota = { limit: 0, used: 0, remaining: 0, resets_on: "" };

type Session = {
  loggedIn: boolean;
  user: User | null;
  // loading: /auth/me belum selesai; error: status login tidak dapat dipastikan (bukan berarti guest).
  status: "loading" | "ready" | "error";
  authError: string | null;
  quota: AiQuota;
  openLogin: () => void;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
  recommendations: Record<string, ItemState>;
  requesting: boolean;
  // `request` menentukan sumber jawaban: API nyata, atau data contoh untuk audit contoh.
  requestAll: <T extends { key: string }>(targets: T[], request: (target: T) => Promise<Remediation | null>) => Promise<void>;
};

const Context = createContext<Session | null>(null);

export function useSession() {
  const value = useContext(Context);
  if (!value) throw new Error("useSession harus di dalam SessionProvider");
  return value;
}

// Sesi dari GET /auth/me (cookie Sanctum). Permintaan rekomendasi AI berjalan di sini agar tidak putus saat pindah tab.
export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<Session["status"]>("loading");
  const [authError, setAuthError] = useState<string | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [quota, setQuota] = useState<AiQuota>(noQuota);
  const [recommendations, setRecommendations] = useState<Record<string, ItemState>>({});
  const [requesting, setRequesting] = useState(false);
  const generation = useRef(0);

  const refresh = useCallback(async () => {
    try {
      const me = await getMe();
      setUser(me);
      setQuota(me?.ai_quota ?? noQuota);
      setAuthError(null);
      setStatus("ready");
    } catch {
      setUser(null);
      setAuthError("Status login tidak dapat diperiksa.");
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sinkronisasi awal dengan sesi di server
    void refresh();
  }, [refresh]);

  const requestAll: Session["requestAll"] = async (targets, request) => {
    if (requesting) return;
    setRequesting(true);
    const run = generation.current;
    await runBatch(
      targets,
      quota.remaining,
      request,
      (key, state) => setRecommendations((all) => ({ ...all, [key]: state })),
      () => setQuota((q) => ({ ...q, used: q.used + 1, remaining: Math.max(0, q.remaining - 1) })),
      () => generation.current !== run,
    );
    if (generation.current === run) setRequesting(false);
  };

  const logout = async () => {
    try {
      await apiLogout();
    } catch (e) {
      // Sesi di server belum tentu berakhir: pertahankan state login dan beri tahu pengguna.
      setAuthError(e instanceof Error ? e.message : "Gagal keluar.");
      return;
    }
    generation.current++;
    setUser(null);
    setQuota(noQuota);
    setAuthError(null);
    setRequesting(false);
    setRecommendations({});
  };

  return (
    <Context.Provider value={{ loggedIn: user !== null, user, status, authError, quota, openLogin: () => setLoginOpen(true), refresh, logout, recommendations, requesting, requestAll }}>
      {children}
      {loginOpen && <LoginModal onClose={() => setLoginOpen(false)} />}
    </Context.Provider>
  );
}
