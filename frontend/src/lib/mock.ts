// SEMUA data di file ini adalah CONTOH. Belum ada integrasi backend.
import type { AiQuota, AiReport, Audit, Dependency, Finding, Metric, Vulnerability } from "./types";

export const DEMO_ID = "01JD3X5W8Q2G7B9N4K6M1R0T2Y";

const base: Audit = {
  id: DEMO_ID,
  source_type: "git",
  repository_name: "acme-corp/api-gateway",
  repository_url: "https://github.com/acme-corp/api-gateway",
  commit_sha: "a1b2c3d4e5f6",
  status: "completed",
  sast: { status: "completed", error: null },
  sca: { status: "completed", error: null },
  health_score: 72,
  health_category: "fair",
  summary: {
    findings_by_severity: { critical: 1, high: 2, medium: 1, low: 1, info: 0 },
    dependencies_total: 5,
    dependencies_unresolved: 1,
    vulnerabilities_total: 4,
  },
  error: null,
  created_at: "2026-11-14T14:00:00Z",
};

export const audits: Audit[] = [
  base,
  {
    ...base,
    id: "01JD3X5W8Q2G7B9N4K6M1R0AAA",
    source_type: "zip",
    repository_name: "toko-online.zip",
    repository_url: null,
    commit_sha: null,
    status: "partial",
    sast: { status: "partial", error: "ESLint tidak selesai pada sebagian file." },
    sca: { status: "failed", error: "OSV.dev tidak dapat dihubungi." },
    summary: { ...base.summary, dependencies_total: null, dependencies_unresolved: null, vulnerabilities_total: null },
    created_at: "2026-11-12T09:30:00Z",
  },
  {
    ...base,
    id: "01JD3X5W8Q2G7B9N4K6M1R0BBB",
    repository_name: "acme-corp/legacy-app",
    status: "failed",
    sast: { status: "pending", error: null },
    sca: { status: "pending", error: null },
    health_score: null,
    health_category: null,
    summary: { findings_by_severity: null, dependencies_total: null, dependencies_unresolved: null, vulnerabilities_total: null },
    error: { code: "REPOSITORY_NOT_FOUND", message: "Repositori tidak ditemukan atau tidak publik." },
    created_at: "2026-11-10T07:15:00Z",
  },
  {
    ...base,
    id: "01JD3X5W8Q2G7B9N4K6M1R0CCC",
    repository_name: "acme-corp/web-dashboard",
    status: "scanning",
    sast: { status: "running", error: null },
    sca: { status: "running", error: null },
    health_score: null,
    health_category: null,
    summary: { findings_by_severity: null, dependencies_total: null, dependencies_unresolved: null, vulnerabilities_total: null },
    created_at: "2026-11-09T08:00:00Z",
  },
];

export const findings: Finding[] = [
  { id: 1, tool: "semgrep", rule_id: "js-sql-injection", category: "security", severity: "critical", file_path: "src/db/users.ts", line_start: 42, line_end: 42, column_start: 3, code_snippet: "const q = \"SELECT * FROM users WHERE id = '\" + id + \"'\";", message: "Input pengguna digabung langsung ke query SQL.", cwe: "CWE-89" },
  { id: 2, tool: "semgrep", rule_id: "js-hardcoded-secret", category: "security", severity: "high", file_path: "src/config/jwt.ts", line_start: 12, line_end: 12, column_start: 1, code_snippet: "export const JWT_SECRET = \"contoh-rahasia\";", message: "Secret ditulis langsung di kode.", cwe: "CWE-798" },
  { id: 3, tool: "semgrep", rule_id: "js-eval-injection", category: "security", severity: "high", file_path: "src/utils/calc.js", line_start: 4, line_end: 4, column_start: 3, code_snippet: "eval(userInput);", message: "eval dipanggil dengan input yang dapat dikendalikan pengguna.", cwe: "CWE-95" },
  { id: 4, tool: "semgrep", rule_id: "js-cors-wildcard", category: "security", severity: "medium", file_path: "src/server.ts", line_start: 88, line_end: 88, column_start: 5, code_snippet: "app.use(cors({ origin: \"*\" }));", message: "CORS mengizinkan semua origin.", cwe: "CWE-942" },
  { id: 5, tool: "eslint", rule_id: "no-unused-vars", category: "quality", severity: "low", file_path: "src/server.ts", line_start: 7, line_end: 7, column_start: 7, code_snippet: "const unused = 1;", message: "'unused' is assigned a value but never used.", cwe: null },
];

export const sastScan = {
  tools: [
    { tool: "eslint", status: "completed", files_scanned: 14, findings_count: 1 },
    { tool: "semgrep", status: "completed", files_scanned: 14, findings_count: 4 },
  ],
  note: "Semgrep: 4 temuan. ESLint: 1 temuan.",
};

