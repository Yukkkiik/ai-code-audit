import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/lib/api";

type Result<T> = { status: "error"; message: string; httpStatus?: number } | { status: "ready"; data: T };
export type Load<T> = { status: "loading" } | Result<T>;

// `load` harus stabil (useCallback). Saat `load` berganti (filter/halaman baru) atau reload dipanggil, state kembali "loading".
export function useLoad<T>(load: () => Promise<T>, enabled = true) {
  const [done, setDone] = useState<{ load: () => Promise<T>; run: number; result: Result<T> } | null>(null);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const settle = (result: Result<T>) => { if (!cancelled) setDone({ load, run, result }); };
    load().then(
      (data) => settle({ status: "ready", data }),
      (e) => settle({ status: "error", message: e instanceof ApiError ? e.message : "Data gagal dimuat.", httpStatus: e instanceof ApiError ? e.status : undefined }),
    );
    return () => { cancelled = true; };
  }, [load, enabled, run]);

  const reload = useCallback(() => setRun((n) => n + 1), []);
  const state: Load<T> = done && done.load === load && done.run === run ? done.result : { status: "loading" };
  return { state, reload };
}
