import { Clock, Code, Eye, FileText, Lock, Package, ShieldCheck, Sparkles, Trash2, Upload, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Badge, container, SampleLabel, SeverityBadge } from "@/components/ui";
import { audits, findings, vulnerabilities } from "@/lib/mock";

export function Dashboard() {
  const audit = audits[0];
  const by = audit.summary.findings_by_severity!;
  const stats = [
    ["Skor SAST", audit.health_score, "bg-surface"],
    ["Kritis (SAST)", by.critical, "bg-surface"],
    ["Sedang (SAST)", by.medium, "bg-surface"],
    ["Kerentanan dependensi", audit.summary.vulnerabilities_total, "bg-surface"],
  ] as const;
  return (
    <section className={container} aria-label="Contoh dashboard">
      <div className="rounded-[36px] bg-surface p-3 sm:p-10">
        <div className="rounded-3xl bg-white p-4 shadow-[0_0_80px_rgb(59_108_246/0.18)] sm:p-6">
          <p className="flex flex-wrap items-center gap-2 font-semibold">{audit.repository_name} <SampleLabel /></p>
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {stats.map(([label, value, tone]) => (
              <div key={label} className={`rounded-2xl p-4 ${tone}`}><p className="text-sm">{label}</p><p className="text-3xl font-bold">{value}</p></div>
            ))}
          </div>
          <ul className="mt-4 divide-y divide-line">
            {findings.slice(0, 3).map((f) => (
              <li key={f.id} className="flex items-center gap-3 py-3">
                <ShieldCheck size={18} strokeWidth={1.75} className="shrink-0 text-ink" />
                <div className="min-w-0"><p className="truncate font-mono text-sm font-semibold">{f.rule_id}</p><p className="truncate font-mono text-xs text-muted">{f.file_path}:{f.line_start}</p></div>
                <span className="ml-auto"><SeverityBadge severity={f.severity} /></span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

type FeatureProps = { id: string; tag: string; tone: string; bg: string; title: string; text: string; points: [LucideIcon, string][]; flip?: boolean; children: ReactNode };

function Feature({ id, tag, tone, bg, title, text, points, flip, children }: FeatureProps) {
  return (
    <section id={id} className={`${container} grid items-center gap-8 py-16 md:grid-cols-2`}>
      <div data-reveal>
        <Badge tone={tone}>{tag}</Badge>
        <h2 className="mt-4 text-3xl font-medium tracking-tight sm:text-4xl">{title}</h2>
        <p className="mt-3 text-muted">{text}</p>
        <ul className="mt-6 divide-y divide-line border-t border-line text-sm">
          {points.map(([Icon, label]) => <li key={label} className="flex items-center gap-3 py-3"><Icon size={16} strokeWidth={1.75} />{label}</li>)}
        </ul>
      </div>
      <div data-reveal className={`min-w-0 rounded-[28px] p-5 sm:p-8 ${bg} ${flip ? "md:order-first" : ""}`}>
        <div className="space-y-3 rounded-2xl bg-white p-4 shadow-soft"><SampleLabel />{children}</div>
      </div>
    </section>
  );
}

function CardGrid({ id, tag, tone, title, columns, items }: { id: string; tag: string; tone: string; title: string; columns: string; items: [LucideIcon, string, string][] }) {
  return (
    <section id={id} className={`${container} py-16`}>
      <Badge tone={tone}>{tag}</Badge>
      <h2 className="mt-4 text-3xl font-medium tracking-tight sm:text-4xl">{title}</h2>
      <ol className={`mt-8 grid gap-4 sm:grid-cols-2 ${columns}`}>
        {items.map(([Icon, heading, text]) => (
          <li key={heading} data-reveal className="rounded-3xl bg-surface p-6">
            <Icon size={20} strokeWidth={1.75} className="text-ink" />
            <h3 className="mt-4 font-semibold">{heading}</h3>
            <p className="mt-1 text-sm text-muted">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Features() {
  return (
    <>
      <Feature id="sast" tag="SAST" tone="border border-line text-ink" bg="bg-surface" title="Baca kodenya, baris demi baris." text="Semgrep dan ESLint memeriksa file JavaScript dan TypeScript."
        points={[[ShieldCheck, "Temuan dikelompokkan per tingkat keparahan"], [FileText, "Lokasi file, nomor baris, dan cuplikan kode"], [Eye, "Metrik kompleksitas dan skor kesehatan dari SAST"]]}>
        <p className="font-mono text-sm font-semibold">{findings[0].file_path}:{findings[0].line_start}</p>
        <pre className="overflow-x-auto rounded-xl bg-pink-soft p-3 font-mono text-xs">{findings[0].code_snippet}</pre>
      </Feature>
      <Feature id="sca" flip tag="SCA" tone="border border-line text-ink" bg="bg-surface" title="Cek paket yang kamu pakai." text="Versi terpasang dicocokkan dengan advisori di OSV.dev."
        points={[[FileText, "Membaca package.json dan package-lock.json"], [Package, "Daftar advisori per paket"], [Eye, "Paket tanpa versi pasti ditandai tidak diperiksa"]]}>
        <ul className="divide-y divide-line">
          {vulnerabilities.slice(0, 3).map((v) => (
            <li key={v.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0"><p className="text-sm font-semibold">{v.dependency.name} {v.dependency.version}</p><p className="truncate font-mono text-xs text-muted">{v.aliases?.[0]}</p></div>
              <SeverityBadge severity={v.severity} />
            </li>
          ))}
        </ul>
      </Feature>
      <Feature id="ai" tag="Rekomendasi AI" tone="border border-line text-ink" bg="bg-surface" title="Pahami masalahnya, bandingkan perbaikannya." text="Untuk pengguna yang login. Saran AI tidak diterapkan otomatis, periksa dulu sebelum dipakai."
        points={[[Eye, "Penjelasan mengapa kode berisiko"], [Code, "Kode asli dan saran berdampingan"], [Clock, "Kuota harian per akun"]]}>
        <p className="text-sm font-semibold">Sebelum</p>
        <pre className="overflow-x-auto rounded-xl bg-pink-soft p-3 font-mono text-xs">{'db.raw("... id = " + id)'}</pre>
        <p className="text-sm font-semibold">Sesudah</p>
        <pre className="overflow-x-auto rounded-xl bg-green-soft p-3 font-mono text-xs">{'db.query("... id = $1", [id])'}</pre>
      </Feature>
      <CardGrid id="cara-kerja" tag="Cara kerja" tone="border border-line text-ink" title="Empat langkah, tanpa konfigurasi." columns="lg:grid-cols-4"
        items={[[Upload, "1. Masukkan repositori", "Unggah ZIP atau tempel URL Git publik, maksimal 50 MB."], [Clock, "2. Tunggu pemindaian", "SAST dan SCA berjalan di background. Statusnya bisa dipantau."], [Eye, "3. Baca hasilnya", "Temuan, lokasi baris, skor kesehatan, dan kerentanan dependensi."], [Sparkles, "4. Minta saran AI", "Login untuk rekomendasi perbaikan dan perbandingan kode."]]} />
      <CardGrid id="keamanan" tag="Keamanan" tone="border border-line text-ink" title="Dibuat hati-hati, jujur soal batasnya." columns="lg:grid-cols-3"
        items={[[Lock, "Kodemu tidak dijalankan", "Repositori hanya dibaca. Tidak ada instalasi dependensi atau eksekusi skrip."], [Trash2, "Workspace dibersihkan", "Folder kerja sementara dihapus setelah audit selesai atau gagal."], [Eye, "Hasil apa adanya", "Hasil kosong tidak berarti aman. Yang tidak diperiksa tidak dianggap lolos."]]} />
    </>
  );
}
