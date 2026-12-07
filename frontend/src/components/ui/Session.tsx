"use client";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { LoginModal } from "@/components/modals/LoginModal";
import { getMe, logout as apiLogout } from "@/lib/api";
import type { AiQuota, User } from "@/lib/types";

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
};

const Context = createContext<Session | null>(null);

export function useSession() {
  const value = useContext(Context);
  if (!value) throw new Error("useSession harus di dalam SessionProvider");
  return value;
}

// Sesi dari GET /auth/me (cookie Sanctum). Rekomendasi AI diminta dari AiReportLive (A-51).
export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<Session["status"]>("loading");
  const [authError, setAuthError] = useState<string | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [quota, setQuota] = useState<AiQuota>(noQuota);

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


  const logout = async () => {
    try {
      await apiLogout();
    } catch (e) {
      // Sesi di server belum tentu berakhir: pertahankan state login dan beri tahu pengguna.
      setAuthError(e instanceof Error ? e.message : "Gagal keluar.");
      return;
    }
    setUser(null);
    setQuota(noQuota);
    setAuthError(null);
  };

  return (
    <Context.Provider value={{ loggedIn: user !== null, user, status, authError, quota, openLogin: () => setLoginOpen(true), refresh, logout }}>
      {children}
      {loginOpen && <LoginModal onClose={() => setLoginOpen(false)} />}
    </Context.Provider>
  );
}
