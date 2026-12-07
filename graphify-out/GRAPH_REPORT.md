# Graph Report - ai-code-security-audit-platform  (2026-12-07)

## Corpus Check
- 446 files · ~159,941 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 7, .css 2, .xml 1)

## Summary
- 925 nodes · 1795 edges · 148 communities (30 shown, 118 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 79 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `8938799d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- types.ts
- RemediationOutputValidator
- DECISIONS — Keputusan Teknis
- audit.ts
- AuditScan
- 3. Alternative Flow & Edge Case
- ProjectReportInput
- ARCHITECTURE — AI Code Security Audit Platform
- 1. Konvensi
- ProjectReportSelector.php
- AI Code Security Audit Platform
- AuditPdfReportTest
- Session.tsx
- Summary.tsx
- ScaView.tsx
- composer.json
- App\Models\AuditScan
- scripts
- require-dev
- config
- SastView.tsx
- AiReportLive.tsx
- require
- 2026_12_07_120000_create_audit_ai_reports_table.php
- 1. Konvensi
- psr-4
- autoload-dev
- extra
- 3. Detail Tabel
- AuditJsonReportTest
- IMPLEMENTATION ROADMAP
- AuditAiReportTest
- ProjectOutputValidatorTest.php

## God Nodes (most connected - your core abstractions)
1. `AuditScan` - 37 edges
2. `AuditAiReportTest` - 34 edges
3. `AuditPdfReportTest` - 26 edges
4. `AuditJsonReportTest` - 26 edges
5. `ProjectReportInput` - 25 edges
6. `RemediationOutputValidator` - 18 edges
7. `ProjectOutputValidatorTest` - 17 edges
8. `ApiError` - 16 edges
9. `useLoad()` - 16 edges
10. `AuditPdfReport` - 14 edges

## Surprising Connections (you probably didn't know these)
- `Representasi `Audit`` --references--> `Audit`  [INFERRED]
  API_CONTRACT.md → frontend/src/lib/types.ts
- `2.4.1 Data acuan versi perbaikan (internal, tidak dikirim di API)` --references--> `RemediationOutputValidator`  [INFERRED]
  API_CONTRACT.md → backend/app/Services/Ai/RemediationOutputValidator.php
- `A. Sudah Disetujui (dari master prompt)` --references--> `down()`  [INFERRED]
  DECISIONS.md → backend/database/migrations/2026_12_07_120000_create_audit_ai_reports_table.php
- `Reporting` --references--> `AuditPdfReportTest`  [INFERRED]
  TESTING.md → backend/tests/Feature/Api/V1/AuditPdfReportTest.php
- `3. Rate Limit` --references--> `AiQuota`  [INFERRED]
  API_CONTRACT.md → frontend/src/lib/types.ts

## Import Cycles
- None detected.

## Communities (148 total, 118 thin omitted)

### Community 0 - "types.ts"
Cohesion: 0.10
Nodes (24): aiQuota, audits, base, DEMO_ID, dependencies, metrics, scaScan, DependencyQuery (+16 more)

### Community 1 - "RemediationOutputValidator"
Cohesion: 0.10
Nodes (11): RemediationOutputValidator, AI Remediation Guardrail, Aturan versi perbaikan (A-37j, A-43d, A-46d), Input yang diperlukan, Kapan digunakan, Langkah kerja, Larangan, Output yang diharapkan (+3 more)

### Community 10 - "DECISIONS — Keputusan Teknis"
Cohesion: 0.40
Nodes (4): B. Usulan (menunggu persetujuan), C. Terbuka (perlu keputusan tim — tidak dikarang), D. Catatan, DECISIONS — Keputusan Teknis

### Community 16 - "audit.ts"
Cohesion: 0.13
Nodes (10): AuditInput, createAudit(), FINAL, getAudit(), getAuditHistory(), HISTORY_PER_PAGE, isAuditId(), isFinal() (+2 more)

### Community 17 - "AuditScan"
Cohesion: 0.07
Nodes (10): AuditAiReport, AuditScan, {closure#1}(), {closure#2}(), {closure#1}(), {closure#3}(), {closure#5}(), {closure#7}() (+2 more)

### Community 20 - "3. Alternative Flow & Edge Case"
Cohesion: 0.17
Nodes (11): 1. State Machine Audit, 2. Alur Utama (Happy Path), 3. Alternative Flow & Edge Case, 4. Retry, Timeout, Failed Jobs, 5. Penanganan Error (prinsip), AI, Auth, FLOWS — Alur End-to-End & Penanganan Error (+3 more)

### Community 24 - "ProjectReportInput"
Cohesion: 0.08
Nodes (7): AiReportInProgressException, ProjectOutputValidator, ProjectPromptBuilder, ProjectReportInput, {closure#3}(), ProjectReportService, ProjectPromptBuilderTest

### Community 25 - "ARCHITECTURE — AI Code Security Audit Platform"
Cohesion: 0.25
Nodes (7): 1. Tech Stack, 2. Gambaran Arsitektur, 3. Struktur Folder, 5. Komunikasi Antarkomponen, 6. Alur Sistem Utama (ringkas), 7. Prinsip Keamanan Arsitektur, ARCHITECTURE — AI Code Security Audit Platform

### Community 26 - "1. Konvensi"
Cohesion: 0.14
Nodes (13): 2.1 System, 2.2 Auth (FR-02, FR-03), 2.3.1 Hasil SCA: `dependencies` dan `vulnerabilities` (item 7.7), 2.3.2 Hasil SAST: `findings` dan `metrics` (item 6.7), 2.3 Audit (FR-05, FR-09), 2.4.0 Rekomendasi AI per audit (A-51, item 10.12), 2.4.1 Data acuan versi perbaikan (internal, tidak dikirim di API), 2.4 AI Remediation (FR-08, FR-04) (+5 more)

### Community 32 - "ProjectReportSelector.php"
Cohesion: 0.12
Nodes (7): {closure#2}(), {closure#1}(), {closure#2}(), {closure#3}(), {closure#5}(), ProjectReportSelector, PromptText

### Community 33 - "AI Code Security Audit Platform"
Cohesion: 0.13
Nodes (14): AI Code Security Audit Platform, Backend (setelah clone repository), Batasan yang Perlu Diketahui, Database MySQL (sekali per mesin), Dokumentasi, Fitur yang Sudah Berjalan (backend), Instalasi & Menjalankan, Konfigurasi Environment (+6 more)

### Community 36 - "Session.tsx"
Cohesion: 0.12
Nodes (19): Context, GOOGLE_LOGIN_URL, noQuota, Session, SessionProvider(), ApiError, apiFetch(), ApiResult (+11 more)

### Community 37 - "Summary.tsx"
Cohesion: 0.14
Nodes (17): 3.2 `audit_scans`, 4. Enum, AuditRow(), ScaSummary(), SeverityGrid(), stageIcon, stageLabel, StatusBadge() (+9 more)

### Community 38 - "ScaView.tsx"
Cohesion: 0.13
Nodes (29): Boundary(), GuestCta(), Findings(), MetricsTable(), SastView(), Advisories(), AdvisoryModal(), Dependencies() (+21 more)

### Community 48 - "composer.json"
Cohesion: 0.22
Nodes (8): description, keywords, license, minimum-stability, name, prefer-stable, $schema, type

### Community 58 - "App\Models\AuditScan"
Cohesion: 0.05
Nodes (12): 4. Pembagian Modul, ApiExceptionRenderer, AuditAiReportController, AuditFindingController, AuditReportController, AuditVulnerabilityController, AuditAiReportResource, AuditJsonReport (+4 more)

### Community 60 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, dev, post-autoload-dump, post-create-project-cmd, post-root-package-install, post-update-cmd, pre-package-uninstall, setup (+1 more)

### Community 62 - "require-dev"
Cohesion: 0.25
Nodes (8): require-dev, fakerphp/faker, laravel/pail, laravel/pao, laravel/pint, mockery/mockery, nunomaduro/collision, phpunit/phpunit

### Community 63 - "config"
Cohesion: 0.29
Nodes (7): pestphp/pest-plugin, php-http/discovery, config, allow-plugins, optimize-autoloader, preferred-install, sort-packages

### Community 66 - "SastView.tsx"
Cohesion: 0.10
Nodes (11): config, HistoryPage(), HistoryView(), filterLabel, filters, Loaded, Query, Load (+3 more)

### Community 67 - "AiReportLive.tsx"
Cohesion: 0.12
Nodes (22): Spesifikasi UI — AuditKode, AiReport(), AiReportLive(), hasResults(), AiReportView(), Section(), QuotaModal(), useSession() (+14 more)

### Community 74 - "require"
Cohesion: 0.29
Nodes (7): require, barryvdh/laravel-dompdf, laravel/framework, laravel/sanctum, laravel/socialite, laravel/tinker, php

### Community 85 - "1. Konvensi"
Cohesion: 0.33
Nodes (6): 1. Konvensi, Autentikasi & akses audit, Kode error umum, Representasi `Audit`, Response error (seragam), Response sukses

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
Cohesion: 0.11
Nodes (17): 1. Prinsip Desain, 2. Ringkasan Tabel, 3.10 `failed_jobs` (bawaan Laravel), 3.1 `users`, 3.3 `scan_tool_runs`, 3.4 `scan_findings`, 3.5 `code_metrics`, 3.6 `dependencies` (+9 more)

### Community 97 - "AuditJsonReportTest"
Cohesion: 0.11
Nodes (15): AuditJsonReportTest, {closure#1}(), 2. Skenario Uji per Modul, 3. Perintah Pengujian (diisi saat setiap tahap selesai), 4. Definition of Done (per fitur), AI Remediation, Audit Management, Auth & Access Control (+7 more)

### Community 98 - "IMPLEMENTATION ROADMAP"
Cohesion: 0.14
Nodes (13): IMPLEMENTATION ROADMAP, TAHAP 0 — Project Preparation, TAHAP 10 — Frontend, Dashboard & Reporting, TAHAP 11 — End-to-End Integration, TAHAP 1 — Backend Foundation, TAHAP 2 — Database Foundation, TAHAP 3 — Audit Management, TAHAP 4 — Repository Ingestion (Yuki) (+5 more)

### Community 126 - "AuditAiReportTest"
Cohesion: 0.06
Nodes (11): AuditAiReportTest, {closure#1}(), {closure#3}(), {closure#5}(), {closure#6}(), complete(), __construct(), complete() (+3 more)

## Knowledge Gaps
- **118 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `A. Sudah Disetujui (dari master prompt)` connect `App\Models\AuditScan` to `RemediationOutputValidator`, `Session.tsx`, `DECISIONS — Keputusan Teknis`, `2026_12_07_120000_create_audit_ai_reports_table.php`, `ProjectReportInput`, `1. Konvensi`?**
  _High betweenness centrality (0.214) - this node is a cross-community bridge._
- **Should `types.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10344827586206896 - nodes in this community are weakly interconnected._
- **Why does `RemediationOutputValidator` connect `RemediationOutputValidator` to `ProjectReportSelector.php`, `AuditJsonReportTest`, `1. Konvensi`, `App\Models\AuditScan`?**
  _High betweenness centrality (0.089) - this node is a cross-community bridge._
- **Should `RemediationOutputValidator` be split into smaller, more focused modules?**
  _Cohesion score 0.10227272727272728 - nodes in this community are weakly interconnected._
- **Why does `AiQuota` connect `1. Konvensi` to `types.ts`, `App\Models\AuditScan`, `Session.tsx`?**
  _High betweenness centrality (0.083) - this node is a cross-community bridge._
- **Should `audit.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.12681159420289856 - nodes in this community are weakly interconnected._
- **Should `AuditScan` be split into smaller, more focused modules?**
  _Cohesion score 0.06821480406386067 - nodes in this community are weakly interconnected._