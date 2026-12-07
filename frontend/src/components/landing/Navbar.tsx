"use client";
import Link from "next/link";
import { btn, container } from "@/components/ui";
import { useSession } from "@/components/ui/Session";

const links = [["SAST", "/#sast"], ["SCA", "/#sca"], ["Rekomendasi AI", "/#ai"], ["Cara kerja", "/#cara-kerja"]] as const;

export function Navbar() {
  const { loggedIn, user, status, authError, openLogin, refresh, logout } = useSession();
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white/90 backdrop-blur">
      <nav aria-label="Utama" className={`${container} flex h-16 items-center justify-between gap-3`}>
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight">
            <span aria-hidden className="size-5 rounded-md bg-ink" />AuditKode
          </Link>
          <ul className="hidden gap-6 text-sm text-muted md:flex">
            {links.map(([label, href]) => <li key={href}><Link href={href} className="hover:text-ink">{label}</Link></li>)}
          </ul>
        </div>
        <div className="flex items-center gap-2" aria-busy={status === "loading"}>
          {authError && (
            <button className="hidden text-xs text-pink-ink underline sm:inline" role="alert" onClick={status === "error" ? refresh : undefined}>
              {authError}{status === "error" && " Coba lagi"}
            </button>
          )}
          {status === "loading" ? (
            <span aria-hidden className="h-10 w-40 animate-pulse rounded-full bg-surface" />
          ) : loggedIn ? (
            <>
              <span className="hidden max-w-40 truncate text-sm text-muted md:inline">{user?.name}</span>
              <Link href="/history" className={btn.secondary}>Riwayat</Link>
              <button className={btn.primary} onClick={() => void logout()}>Keluar</button>
            </>
          ) : (
            <>
              <Link href="/#mulai" className={`${btn.secondary} hidden! sm:inline-flex!`}>Coba sebagai tamu</Link>
              <button className={btn.primary} onClick={openLogin}>
                <span>Masuk<span className="hidden sm:inline"> dengan Google</span></span>
              </button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
