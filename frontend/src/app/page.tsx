import { AuditForm } from "@/components/landing/AuditForm";
import { Cta } from "@/components/landing/Cta";
import { HeroParticles } from "@/components/landing/HeroParticles";
import { IconBand } from "@/components/landing/IconBand";
import { Motion, Typed } from "@/components/landing/Motion";
import { Dashboard, Features } from "@/components/landing/Sections";
import { container } from "@/components/ui";

export default function Home() {
  return (
    <Motion>
      <p className="border-b border-line bg-surface px-4 py-2 text-center text-xs">
        <span className="mr-2 rounded-full bg-ink px-2 py-0.5 font-semibold text-white">Info</span>
        Tidak perlu akun untuk memulai audit pertama.
      </p>
      <section className="relative isolate py-16 text-center sm:py-24">
        <HeroParticles />
        <div className={container}>
          <h1 aria-label="Temukan celah di kodemu sebelum orang lain." className="text-[clamp(40px,7vw,76px)] font-medium leading-[1.05] tracking-[-0.035em]">
            <Typed text="Temukan celah di kodemu" />
            <span className="block text-muted"><Typed text="sebelum orang lain." /></span>
          </h1>
          <p data-hero className="mx-auto mt-4 max-w-md text-lg text-muted">Audit keamanan untuk JavaScript/TypeScript dan dependensi npm, dalam satu tempat.</p>
          <div data-hero><AuditForm /></div>
        </div>
      </section>
      <div data-reveal><Dashboard /></div>
      <IconBand />
      <Features />
      <Cta />
      <footer className="overflow-hidden border-t border-line pt-8 text-center">
        <p className="text-xs text-muted">AuditKode · Proyek Tugas Akhir</p>
        <p aria-hidden data-wordmark className="text-[19vw] font-bold leading-none tracking-[-0.05em] xl:text-[240px]">AuditKode</p>
      </footer>
    </Motion>
  );
}
