// Bentuk data mengikuti API_CONTRACT.md backend.
export type Severity = "critical" | "high" | "medium" | "low" | "info" | "unknown";
export type FindingSeverity = Exclude<Severity, "unknown">;
export type VulnSeverity = Exclude<Severity, "info">;
export type AuditStatus = "queued" | "ingesting" | "scanning" | "completed" | "partial" | "failed";
export type StageStatus = "pending" | "running" | "completed" | "partial" | "failed" | "skipped";

export type Audit = {
  id: string;
  source_type: "zip" | "git";
  repository_name: string;
  repository_url: string | null;
  commit_sha: string | null;
  status: AuditStatus;
  sast: { status: StageStatus; error: string | null };
  sca: { status: StageStatus; error: string | null };
  health_score: number | null;
  health_category: "good" | "fair" | "poor" | null;
  summary: {
    findings_by_severity: Record<FindingSeverity, number> | null;
    dependencies_total: number | null;
    dependencies_unresolved: number | null;
    vulnerabilities_total: number | null;
  };
  error: { code: string; message: string } | null;
  created_at: string;
};

export type Finding = {
  id: number;
  tool: "semgrep" | "eslint";
  rule_id: string;
  category: "security" | "quality" | "best_practice";
  severity: FindingSeverity;
  file_path: string;
  line_start: number;
  line_end: number;
  column_start: number;
  code_snippet: string;
  message: string;
  cwe: string | null;
};

export type Metric = {
  scope: "file" | "function";
  language: string;
  file_path: string;
  function_name: string | null;
  line_start: number | null;
  loc: number;
  sloc: number;
  cyclomatic_complexity: number;
  maintainability_index: string | null;
  halstead_volume?: string | null;
};

export type Dependency = {
  id: number;
  name: string;
  version: string | null;
  declared_spec: string;
  scope: "production" | "development";
  relation: "direct" | "transitive";
  manifest_path: string;
  version_status: "exact" | "unresolved";
  unresolved_reason: string | null;
  osv_status: string;
  vulnerabilities_count: number | null;
};

export type Vulnerability = {
  id: number;
  osv_id: string;
  aliases: string[] | null;
  summary: string | null;
  severity: VulnSeverity;
  detail_available: boolean;
  dependency: Pick<Dependency, "id" | "name" | "version" | "scope" | "relation">;
  published_at: string | null;
  details: string | null;
  reference_urls: string[];
  severity_vectors?: unknown;
};

// Item daftar tidak memuat details/reference_urls (hanya di endpoint detail).
export type VulnerabilityItem = Omit<Vulnerability, "details" | "reference_urls">;

// Rekomendasi AI per audit (A-51). Semua teks di `content` berasal dari LLM: data tidak tepercaya, hanya boleh dirender sebagai teks.
export type AiReportSection<Ref extends number | string> = {
  summary: string;
  priorities: { title: string; reason: string; action: string; refs: Ref[] }[];
};
export type AiReportCoverage = {
  sast: { findings_total: number; findings_included: number } | null;
  sca: { advisories_total: number; advisories_included: number; vulnerability_rows_total: number } | null;
};
export type AiReport = {
  id: number;
  status: "completed";
  source: "llm";
  content: { overview: string; sast: AiReportSection<number> | null; sca: AiReportSection<string> | null; next_steps: string[] };
  coverage: AiReportCoverage;
  advisory_notice: string;
  provider: string | null;
  model: string | null;
  created_at: string;
};

export type AiQuota = { limit: number; used: number; remaining: number; resets_on: string };

export type User = { id: number; name: string; email: string; avatar_url: string | null; ai_quota: AiQuota };

export type AuditCreated = { audit: Audit; guest_token?: string };

export type PageMeta = { current_page: number; per_page: number; total: number; last_page: number };
export type SastScanMeta = {
  status: StageStatus;
  message: string | null;
  health_score: number | null;
  health_category: "good" | "fair" | "poor" | null;
  tools: { tool: string; status: string; files_scanned: number | null; findings_count: number | null; error_message?: string | null }[];
  note: string | null;
};
export type ScaCoverage = {
  dependencies_total: number;
  checked: number;
  check_failed: number;
  not_checked: number;
  unresolved: number;
  advisories: number;
  advisories_without_detail: number;
};
export type ScaScanMeta = { status: StageStatus; message: string | null; coverage: ScaCoverage; note: string | null };
export type Page<T> = { data: T[]; meta: PageMeta };
export type Paginated<T, S> = { data: T[]; meta: PageMeta & { scan: S } };
