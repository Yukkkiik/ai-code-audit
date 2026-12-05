// ?contoh=loading|kosong|error untuk melihat state halaman.
export type Preview = "loading" | "kosong" | "error" | undefined;
export type PageProps = { params: Promise<{ id: string }>; searchParams: Promise<{ contoh?: string; baru?: string }> };

export function toPreview(value: string | undefined): Preview {
  return value === "loading" || value === "kosong" || value === "error" ? value : undefined;
}
