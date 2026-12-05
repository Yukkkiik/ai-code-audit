import { Braces, Clock, Code, FileArchive, FileJson, GitBranch, Lock, Package, ShieldCheck, Sparkles } from "lucide-react";

const items = [
  [FileArchive, "ZIP"], [GitBranch, "Git"], [Braces, "JavaScript"], [Code, "TypeScript"], [ShieldCheck, "Semgrep"],
  [Code, "ESLint"], [Package, "npm"], [FileJson, "lockfile"], [Lock, "OSV.dev"], [Sparkles, "Saran AI"], [Clock, "Background"],
] as const;

export function IconBand() {
  return (
    <section data-band aria-label="Yang diperiksa" className="overflow-hidden py-16">
      <div data-marquee className="flex w-max">
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1} className="flex">
            {items.map(([Icon, label], i) => (
              <li key={label} className="mx-2 flex size-24 flex-col items-center justify-center gap-1.5 rounded-full border border-line bg-surface text-xs text-muted" style={{ transform: `translateY(${Math.round(Math.sin((i / items.length) * Math.PI * 2) * 24)}px)` }}>
                <Icon size={22} strokeWidth={1.5} className="text-ink" aria-hidden />{label}
              </li>
            ))}
          </ul>
        ))}
      </div>
      <div className="mt-8 text-center"><button type="button" data-pause hidden className="rounded-full px-3 py-1 text-xs text-muted hover:bg-surface">Jeda animasi</button></div>
    </section>
  );
}
