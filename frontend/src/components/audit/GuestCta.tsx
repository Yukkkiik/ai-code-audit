"use client";
import { btn, card } from "@/components/ui";
import { useSession } from "@/components/ui/Session";

// Satu ajakan per halaman hasil (bukan per temuan). User login tidak melihatnya.
export function GuestCta() {
  const { loggedIn, openLogin } = useSession();
  if (loggedIn) return null;
  return (
    <section className={`${card} flex flex-wrap items-center justify-between gap-3`}>
      <p className="text-sm text-muted">Halaman ini hanya menampilkan temuan. Rekomendasi perbaikan tersedia untuk pengguna yang login.</p>
      <button className={btn.primary} onClick={openLogin}>Login untuk rekomendasi perbaikan</button>
    </section>
  );
}
