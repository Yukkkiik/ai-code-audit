import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/lib/api";

type Load<T> = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: T };

// `load` harus stabil (useCallback) agar tidak memuat ulang setiap render.
export function useLoad<T>(load: () => Promise<T>, enabled = true) {
  const [state, setState] = useState<Load<T>>({ status: "loading" });
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    load().then(
      (data) => { if (!cancelled) setState({ status: "ready", data }); },
      (e) => { if (!cancelled) setState({ status: "error", message: e instanceof ApiError ? e.message : "Data gagal dimuat." }); },
    );
    return () => { cancelled = true; };
  }, [load, enabled, run]);

  const reload = useCallback(() => {
    setState({ status: "loading" });
    setRun((n) => n + 1);
  }, []);
  return { state, reload };
}
