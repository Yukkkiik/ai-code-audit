# Graph Report - ai-code-security-audit-platform  (2026-12-08)

## Corpus Check
- 448 files · ~161,636 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 7, .css 2, .xml 1)

## Summary
- 944 nodes · 1872 edges · 152 communities (30 shown, 122 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 80 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2c42b4fb`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- types.ts
- RemediationOutputValidator
- A. Sudah Disetujui (dari master prompt)
- SastView.tsx
- AuditScan
- 3. Alternative Flow & Edge Case
- ProjectReportInput
- ARCHITECTURE — AI Code Security Audit Platform
- 1. Konvensi
- App\Models\AuditScan
- AI Code Security Audit Platform
- AuditJsonReportTest
- audit.ts
- Summary.tsx
- ScaView.tsx
- composer.json
- AuditJsonReport.php
- scripts
- require-dev
- config
- HistoryView.tsx
- AiReportLive.tsx
- require
- 2026_12_07_120000_create_audit_ai_reports_table.php
- AuditVulnerabilityController.php
- psr-4
- autoload-dev
- extra
- 3. Detail Tabel
- 2. Skenario Uji per Modul
- IMPLEMENTATION ROADMAP
- ProjectReportService
- AuditReportSummary
- mock.ts
- AuditFindingController.php
- AuditAiReportTest
- ProjectOutputValidatorTest.php

## God Nodes (most connected - your core abstractions)
1. `AuditScan` - 37 edges
2. `AuditAiReportTest` - 34 edges
3. `AuditPdfReportTest` - 26 edges
4. `AuditJsonReportTest` - 26 edges
5. `ProjectReportInput` - 25 edges
6. `ApiError` - 20 edges
7. `RemediationOutputValidator` - 18 edges
8. `ProjectOutputValidatorTest` - 17 edges
9. `useLoad()` - 16 edges
10. `ProjectReportSelectorTest` - 14 edges

## Surprising Connections (you probably didn't know these)
- `Representasi `Audit`` --references--> `Audit`  [INFERRED]
  API_CONTRACT.md → frontend/src/lib/types.ts
- `2.4.1 Data acuan versi perbaikan (internal, tidak dikirim di API)` --references--> `RemediationOutputValidator`  [INFERRED]
  API_CONTRACT.md → backend/app/Services/Ai/RemediationOutputValidator.php
- `A. Sudah Disetujui (dari master prompt)` --references--> `down()`  [INFERRED]
  DECISIONS.md → backend/database/migrations/2026_12_07_120000_create_audit_ai_reports_table.php
- `A. Sudah Disetujui (dari master prompt)` --references--> `logout()`  [INFERRED]
  DECISIONS.md → frontend/src/lib/api.ts
- `3. Rate Limit` --references--> `AiQuota`  [INFERRED]
  API_CONTRACT.md → frontend/src/lib/types.ts

## Import Cycles
- None detected.

## Communities (152 total, 122 thin omitted)

### Community 0 - "types.ts"
Cohesion: 0.12
Nodes (27): getAuditHistory(), guestHeaders(), DependencyQuery, describeTool(), FindingQuery, getDependencies(), getMetrics(), getVulnerabilities() (+19 more)

### Community 1 - "RemediationOutputValidator"
Cohesion: 0.08
Nodes (13): {closure#2}(), PromptText, RemediationOutputValidator, AI Remediation Guardrail, Aturan versi perbaikan (A-37j, A-43d, A-46d), Input yang diperlukan, Kapan digunakan, Langkah kerja (+5 more)

### Community 10 - "A. Sudah Disetujui (dari master prompt)"
Cohesion: 0.17
Nodes (6): ApiExceptionRenderer, A. Sudah Disetujui (dari master prompt), B. Usulan (menunggu persetujuan), C. Terbuka (perlu keputusan tim — tidak dikarang), D. Catatan, DECISIONS — Keputusan Teknis

### Community 16 - "SastView.tsx"
Cohesion: 0.19
Nodes (15): Boundary(), filterLabel, filters, Findings(), Loaded, MetricsTable(), Query, SastView() (+7 more)

### Community 17 - "AuditScan"
Cohesion: 0.06
Nodes (11): AuditAiReport, AuditScan, {closure#1}(), {closure#2}(), ProjectReportSelector, {closure#1}(), {closure#3}(), {closure#5}() (+3 more)

### Community 20 - "3. Alternative Flow & Edge Case"
Cohesion: 0.17
Nodes (11): 1. State Machine Audit, 2. Alur Utama (Happy Path), 3. Alternative Flow & Edge Case, 4. Retry, Timeout, Failed Jobs, 5. Penanganan Error (prinsip), AI, Auth, FLOWS — Alur End-to-End & Penanganan Error (+3 more)

### Community 25 - "ARCHITECTURE — AI Code Security Audit Platform"
Cohesion: 0.25
Nodes (7): 1. Tech Stack, 2. Gambaran Arsitektur, 3. Struktur Folder, 5. Komunikasi Antarkomponen, 6. Alur Sistem Utama (ringkas), 7. Prinsip Keamanan Arsitektur, ARCHITECTURE — AI Code Security Audit Platform

### Community 26 - "1. Konvensi"
Cohesion: 0.10
Nodes (19): 1. Konvensi, 2.1 System, 2.2 Auth (FR-02, FR-03), 2.3.1 Hasil SCA: `dependencies` dan `vulnerabilities` (item 7.7), 2.3.2 Hasil SAST: `findings` dan `metrics` (item 6.7), 2.3 Audit (FR-05, FR-09), 2.4.0 Rekomendasi AI per audit (A-51, item 10.12), 2.4.1 Data acuan versi perbaikan (internal, tidak dikirim di API) (+11 more)

### Community 33 - "AI Code Security Audit Platform"
Cohesion: 0.13
Nodes (14): AI Code Security Audit Platform, Backend (setelah clone repository), Batasan yang Perlu Diketahui, Database MySQL (sekali per mesin), Dokumentasi, Fitur yang Sudah Berjalan (backend), Instalasi & Menjalankan, Konfigurasi Environment (+6 more)

### Community 34 - "AuditJsonReportTest"
Cohesion: 0.11
Nodes (5): AuditJsonReportTest, {closure#1}(), AuditPdfReportTest, {closure#1}(), Reporting

### Community 36 - "audit.ts"
Cohesion: 0.06
Nodes (43): ExportButton(), formats, save(), Context, GOOGLE_LOGIN_URL, noQuota, Session, SessionProvider() (+35 more)

### Community 37 - "Summary.tsx"
Cohesion: 0.27
Nodes (10): ScaSummary(), SeverityGrid(), stageIcon, stageLabel, statusLabel, Summary(), findings, vulnerabilities (+2 more)

### Community 38 - "ScaView.tsx"
Cohesion: 0.15
Nodes (9): GuestCta(), Dependencies(), depFilters, DepQuery, Loaded, sampleEmptyScan, sampleScan, ScaView() (+1 more)

### Community 48 - "composer.json"
Cohesion: 0.22
Nodes (8): description, keywords, license, minimum-stability, name, prefer-stable, $schema, type

### Community 60 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, dev, post-autoload-dump, post-create-project-cmd, post-root-package-install, post-update-cmd, pre-package-uninstall, setup (+1 more)

### Community 62 - "require-dev"
Cohesion: 0.25
Nodes (8): require-dev, fakerphp/faker, laravel/pail, laravel/pao, laravel/pint, mockery/mockery, nunomaduro/collision, phpunit/phpunit

### Community 63 - "config"
Cohesion: 0.29
Nodes (7): pestphp/pest-plugin, php-http/discovery, config, allow-plugins, optimize-autoloader, preferred-install, sort-packages

### Community 66 - "HistoryView.tsx"
Cohesion: 0.13
Nodes (7): config, HistoryPage(), AuditHeader(), AuditRow(), HistoryView(), StatusBadge(), Audit

### Community 67 - "AiReportLive.tsx"
Cohesion: 0.13
Nodes (22): Spesifikasi UI — AuditKode, AiReport(), AiReportLive(), hasResults(), AiReportView(), Section(), QuotaModal(), useSession() (+14 more)

### Community 74 - "require"
Cohesion: 0.29
Nodes (7): require, barryvdh/laravel-dompdf, laravel/framework, laravel/sanctum, laravel/socialite, laravel/tinker, php

### Community 85 - "AuditVulnerabilityController.php"
Cohesion: 0.19
Nodes (3): 4. Pembagian Modul, AuditAiReportController, AuditVulnerabilityController

### Community 91 - "psr-4"
Cohesion: 0.40
Nodes (5): autoload, psr-4, App\\, Database\\Factories\\, Database\\Seeders\\

### Community 92 - "autoload-dev"
Cohesion: 0.67
Nodes (3): autoload-dev, psr-4, Tests\\

### Community 93 - "extra"
Cohesion: 0.67
Nodes (3): extra, laravel, dont-discover

### Community 96 - "3. Detail Tabel"
Cohesion: 0.09
Nodes (22): 1. Prinsip Desain, 2. Ringkasan Tabel, 3.10 `failed_jobs` (bawaan Laravel), 3.1 `users`, 3.2 `audit_scans`, 3.3 `scan_tool_runs`, 3.4 `scan_findings`, 3.5 `code_metrics` (+14 more)

### Community 97 - "2. Skenario Uji per Modul"
Cohesion: 0.12
Nodes (14): ProjectPromptBuilder, ProjectPromptBuilderTest, 2. Skenario Uji per Modul, 3. Perintah Pengujian (diisi saat setiap tahap selesai), 4. Definition of Done (per fitur), AI Remediation, Audit Management, Auth & Access Control (+6 more)

### Community 98 - "IMPLEMENTATION ROADMAP"
Cohesion: 0.14
Nodes (13): IMPLEMENTATION ROADMAP, TAHAP 0 — Project Preparation, TAHAP 10 — Frontend, Dashboard & Reporting, TAHAP 11 — End-to-End Integration, TAHAP 1 — Backend Foundation, TAHAP 2 — Database Foundation, TAHAP 3 — Audit Management, TAHAP 4 — Repository Ingestion (Yuki) (+5 more)

### Community 102 - "ProjectReportService"
Cohesion: 0.18
Nodes (4): AiReportInProgressException, AuditAiReportResource, {closure#3}(), ProjectReportService

### Community 114 - "mock.ts"
Cohesion: 0.17
Nodes (9): aiQuota, audits, base, DEMO_ID, dependencies, metrics, mockAiReport, sastScan (+1 more)

### Community 126 - "AuditAiReportTest"
Cohesion: 0.06
Nodes (15): {closure#1}(), {closure#2}(), {closure#3}(), {closure#5}(), AuditAiReportTest, {closure#1}(), {closure#3}(), {closure#5}() (+7 more)

## Knowledge Gaps
- **122 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `A. Sudah Disetujui (dari master prompt)` connect `A. Sudah Disetujui (dari master prompt)` to `RemediationOutputValidator`, `audit.ts`, `ProjectReportService`, `AuditReportSummary`, `2026_12_07_120000_create_audit_ai_reports_table.php`, `AuditFindingController.php`, `AuditVulnerabilityController.php`, `1. Konvensi`?**
  _High betweenness centrality (0.220) - this node is a cross-community bridge._
- **Should `types.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11693548387096774 - nodes in this community are weakly interconnected._
- **Why does `RemediationOutputValidator` connect `RemediationOutputValidator` to `2. Skenario Uji per Modul`, `1. Konvensi`, `A. Sudah Disetujui (dari master prompt)`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **Should `RemediationOutputValidator` be split into smaller, more focused modules?**
  _Cohesion score 0.07560975609756097 - nodes in this community are weakly interconnected._
- **Why does `AiQuota` connect `1. Konvensi` to `types.ts`, `A. Sudah Disetujui (dari master prompt)`, `audit.ts`, `mock.ts`?**
  _High betweenness centrality (0.083) - this node is a cross-community bridge._
- **Should `AuditScan` be split into smaller, more focused modules?**
  _Cohesion score 0.059562841530054644 - nodes in this community are weakly interconnected._
- **Should `1. Konvensi` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._