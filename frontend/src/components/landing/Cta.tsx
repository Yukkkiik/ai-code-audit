"use client";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { btn, container } from "@/components/ui";
import { useSession } from "@/components/ui/Session";

export function Cta() {
  const { loggedIn, openLogin } = useSession();
  return (
    <section className={`${container} py-16`}>
      <div data-reveal className="rounded-[36px] bg-ink px-6 py-14 text-center text-white">
        <h2 className="text-3xl font-bold tracking-tight">Mulai audit pertamamu.</h2>
        <p className="mt-3 text-sm text-white/70">Tanpa akun. Login kalau ingin riwayat, rekomendasi AI, dan ekspor PDF/JSON.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/#mulai" className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-ink hover:bg-white/85">Mulai audit <ArrowRight size={16} /></Link>
          {!loggedIn && <button onClick={openLogin} className={`${btn.primary} border border-white/30`}>Masuk dengan Google</button>}
        </div>
      </div>
    </section>
  );
}