export const metrics: Metric[] = [
  { scope: "file", language: "typescript", file_path: "src/db/users.ts", function_name: null, line_start: null, loc: 120, sloc: 96, cyclomatic_complexity: 11, maintainability_index: "68.40" },
  { scope: "file", language: "typescript", file_path: "src/server.ts", function_name: null, line_start: null, loc: 140, sloc: 110, cyclomatic_complexity: 9, maintainability_index: "71.15" },
  { scope: "file", language: "javascript", file_path: "src/utils/calc.js", function_name: null, line_start: null, loc: 30, sloc: 24, cyclomatic_complexity: 4, maintainability_index: "82.30" },
  { scope: "function", language: "typescript", file_path: "src/db/users.ts", function_name: "queryUser", line_start: 40, loc: 22, sloc: 18, cyclomatic_complexity: 7, maintainability_index: "74.02" },
];

const dep = (id: number, name: string, version: string | null, spec: string, count: number | null, extra: Partial<Dependency> = {}): Dependency => ({
  id, name, version, declared_spec: spec, scope: "production", relation: "direct", manifest_path: "package-lock.json",
  version_status: version ? "exact" : "unresolved", unresolved_reason: version ? null : "Tidak ada versi pasti di lockfile.",
  osv_status: version ? "queried" : "not_queried", vulnerabilities_count: count, ...extra,
});

export const dependencies: Dependency[] = [
  dep(1, "axios", "0.21.1", "^0.21.0", 2),
  dep(2, "express", "4.18.2", "^4.18.0", 0),
  dep(3, "jsonwebtoken", "8.5.1", "^8.5.0", 1),
  dep(4, "lodash", "4.17.15", "^4.17.0", 1, { relation: "transitive" }),
  dep(5, "left-pad", null, "*", null, { scope: "development" }),
];

const vuln = (id: number, depId: number, osv: string, cve: string, severity: Vulnerability["severity"], summary: string): Vulnerability => {
  const d = dependencies.find((x) => x.id === depId)!;
  return {
    id, osv_id: osv, aliases: [cve], summary, severity, detail_available: true,
    dependency: { id: d.id, name: d.name, version: d.version, scope: d.scope, relation: d.relation },
    published_at: "2021-05-06T16:05:51Z",
    details: `Teks detail contoh untuk ${osv}. Pada data asli, teks ini berasal dari OSV.dev.`,
    reference_urls: [`https://osv.dev/vulnerability/${osv}`],
  };
};

export const vulnerabilities: Vulnerability[] = [
  vuln(45, 3, "GHSA-contoh-0001", "CVE-2022-23529", "critical", "Verifikasi token yang tidak aman pada jsonwebtoken."),
  vuln(46, 1, "GHSA-contoh-0002", "CVE-2021-3749", "high", "ReDoS pada axios."),
  vuln(47, 4, "GHSA-35jh-r3h4-6jhm", "CVE-2021-23337", "high", "Command injection pada lodash."),
  { ...vuln(48, 1, "GHSA-contoh-0004", "", "unknown", ""), aliases: null, summary: null, detail_available: false, details: null, reference_urls: [] },
];

export const scaScan = {
  coverage: { dependencies_total: 5, checked: 4, check_failed: 0, not_checked: 1, unresolved: 1, advisories: 4, advisories_without_detail: 1 },
  note: "Cakupan pemeriksaan tidak lengkap: 1 dependensi tidak diperiksa.",
};

export const aiQuota: AiQuota = { limit: 10, used: 3, remaining: 7, resets_on: "2026-12-06" };

// Contoh rekomendasi project (A-51): data statis, tidak ada panggilan API. Bentuk sama dengan respons `GET /audits/{id}/ai-report`.
export const mockAiReport: AiReport = {
  id: 1, status: "completed", source: "llm",
  content: {
    overview: "Contoh ringkasan: satu temuan injeksi pada kode dan satu advisori pada lodash perlu ditangani lebih dulu. Ringkasan ini berdasarkan seluruh item contoh di bawah.",
    sast: {
      summary: "Dua temuan kode dianalisis; yang berkeparahan tertinggi berkaitan dengan query database dan eval.",
      priorities: [
        { title: "Parameterkan query SQL", reason: "Input pengguna disambung langsung ke query sehingga dapat mengubah perintah.", action: "Pisahkan data dari perintah dengan query berparameter dan validasi input.", refs: [1] },
        { title: "Hindari eval pada input", reason: "Input dieksekusi sebagai kode JavaScript.", action: "Ganti eval dengan pemetaan fungsi yang eksplisit atau JSON.parse untuk data.", refs: [2] },
      ],
    },
    sca: {
      summary: "Satu advisori unik pada lodash dianalisis dari sampel; ini bukan hasil lengkap.",
      priorities: [
        { title: "Tinjau lodash 4.17.20", reason: "Versi terpasang tercatat terdampak command injection.", action: "Tinjau advisori dan perbarui lodash ke versi perbaikan yang tercatat setelah diuji.", refs: ["GHSA-35jh-r3h4-6jhm"] },
      ],
    },
    next_steps: ["Mulai dari temuan keparahan tertinggi.", "Jalankan ulang audit setelah perbaikan."],
  },
  coverage: { sast: { findings_total: 2, findings_included: 2 }, sca: { advisories_total: 1, advisories_included: 1, vulnerability_rows_total: 1 } },
  advisory_notice: "Saran ini bersifat advisory dan wajib ditinjau developer sebelum diterapkan.",
  provider: null, model: "contoh", created_at: "2026-12-07T00:00:00Z",
};
