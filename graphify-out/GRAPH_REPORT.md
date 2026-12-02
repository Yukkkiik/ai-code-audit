# Graph Report - ai-code-security-audit-platform  (2026-12-02)

## Corpus Check
- 352 files · ~126,931 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .xml 1, .ico 1)

## Summary
- 626 nodes · 887 edges · 167 communities (14 shown, 153 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 47 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `9129e57c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- AuditRemediationsTest.php
- ChatCompletionsLlmClientTest
- 1. Konvensi
- RemediationOutputValidatorTest
- 2. Skenario Uji per Modul
- AppServiceProvider.php
- 3. Alternative Flow & Edge Case
- 3. Detail Tabel
- A. Sudah Disetujui (dari master prompt)
- PRD — AI Code Security Audit Platform
- StaticRemediationTemplatesTest
- AI Remediation Guardrail
- AuditRemediationsTest
- RemediationService
- AI Code Security Audit Platform
- RemediationOutputValidator
- HttpLlmClient
- ARCHITECTURE — AI Code Security Audit Platform

## God Nodes (most connected - your core abstractions)
1. `AuditRemediationsTest` - 40 edges
2. `RemediationOutputValidatorTest` - 31 edges
3. `ChatCompletionsLlmClientTest` - 25 edges
4. `RemediationOutputValidator` - 21 edges
5. `StaticRemediationTemplatesTest` - 21 edges
6. `RemediationService` - 18 edges
7. `A. Sudah Disetujui (dari master prompt)` - 17 edges
8. `IMPLEMENTATION ROADMAP` - 13 edges
9. `HttpLlmClient` - 13 edges
10. `StaticRemediationTemplates` - 12 edges

## Surprising Connections (you probably didn't know these)
- `4. Pembagian Modul` --references--> `AuditAccessGuard`  [INFERRED]
  ARCHITECTURE.md → backend/app/Services/Audit/AuditAccessGuard.php
- `Langkah kerja` --references--> `RemediationOutputValidator`  [INFERRED]
  .claude/skills/ai-remediation-guardrail/SKILL.md → backend/app/Services/Ai/RemediationOutputValidator.php
- `Langkah kerja` --references--> `StaticRemediationTemplates`  [INFERRED]
  .claude/skills/ai-remediation-guardrail/SKILL.md → backend/app/Services/Ai/StaticRemediationTemplates.php
- `A. Sudah Disetujui (dari master prompt)` --references--> `ChatCompletionsLlmClient`  [INFERRED]
  DECISIONS.md → backend/app/Services/Ai/ChatCompletionsLlmClient.php
- `A. Sudah Disetujui (dari master prompt)` --references--> `HttpLlmClient`  [INFERRED]
  DECISIONS.md → backend/app/Services/Ai/HttpLlmClient.php

## Import Cycles
- None detected.

## Communities (167 total, 153 thin omitted)

### Community 0 - "AuditRemediationsTest.php"
Cohesion: 0.11
Nodes (6): {closure#1}(), {closure#2}(), {closure#5}(), {closure#8}(), complete(), __construct()

### Community 2 - "ChatCompletionsLlmClientTest"
Cohesion: 0.10
Nodes (5): ChatCompletionsLlmClientTest, {closure#1}(), {closure#2}(), {closure#3}(), {closure#5}()

### Community 3 - "1. Konvensi"
Cohesion: 0.12
Nodes (16): 1. Konvensi, 2.1 System, 2.2 Auth (FR-02, FR-03), 2.3.1 Hasil SCA: `dependencies` dan `vulnerabilities` (item 7.7), 2.3.2 Hasil SAST: `findings` dan `metrics` (item 6.7), 2.3 Audit (FR-05, FR-09), 2.4 AI Remediation (FR-08, FR-04), 2.5 Reporting (FR-10) (+8 more)

### Community 5 - "2. Skenario Uji per Modul"
Cohesion: 0.12
Nodes (15): 1. Tingkatan Pengujian, 2. Skenario Uji per Modul, 3. Perintah Pengujian (diisi saat setiap tahap selesai), 4. Definition of Done (per fitur), AI Remediation, Audit Management, Auth & Access Control, Background Processing (+7 more)

### Community 7 - "AppServiceProvider.php"
Cohesion: 0.04
Nodes (14): AppServiceProvider, IMPLEMENTATION ROADMAP, TAHAP 0 — Project Preparation, TAHAP 10 — Frontend, Dashboard & Reporting, TAHAP 11 — End-to-End Integration, TAHAP 1 — Backend Foundation, TAHAP 2 — Database Foundation, TAHAP 3 — Audit Management (+6 more)

### Community 8 - "3. Alternative Flow & Edge Case"
Cohesion: 0.17
Nodes (11): 1. State Machine Audit, 2. Alur Utama (Happy Path), 3. Alternative Flow & Edge Case, 4. Retry, Timeout, Failed Jobs, 5. Penanganan Error (prinsip), AI, Auth, FLOWS — Alur End-to-End & Penanganan Error (+3 more)

### Community 11 - "3. Detail Tabel"
Cohesion: 0.11
Nodes (18): 1. Prinsip Desain, 2. Ringkasan Tabel, 3.10 `failed_jobs` (bawaan Laravel), 3.1 `users`, 3.2 `audit_scans`, 3.3 `scan_tool_runs`, 3.4 `scan_findings`, 3.5 `code_metrics` (+10 more)

### Community 13 - "A. Sudah Disetujui (dari master prompt)"
Cohesion: 0.07
Nodes (14): AiUpstreamException, ApiExceptionRenderer, AuditRemediationController, ListRemediationsRequest, RemediationCollection, RemediationResource, {closure#7}(), AuditAccessGuard (+6 more)

### Community 19 - "PRD — AI Code Security Audit Platform"
Cohesion: 0.17
Nodes (11): 1. Ringkasan Produk, 2. Target Pengguna, 3. Kebutuhan Fungsional, 4. Kebutuhan Nonfungsional, 5. Ruang Lingkup, 6. Batasan, 7. Prioritas Implementasi, 8. Kriteria Keberhasilan Produk (+3 more)

### Community 21 - "StaticRemediationTemplatesTest"
Cohesion: 0.14
Nodes (3): RemediationOutput, StaticRemediationTemplates, StaticRemediationTemplatesTest

### Community 22 - "AI Remediation Guardrail"
Cohesion: 0.20
Nodes (9): AI Remediation Guardrail, Aturan versi perbaikan (A-37j, A-43d, A-46d), Input yang diperlukan, Kapan digunakan, Larangan, Output yang diharapkan, Prinsip: deteksi terpisah dari rekomendasi (A-47), Tujuan (+1 more)

### Community 58 - "AI Code Security Audit Platform"
Cohesion: 0.12
Nodes (18): AI Code Security Audit Platform, Backend (setelah clone repository), Batasan yang Perlu Diketahui, Database MySQL (sekali per mesin), Project README, Dokumentasi, Environment configuration, Fitur yang Sudah Berjalan (backend) (+10 more)

### Community 194 - "HttpLlmClient"
Cohesion: 0.13
Nodes (3): {closure#5}(), ChatCompletionsLlmClient, HttpLlmClient

### Community 196 - "ARCHITECTURE — AI Code Security Audit Platform"
Cohesion: 0.22
Nodes (8): 1. Tech Stack, 2. Gambaran Arsitektur, 3. Struktur Folder, 4. Pembagian Modul, 5. Komunikasi Antarkomponen, 6. Alur Sistem Utama (ringkas), 7. Prinsip Keamanan Arsitektur, ARCHITECTURE — AI Code Security Audit Platform

## Knowledge Gaps
- **3 isolated node(s):** `Environment configuration`, `Security limitations (not full sandbox)`, `Team responsibilities`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 357 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **153 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `A. Sudah Disetujui (dari master prompt)` connect `A. Sudah Disetujui (dari master prompt)` to `HttpLlmClient`, `RemediationOutputValidatorTest`, `AuditRemediationsTest`, `RemediationOutputValidator`, `StaticRemediationTemplatesTest`, `RemediationService`?**
  _High betweenness centrality (0.091) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `AuditRemediationsTest` (e.g. with `A. Sudah Disetujui (dari master prompt)` and `AI Remediation`) actually correct?**
  _`AuditRemediationsTest` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Environment configuration`, `Security limitations (not full sandbox)`, `Team responsibilities` to the rest of the system?**
  _3 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AuditRemediationsTest.php` be split into smaller, more focused modules?**
  _Cohesion score 0.11231884057971014 - nodes in this community are weakly interconnected._
- **Why does `AuditRemediationsTest` connect `AuditRemediationsTest` to `AuditRemediationsTest.php`, `RemediationOutputValidatorTest`, `2. Skenario Uji per Modul`, `A. Sudah Disetujui (dari master prompt)`, `RemediationService`?**
  _High betweenness centrality (0.069) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `RemediationOutputValidator` (e.g. with `.assertPassesValidator()` and `Langkah kerja`) actually correct?**
  _`RemediationOutputValidator` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `ChatCompletionsLlmClientTest` be split into smaller, more focused modules?**
  _Cohesion score 0.09856035437430787 - nodes in this community are weakly interconnected._