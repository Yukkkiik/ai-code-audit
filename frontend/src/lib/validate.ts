// Pemeriksaan awal di klien; backend tetap penentu (magic bytes, DNS, ukuran hasil ekstraksi).
export const MAX_ZIP_BYTES = 50 * 1024 * 1024;
const GIT_HOSTS = ["github.com", "gitlab.com", "bitbucket.org"];

export function zipError(file: { name: string; size: number }): string | null {
  if (!file.name.toLowerCase().endsWith(".zip")) return "Berkas harus berekstensi .zip.";
  if (file.size > MAX_ZIP_BYTES) return "Ukuran berkas melebihi 50 MB.";
  return null;
}

export function gitUrlError(value: string): string | null {
  if (value.length > 2048) return "URL terlalu panjang.";
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return "URL tidak valid. Contoh: https://github.com/user/repo";
  }
  if (url.protocol !== "https:") return "URL harus menggunakan https.";
  if (url.username || url.password) return "URL tidak boleh memuat nama pengguna atau token.";
  if (url.port) return "URL tidak boleh memakai port khusus.";
  if (value.includes("?") || value.includes("#")) return "URL tidak boleh memuat query atau fragment.";
  if (!GIT_HOSTS.includes(url.hostname)) return `Host harus salah satu dari ${GIT_HOSTS.join(", ")}.`;
  if (url.pathname.split("/").filter(Boolean).length < 2) return "URL harus menunjuk ke repositori (pemilik/nama).";
  return null;
}
