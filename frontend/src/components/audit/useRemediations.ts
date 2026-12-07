import { useCallback, useMemo } from "react";
import { useLoad } from "@/components/audit/useLoad";
import { useSession } from "@/components/ui/Session";
import { listRemediations, remediationKey, type TargetType } from "@/lib/remediation";
import type { Remediation } from "@/lib/types";

// Rekomendasi yang sudah ada untuk satu audit nyata (server + hasil sesi ini). Hanya user login pemilik audit yang memanggil API (A-49).
export function useRemediations(auditId: string, enabled: boolean) {
  const { loggedIn, status, recommendations } = useSession();
  const active = enabled && loggedIn && status === "ready";
  const load = useCallback(() => listRemediations(auditId), [auditId]);
  const { state, reload } = useLoad(load, active);

  // Audit guest tidak dimiliki akun: backend membalas 404 pada daftar.
  const notOwned = state.status === "error" && state.httpStatus === 404;
  const byKey = useMemo(() => {
    const map = new Map<string, Remediation>();
    // Daftar terbaru dulu: yang pertama per target dipertahankan.
    if (state.status === "ready")
      for (const r of state.data) if (r.target && !map.has(remediationKey(auditId, r.target.type, r.target.id))) map.set(remediationKey(auditId, r.target.type, r.target.id), r);
    for (const [key, item] of Object.entries(recommendations)) if (item.status === "done" && key.startsWith(`${auditId}:`)) map.set(key, item.result);
    return map;
  }, [auditId, state, recommendations]);

  const get = (type: TargetType, id: number) => byKey.get(remediationKey(auditId, type, id));
  return { state, reload, notOwned, byKey, get, active };
}
