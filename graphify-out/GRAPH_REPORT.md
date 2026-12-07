# Graph Report - ai-code-security-audit-platform  (2026-12-07)

## Corpus Check
- 439 files · ~153,663 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 7, .css 2, .xml 1)

## Summary
- 714 nodes · 1255 edges · 138 communities (18 shown, 120 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 49 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `54cb9683`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- results.ts
- RemediationOutputValidator
- api.php
- ScaView.tsx
- AuditScan
- 3. Alternative Flow & Edge Case
- ProjectReportInput
- ARCHITECTURE — AI Code Security Audit Platform
- 1. Konvensi
- mock.ts
- Session.tsx
- ProjectReportService.php
- AuditAiReportTest
- SastView.tsx
- AiReportLive.tsx
- ProjectReportSelector.php
- 2. Skenario Uji per Modul
- Summary.tsx
- 3. Detail Tabel
- IMPLEMENTATION ROADMAP
- ProjectReportInput

## God Nodes (most connected - your core abstractions)
1. `AuditScan` - 37 edges
2. `AuditAiReportTest` - 34 edges
3. `ProjectReportInput` - 25 edges
4. `ProjectOutputValidatorTest` - 17 edges
5. `RemediationOutputValidator` - 17 edges
6. `ApiError` - 15 edges
7. `ProjectOutputValidator` - 14 edges
8. `ProjectReportSelectorTest` - 14 edges
9. `useLoad()` - 14 edges
10. `IMPLEMENTATION ROADMAP` - 13 edges

## Surprising Connections (you probably didn't know these)
- `2.4.1 Data acuan versi perbaikan (internal, tidak dikirim di API)` --references--> `RemediationOutputValidator`  [INFERRED]
  API_CONTRACT.md → backend/app/Services/Ai/RemediationOutputValidator.php
- `Database Foundation` --references--> `DatabaseSchemaTest`  [INFERRED]
  TESTING.md → backend/tests/Feature/Database/DatabaseSchemaTest.php
- `AI Remediation` --references--> `ProjectOutputValidatorTest`  [INFERRED]
  TESTING.md → backend/tests/Unit/Ai/ProjectOutputValidatorTest.php
- `AI Remediation` --references--> `ProjectPromptBuilderTest`  [INFERRED]
  TESTING.md → backend/tests/Unit/Ai/ProjectPromptBuilderTest.php
- `Representasi `Audit`` --references--> `Audit`  [INFERRED]
  API_CONTRACT.md → frontend/src/lib/types.ts

## Import Cycles
- None detected.

## Communities (138 total, 120 thin omitted)

### Community 0 - "results.ts"
Cohesion: 0.13
Nodes (25): guestHeaders(), DependencyQuery, FindingQuery, getDependencies(), getFindings(), getMetrics(), getVulnerabilities(), getVulnerabilityDetail() (+17 more)

### Community 10 - "api.php"
Cohesion: 0.09
Nodes (10): ApiExceptionRenderer, AuditAiReportController, AuditAiReportResource, {closure#1}(), down(), A. Sudah Disetujui (dari master prompt), B. Usulan (menunggu persetujuan), C. Terbuka (perlu keputusan tim — tidak dikarang) (+2 more)

### Community 16 - "ScaView.tsx"
Cohesion: 0.17
Nodes (19): Boundary(), GuestCta(), Findings(), MetricsTable(), SastView(), Advisories(), AdvisoryModal(), Dependencies() (+11 more)

### Community 17 - "AuditScan"
Cohesion: 0.07
Nodes (6): AuditAiReport, AuditScan, {closure#1}(), {closure#2}(), AuditAiReportFactory, ProjectReportSelectorTest

### Community 20 - "3. Alternative Flow & Edge Case"
Cohesion: 0.17
Nodes (11): 1. State Machine Audit, 2. Alur Utama (Happy Path), 3. Alternative Flow & Edge Case, 4. Retry, Timeout, Failed Jobs, 5. Penanganan Error (prinsip), AI, Auth, FLOWS — Alur End-to-End & Penanganan Error (+3 more)

### Community 25 - "ARCHITECTURE — AI Code Security Audit Platform"
Cohesion: 0.22
Nodes (8): 1. Tech Stack, 2. Gambaran Arsitektur, 3. Struktur Folder, 4. Pembagian Modul, 5. Komunikasi Antarkomponen, 6. Alur Sistem Utama (ringkas), 7. Prinsip Keamanan Arsitektur, ARCHITECTURE — AI Code Security Audit Platform

### Community 26 - "1. Konvensi"
Cohesion: 0.11
Nodes (18): 1. Konvensi, 2.1 System, 2.2 Auth (FR-02, FR-03), 2.3.1 Hasil SCA: `dependencies` dan `vulnerabilities` (item 7.7), 2.3.2 Hasil SAST: `findings` dan `metrics` (item 6.7), 2.3 Audit (FR-05, FR-09), 2.4.0 Rekomendasi AI per audit (A-51, item 10.12), 2.4.1 Data acuan versi perbaikan (internal, tidak dikirim di API) (+10 more)

### Community 32 - "mock.ts"
Cohesion: 0.13
Nodes (12): Representasi `Audit`, aiQuota, audits, base, DEMO_ID, dependencies, findings, metrics (+4 more)

### Community 36 - "Session.tsx"
Cohesion: 0.06
Nodes (38): Spesifikasi UI — AuditKode, Context, GOOGLE_LOGIN_URL, noQuota, Session, SessionProvider(), AI_REPORT_TIMEOUT_MS, AiReportErrorKind (+30 more)

### Community 37 - "ProjectReportService.php"
Cohesion: 0.11
Nodes (5): AiReportInProgressException, ProjectPromptBuilder, {closure#3}(), ProjectReportService, ProjectPromptBuilderTest

### Community 48 - "AuditAiReportTest"
Cohesion: 0.09
Nodes (8): AuditAiReportTest, {closure#1}(), {closure#3}(), {closure#5}(), {closure#6}(), complete(), __construct(), DatabaseSchemaTest

### Community 66 - "SastView.tsx"
Cohesion: 0.20
Nodes (7): filterLabel, filters, Loaded, Query, Load, Result, sastScan

### Community 67 - "AiReportLive.tsx"
Cohesion: 0.20
Nodes (10): AiReportLive(), hasResults(), AiReportView(), Section(), QuotaModal(), useSession(), aiReportError(), mockAiReport (+2 more)

### Community 85 - "ProjectReportSelector.php"
Cohesion: 0.11
Nodes (7): {closure#2}(), {closure#1}(), {closure#2}(), {closure#3}(), {closure#5}(), ProjectReportSelector, PromptText

### Community 91 - "2. Skenario Uji per Modul"
Cohesion: 0.13
Nodes (14): 2. Skenario Uji per Modul, 3. Perintah Pengujian (diisi saat setiap tahap selesai), 4. Definition of Done (per fitur), AI Remediation, Audit Management, Auth & Access Control, Background Processing, Database Foundation (+6 more)

### Community 93 - "Summary.tsx"
Cohesion: 0.12
Nodes (11): config, AiReport(), ScaSummary(), SeverityGrid(), stageIcon, stageLabel, StatusBadge(), statusLabel (+3 more)

### Community 96 - "3. Detail Tabel"
Cohesion: 0.09
Nodes (22): 1. Prinsip Desain, 2. Ringkasan Tabel, 3.10 `failed_jobs` (bawaan Laravel), 3.1 `users`, 3.2 `audit_scans`, 3.3 `scan_tool_runs`, 3.4 `scan_findings`, 3.5 `code_metrics` (+14 more)

### Community 98 - "IMPLEMENTATION ROADMAP"
Cohesion: 0.14
Nodes (13): IMPLEMENTATION ROADMAP, TAHAP 0 — Project Preparation, TAHAP 10 — Frontend, Dashboard & Reporting, TAHAP 11 — End-to-End Integration, TAHAP 1 — Backend Foundation, TAHAP 2 — Database Foundation, TAHAP 3 — Audit Management, TAHAP 4 — Repository Ingestion (Yuki) (+5 more)

## Knowledge Gaps
- **120 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `A. Sudah Disetujui (dari master prompt)` connect `api.php` to `RemediationOutputValidator`, `1. Konvensi`, `Session.tsx`?**
  _High betweenness centrality (0.304) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `RemediationOutputValidator` (e.g. with `2.4.1 Data acuan versi perbaikan (internal, tidak dikirim di API)` and `A. Sudah Disetujui (dari master prompt)`) actually correct?**
  _`RemediationOutputValidator` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `results.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `AuditScan` connect `AuditScan` to `AuditAiReportTest`, `api.php`, `ProjectReportService.php`, `ProjectReportSelector.php`?**
  _High betweenness centrality (0.159) - this node is a cross-community bridge._
- **Should `api.php` be split into smaller, more focused modules?**
  _Cohesion score 0.09243697478991597 - nodes in this community are weakly interconnected._
- **Why does `RemediationOutputValidator` connect `RemediationOutputValidator` to `2. Skenario Uji per Modul`, `1. Konvensi`, `api.php`, `ProjectReportSelector.php`?**
  _High betweenness centrality (0.129) - this node is a cross-community bridge._
- **Should `AuditScan` be split into smaller, more focused modules?**
  _Cohesion score 0.07164404223227752 - nodes in this community are weakly interconnected._