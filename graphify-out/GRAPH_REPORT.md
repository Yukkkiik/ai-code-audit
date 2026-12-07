# Graph Report - ai-code-security-audit-platform  (2026-12-07)

## Corpus Check
- 442 files · ~156,722 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 7, .css 2, .xml 1)

## Summary
- 827 nodes · 1567 edges · 145 communities (24 shown, 121 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 68 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `213bd72d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- types.ts
- RemediationOutputValidator
- A. Sudah Disetujui (dari master prompt)
- audit.ts
- AuditScan
- 3. Alternative Flow & Edge Case
- ProjectReportInput
- ARCHITECTURE — AI Code Security Audit Platform
- 1. Konvensi
- ProjectReportSelector.php
- AI Code Security Audit Platform
- AuditJsonReport.php
- Session.tsx
- ProjectReportService.php
- results.test.ts
- AuditAiReportTest
- Illuminate\Http\Request
- AuditVulnerabilityController.php
- AuditFindingController.php
- ScaView.tsx
- AiReportLive.tsx
- AuditJsonReport
- 2. Skenario Uji per Modul
- 3. Detail Tabel
- AuditJsonReportTest
- IMPLEMENTATION ROADMAP
- AuditAiReportTest.php
- ProjectOutputValidatorTest.php

## God Nodes (most connected - your core abstractions)
1. `AuditScan` - 37 edges
2. `AuditAiReportTest` - 34 edges
3. `AuditJsonReportTest` - 26 edges
4. `ProjectReportInput` - 25 edges
5. `RemediationOutputValidator` - 18 edges
6. `ProjectOutputValidatorTest` - 17 edges
7. `ApiError` - 16 edges
8. `useLoad()` - 16 edges
9. `ProjectOutputValidator` - 14 edges
10. `ProjectReportSelectorTest` - 14 edges

## Surprising Connections (you probably didn't know these)
- `2.4.1 Data acuan versi perbaikan (internal, tidak dikirim di API)` --references--> `RemediationOutputValidator`  [INFERRED]
  API_CONTRACT.md → backend/app/Services/Ai/RemediationOutputValidator.php
- `A. Sudah Disetujui (dari master prompt)` --references--> `down()`  [INFERRED]
  DECISIONS.md → backend/database/migrations/2026_12_07_120000_create_audit_ai_reports_table.php
- `A. Sudah Disetujui (dari master prompt)` --references--> `AuditFindingController`  [INFERRED]
  DECISIONS.md → backend/app/Http/Controllers/Api/V1/AuditFindingController.php
- `4. Pembagian Modul` --references--> `AuditReportController`  [INFERRED]
  ARCHITECTURE.md → backend/app/Http/Controllers/Api/V1/AuditReportController.php
- `4. Pembagian Modul` --references--> `AuditVulnerabilityController`  [INFERRED]
  ARCHITECTURE.md → backend/app/Http/Controllers/Api/V1/AuditVulnerabilityController.php

## Import Cycles
- None detected.

## Communities (145 total, 121 thin omitted)

### Community 0 - "types.ts"
Cohesion: 0.15
Nodes (17): 4. Pembagian Modul, DependencyQuery, FindingQuery, VULN_SEVERITIES, AiReportCoverage, AuditCreated, Dependency, FindingSeverity (+9 more)

### Community 1 - "RemediationOutputValidator"
Cohesion: 0.08
Nodes (13): {closure#2}(), PromptText, RemediationOutputValidator, AI Remediation Guardrail, Aturan versi perbaikan (A-37j, A-43d, A-46d), Input yang diperlukan, Kapan digunakan, Langkah kerja (+5 more)

### Community 10 - "A. Sudah Disetujui (dari master prompt)"
Cohesion: 0.16
Nodes (6): ApiExceptionRenderer, A. Sudah Disetujui (dari master prompt), B. Usulan (menunggu persetujuan), C. Terbuka (perlu keputusan tim — tidak dikarang), D. Catatan, DECISIONS — Keputusan Teknis

### Community 16 - "audit.ts"
Cohesion: 0.18
Nodes (12): AuditInput, createAudit(), FINAL, getAudit(), getAuditHistory(), guestHeaders(), HISTORY_PER_PAGE, isAuditId() (+4 more)

### Community 17 - "AuditScan"
Cohesion: 0.10
Nodes (5): AuditAiReport, AuditScan, {closure#1}(), {closure#2}(), AuditAiReportFactory

### Community 20 - "3. Alternative Flow & Edge Case"
Cohesion: 0.17
Nodes (11): 1. State Machine Audit, 2. Alur Utama (Happy Path), 3. Alternative Flow & Edge Case, 4. Retry, Timeout, Failed Jobs, 5. Penanganan Error (prinsip), AI, Auth, FLOWS — Alur End-to-End & Penanganan Error (+3 more)

### Community 24 - "ProjectReportInput"
Cohesion: 0.09
Nodes (4): ProjectOutputValidator, ProjectReportInput, ProjectValidation, ProjectOutputValidatorTest

### Community 25 - "ARCHITECTURE — AI Code Security Audit Platform"
Cohesion: 0.25
Nodes (7): 1. Tech Stack, 2. Gambaran Arsitektur, 3. Struktur Folder, 5. Komunikasi Antarkomponen, 6. Alur Sistem Utama (ringkas), 7. Prinsip Keamanan Arsitektur, ARCHITECTURE — AI Code Security Audit Platform

### Community 26 - "1. Konvensi"
Cohesion: 0.10
Nodes (20): 1. Konvensi, 2.1 System, 2.2 Auth (FR-02, FR-03), 2.3.1 Hasil SCA: `dependencies` dan `vulnerabilities` (item 7.7), 2.3.2 Hasil SAST: `findings` dan `metrics` (item 6.7), 2.3 Audit (FR-05, FR-09), 2.4.0 Rekomendasi AI per audit (A-51, item 10.12), 2.4.1 Data acuan versi perbaikan (internal, tidak dikirim di API) (+12 more)

### Community 32 - "ProjectReportSelector.php"
Cohesion: 0.15
Nodes (5): {closure#1}(), {closure#2}(), {closure#3}(), {closure#5}(), ProjectReportSelector

### Community 33 - "AI Code Security Audit Platform"
Cohesion: 0.13
Nodes (14): AI Code Security Audit Platform, Backend (setelah clone repository), Batasan yang Perlu Diketahui, Database MySQL (sekali per mesin), Dokumentasi, Fitur yang Sudah Berjalan (backend), Instalasi & Menjalankan, Konfigurasi Environment (+6 more)

### Community 34 - "AuditJsonReport.php"
Cohesion: 0.11
Nodes (4): {closure#1}(), {closure#3}(), {closure#5}(), {closure#7}()

### Community 36 - "Session.tsx"
Cohesion: 0.12
Nodes (19): Context, GOOGLE_LOGIN_URL, noQuota, Session, SessionProvider(), ApiError, apiFetch(), ApiResult (+11 more)

### Community 37 - "ProjectReportService.php"
Cohesion: 0.18
Nodes (3): AiReportInProgressException, {closure#3}(), ProjectReportService

### Community 38 - "results.test.ts"
Cohesion: 0.13
Nodes (9): Dependencies(), describeDependencyCheck(), describeTool(), getDependencies(), getVulnerabilities(), httpUrls(), path(), g (+1 more)

### Community 58 - "Illuminate\Http\Request"
Cohesion: 0.23
Nodes (3): AuditAiReportController, AuditReportController, AuditAiReportResource

### Community 66 - "ScaView.tsx"
Cohesion: 0.05
Nodes (54): config, HistoryPage(), AiReport(), Boundary(), GuestCta(), AuditRow(), HistoryView(), filterLabel (+46 more)

### Community 67 - "AiReportLive.tsx"
Cohesion: 0.18
Nodes (17): Spesifikasi UI — AuditKode, AiReportLive(), hasResults(), AiReportView(), Section(), AI_REPORT_TIMEOUT_MS, aiReportError(), AiReportErrorKind (+9 more)

### Community 91 - "2. Skenario Uji per Modul"
Cohesion: 0.14
Nodes (13): ProjectReportSelectorTest, 2. Skenario Uji per Modul, 3. Perintah Pengujian (diisi saat setiap tahap selesai), 4. Definition of Done (per fitur), AI Remediation, Audit Management, Auth & Access Control, Background Processing (+5 more)

### Community 96 - "3. Detail Tabel"
Cohesion: 0.10
Nodes (21): 1. Prinsip Desain, 2. Ringkasan Tabel, 3.10 `failed_jobs` (bawaan Laravel), 3.1 `users`, 3.2 `audit_scans`, 3.3 `scan_tool_runs`, 3.4 `scan_findings`, 3.5 `code_metrics` (+13 more)

### Community 97 - "AuditJsonReportTest"
Cohesion: 0.22
Nodes (3): AuditJsonReportTest, {closure#1}(), Reporting

### Community 98 - "IMPLEMENTATION ROADMAP"
Cohesion: 0.14
Nodes (13): IMPLEMENTATION ROADMAP, TAHAP 0 — Project Preparation, TAHAP 10 — Frontend, Dashboard & Reporting, TAHAP 11 — End-to-End Integration, TAHAP 1 — Backend Foundation, TAHAP 2 — Database Foundation, TAHAP 3 — Audit Management, TAHAP 4 — Repository Ingestion (Yuki) (+5 more)

### Community 126 - "AuditAiReportTest.php"
Cohesion: 0.13
Nodes (6): {closure#1}(), {closure#5}(), {closure#6}(), complete(), __construct(), complete()

### Community 135 - "ProjectOutputValidatorTest.php"
Cohesion: 0.05
Nodes (6): ProjectPromptBuilder, {closure#1}(), down(), DatabaseSchemaTest, ProjectPromptBuilderTest, Database Foundation

## Knowledge Gaps
- **121 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `A. Sudah Disetujui (dari master prompt)` connect `A. Sudah Disetujui (dari master prompt)` to `RemediationOutputValidator`, `1. Konvensi`, `Session.tsx`, `ProjectReportService.php`, `ProjectOutputValidatorTest.php`, `Illuminate\Http\Request`, `AuditVulnerabilityController.php`, `AuditFindingController.php`?**
  _High betweenness centrality (0.282) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `RemediationOutputValidator` (e.g. with `2.4.1 Data acuan versi perbaikan (internal, tidak dikirim di API)` and `Langkah kerja`) actually correct?**
  _`RemediationOutputValidator` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `RemediationOutputValidator` be split into smaller, more focused modules?**
  _Cohesion score 0.07560975609756097 - nodes in this community are weakly interconnected._
- **Why does `RemediationOutputValidator` connect `RemediationOutputValidator` to `2. Skenario Uji per Modul`, `1. Konvensi`, `A. Sudah Disetujui (dari master prompt)`?**
  _High betweenness centrality (0.113) - this node is a cross-community bridge._
- **Should `AuditScan` be split into smaller, more focused modules?**
  _Cohesion score 0.09848484848484848 - nodes in this community are weakly interconnected._
- **Why does `AiQuota` connect `1. Konvensi` to `types.ts`, `A. Sudah Disetujui (dari master prompt)`, `Session.tsx`, `ScaView.tsx`?**
  _High betweenness centrality (0.109) - this node is a cross-community bridge._
- **Should `ProjectReportInput` be split into smaller, more focused modules?**
  _Cohesion score 0.08653061224489796 - nodes in this community are weakly interconnected._