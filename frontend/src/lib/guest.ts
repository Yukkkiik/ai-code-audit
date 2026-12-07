// Token guest hanya dikirim lewat header X-Guest-Token (tidak pernah di URL). sessionStorage: hilang saat tab ditutup.
type Store = Pick<Storage, "getItem" | "setItem">;
const PREFIX = "auditkode:guest:";

function defaultStore(): Store | null {
  try {
    return (globalThis as { sessionStorage?: Store }).sessionStorage ?? null;
  } catch {
    // Akses storage dapat ditolak (mode privat, kebijakan browser): anggap tidak ada token.
    return null;
  }
}

export function saveGuestToken(auditId: string, token: string, store: Store | null = defaultStore()) {
  try {
    store?.setItem(PREFIX + auditId, token);
  } catch {
    // Tanpa token, guest tidak bisa memuat ulang audit ini; audit tetap berjalan di server.
  }
}

export function getGuestToken(auditId: string, store: Store | null = defaultStore()): string | null {
  try {
    return store?.getItem(PREFIX + auditId) ?? null;
  } catch {
    return null;
  }
}
