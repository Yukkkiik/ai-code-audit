import type { User } from "./types.ts";

// Semua request lewat proxy Next (next.config.ts) agar same-origin; lihat API_CONTRACT.md untuk bentuk envelope.
const BASE = "/api/v1";
const CSRF_PATH = "/sanctum/csrf-cookie";
const TIMEOUT_MS = 15_000;
const GENERIC_MESSAGE = "Layanan tidak dapat dihubungi. Coba lagi nanti.";
const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export class ApiError extends Error {
  status: number;
  code: string;
  details: Record<string, string[]> | null;
  constructor(status: number, code: string, message: string, details: Record<string, string[]> | null = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export type ApiResult<T> = { data: T; meta?: Record<string, unknown> };
// timeoutMs: hanya untuk request yang memang lama (mis. LLM sinkron); bawaan 15 dtk.
type Options = { method?: string; body?: unknown; headers?: Record<string, string>; timeoutMs?: number };

function readCookie(name: string): string | null {
  const cookies = (globalThis as { document?: { cookie: string } }).document?.cookie ?? "";
  for (const part of cookies.split("; ")) {
    const i = part.indexOf("=");
    if (part.slice(0, i) === name) return decodeURIComponent(part.slice(i + 1));
  }
  return null;
}

// Jaringan, timeout, dan proxy mati disamakan: pesan asli exception tidak ditampilkan.
async function send(url: string, init: RequestInit, timeoutMs = TIMEOUT_MS): Promise<Response> {
  try {
    return await fetch(url, { ...init, credentials: "include", cache: "no-store", signal: AbortSignal.timeout(timeoutMs) });
  } catch {
    throw new ApiError(0, "NETWORK", GENERIC_MESSAGE);
  }
}

async function refreshCsrf() {
  const res = await send(CSRF_PATH, { method: "GET" });
  if (!res.ok) throw new ApiError(res.status, "CSRF_UNAVAILABLE", GENERIC_MESSAGE);
}

async function toError(res: Response): Promise<ApiError> {
  const body = await res.json().catch(() => null);
  const error = body?.error;
  if (typeof error?.code === "string" && typeof error?.message === "string") {
    return new ApiError(res.status, error.code, error.message, error.details ?? null);
  }
  return new ApiError(res.status, "UNKNOWN", GENERIC_MESSAGE);
}

export async function apiFetch<T = unknown>(path: string, { method = "GET", body, headers: extra, timeoutMs }: Options = {}, retried = false): Promise<ApiResult<T>> {
  const headers = new Headers({ Accept: "application/json", ...extra });
  let payload: BodyInit | undefined;
  if (body instanceof FormData) payload = body;
  else if (body !== undefined) {
    payload = JSON.stringify(body);
    headers.set("Content-Type", "application/json");
  }
  if (MUTATING.has(method)) {
    if (!readCookie("XSRF-TOKEN")) await refreshCsrf();
    const token = readCookie("XSRF-TOKEN");
    if (token) headers.set("X-XSRF-TOKEN", token);
  }
  const res = await send(BASE + path, { method, headers, body: payload }, timeoutMs);
  // Token kedaluwarsa: ambil ulang dan ulangi satu kali saja.
  if (res.status === 419 && !retried) {
    await refreshCsrf();
    return apiFetch<T>(path, { method, body, headers: extra, timeoutMs }, true);
  }
  if (!res.ok) throw await toError(res);
  if (res.status === 204) return { data: null as T };
  const parsed = await res.json().catch(() => null);
  if (!parsed || !("data" in parsed)) throw new ApiError(res.status, "BAD_RESPONSE", GENERIC_MESSAGE);
  return parsed as ApiResult<T>;
}

// Berkas (bukan amplop {data}). Batas waktu mencakup pengunduhan isi; tipe yang tidak sesuai bukan berkas yang diminta.
export async function apiDownload(path: string, type: string, timeoutMs: number, headers?: Record<string, string>): Promise<Blob> {
  const res = await send(BASE + path, { method: "GET", headers: { ...headers, Accept: `${type}, application/json` } }, timeoutMs);
  if (!res.ok) throw await toError(res);
  if (!res.headers.get("Content-Type")?.startsWith(type)) throw new ApiError(res.status, "BAD_RESPONSE", GENERIC_MESSAGE);
  try {
    return await res.blob();
  } catch {
    throw new ApiError(0, "NETWORK", GENERIC_MESSAGE);
  }
}

// null = guest (401). Error lain dilempar agar UI tidak salah menganggap pengguna guest atau login.
export async function getMe(): Promise<User | null> {
  try {
    return (await apiFetch<User>("/auth/me")).data;
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return null;
    throw e;
  }
}

export async function logout() {
  await apiFetch("/auth/logout", { method: "POST" });
}
