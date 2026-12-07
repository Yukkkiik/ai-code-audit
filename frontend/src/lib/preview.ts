// ?contoh=loading|kosong|error untuk melihat state halaman.
export type Preview = "loading" | "kosong" | "error" | undefined;

export function toPreview(value: string | undefined): Preview {
  return value === "loading" || value === "kosong" || value === "error" ? value : undefined;
}
