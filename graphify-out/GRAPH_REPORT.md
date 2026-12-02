# Graph Report - ai-code-security-audit-platform  (2026-12-02)

## Corpus Check
- 350 files · ~125,512 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .xml 1, .ico 1)

## Summary
- 760 nodes · 1261 edges · 152 communities (18 shown, 134 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 64 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6e991864`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- AuditVulnerabilitiesTest
- VulnerabilityStoreTest
- ChatCompletionsLlmClientTest
- 1. Konvensi
- RemediationOutputValidatorTest
- 2. Skenario Uji per Modul
- AppServiceProvider.php
- 3. Alternative Flow & Edge Case
- 3. Detail Tabel
- A. Sudah Disetujui (dari master prompt)
- PRD — AI Code Security Audit Platform
- CombinedFixResolverTest
- rules
- AuditRemediationsTest
- RemediationService
- AI Code Security Audit Platform
- SemgrepRunnerTest.php
- RemediationOutputValidator
- HttpLlmClient
- ARCHITECTURE — AI Code Security Audit Platform

## God Nodes (most connected - your core abstractions)
1. `AuditRemediationsTest` - 40 edges
2. `AuditVulnerabilitiesTest` - 32 edges
3. `RemediationOutputValidatorTest` - 31 edges
4. `VulnerabilityStoreTest` - 25 edges
5. `ChatCompletionsLlmClientTest` - 25 edges
6. `CombinedFixResolverTest` - 24 edges
7. `A. Sudah Disetujui (dari master prompt)` - 22 edges
8. `RemediationOutputValidator` - 22 edges
9. `StaticRemediationTemplatesTest` - 21 edges
10. `RemediationService` - 19 edges

## Surprising Connections (you probably didn't know these)
- `A. Sudah Disetujui (dari master prompt)` --references--> `AuditVulnerabilitiesTest`  [INFERRED]
  DECISIONS.md → backend/tests/Feature/Api/V1/AuditVulnerabilitiesTest.php
- `SCA` --references--> `AuditVulnerabilitiesTest`  [INFERRED]
  TESTING.md → backend/tests/Feature/Api/V1/AuditVulnerabilitiesTest.php
- `SCA` --references--> `CombinedFixResolverTest`  [INFERRED]
  TESTING.md → backend/tests/Feature/Sca/CombinedFixResolverTest.php
- `A. Sudah Disetujui (dari master prompt)` --references--> `VulnerabilityStoreTest`  [INFERRED]
  DECISIONS.md → backend/tests/Feature/Sca/VulnerabilityStoreTest.php
- `2.4.1 Data acuan versi perbaikan (internal, tidak dikirim di API)` --references--> `RemediationOutputValidator`  [INFERRED]
  API_CONTRACT.md → backend/app/Services/Ai/RemediationOutputValidator.php

## Import Cycles
- None detected.

## Communities (152 total, 134 thin omitted)

### Community 0 - "AuditVulnerabilitiesTest"
Cohesion: 0.11
Nodes (4): AuditVulnerabilitiesTest, {closure#1}(), {closure#3}(), {closure#1}()

### Community 1 - "VulnerabilityStoreTest"
Cohesion: 0.16
Nodes (3): {closure#1}(), VulnerabilityStoreTest, SCA

### Community 2 - "ChatCompletionsLlmClientTest"
Cohesion: 0.10
Nodes (5): ChatCompletionsLlmClientTest, {closure#1}(), {closure#2}(), {closure#3}(), {closure#5}()

### Community 3 - "1. Konvensi"
Cohesion: 0.11
Nodes (17): 1. Konvensi, 2.1 System, 2.2 Auth (FR-02, FR-03), 2.3.1 Hasil SCA: `dependencies` dan `vulnerabilities` (item 7.7), 2.3.2 Hasil SAST: `findings` dan `metrics` (item 6.7), 2.3 Audit (FR-05, FR-09), 2.4.1 Data acuan versi perbaikan (internal, tidak dikirim di API), 2.4 AI Remediation (FR-08, FR-04) (+9 more)

### Community 4 - "RemediationOutputValidatorTest"
Cohesion: 0.08
Nodes (3): StaticRemediationTemplates, RemediationOutputValidatorTest, StaticRemediationTemplatesTest

### Community 5 - "2. Skenario Uji per Modul"
Cohesion: 0.12
Nodes (14): 1. Tingkatan Pengujian, 2. Skenario Uji per Modul, 3. Perintah Pengujian (diisi saat setiap tahap selesai), 4. Definition of Done (per fitur), AI Remediation, Audit Management, Auth & Access Control, Background Processing (+6 more)

### Community 7 - "AppServiceProvider.php"
Cohesion: 0.05
Nodes (14): AppServiceProvider, IMPLEMENTATION ROADMAP, TAHAP 0 — Project Preparation, TAHAP 10 — Frontend, Dashboard & Reporting, TAHAP 11 — End-to-End Integration, TAHAP 1 — Backend Foundation, TAHAP 2 — Database Foundation, TAHAP 3 — Audit Management (+6 more)

### Community 8 - "3. Alternative Flow & Edge Case"
Cohesion: 0.17
Nodes (11): 1. State Machine Audit, 2. Alur Utama (Happy Path), 3. Alternative Flow & Edge Case, 4. Retry, Timeout, Failed Jobs, 5. Penanganan Error (prinsip), AI, Auth, FLOWS — Alur End-to-End & Penanganan Error (+3 more)

### Community 11 - "3. Detail Tabel"
Cohesion: 0.11
Nodes (18): 1. Prinsip Desain, 2. Ringkasan Tabel, 3.10 `failed_jobs` (bawaan Laravel), 3.1 `users`, 3.2 `audit_scans`, 3.3 `scan_tool_runs`, 3.4 `scan_findings`, 3.5 `code_metrics` (+10 more)

### Community 13 - "A. Sudah Disetujui (dari master prompt)"
Cohesion: 0.05
Nodes (16): 4. Pembagian Modul, ApiExceptionRenderer, AuditRemediationController, AuditVulnerabilityController, ListRemediationsRequest, RemediationCollection, RemediationResource, VulnerabilityDetailResource (+8 more)

### Community 19 - "PRD — AI Code Security Audit Platform"
Cohesion: 0.17
Nodes (11): 1. Ringkasan Produk, 2. Target Pengguna, 3. Kebutuhan Fungsional, 4. Kebutuhan Nonfungsional, 5. Ruang Lingkup, 6. Batasan, 7. Prioritas Implementasi, 8. Kriteria Keberhasilan Produk (+3 more)

### Community 22 - "rules"
Cohesion: 0.13
Nodes (15): category, cwe, owasp, pattern, pattern, pattern-either, pattern-not, rules (+7 more)

### Community 50 - "AuditRemediationsTest"
Cohesion: 0.10
Nodes (7): AuditRemediationsTest, {closure#1}(), {closure#2}(), {closure#5}(), {closure#8}(), complete(), __construct()

### Community 52 - "RemediationService"
Cohesion: 0.11
Nodes (3): AiUpstreamException, StoreRemediationRequest, RemediationService

### Community 58 - "AI Code Security Audit Platform"
Cohesion: 0.12
Nodes (18): AI Code Security Audit Platform, Backend (setelah clone repository), Batasan yang Perlu Diketahui, Database MySQL (sekali per mesin), Project README, Dokumentasi, Environment configuration, Fitur yang Sudah Berjalan (backend) (+10 more)

### Community 180 - "RemediationOutputValidator"
Cohesion: 0.08
Nodes (12): RemediationOutput, RemediationOutputValidator, RemediationValidation, AI Remediation Guardrail, Aturan versi perbaikan (A-37j, A-43d, A-46d), Input yang diperlukan, Kapan digunakan, Larangan (+4 more)

### Community 194 - "HttpLlmClient"
Cohesion: 0.13
Nodes (3): {closure#5}(), ChatCompletionsLlmClient, HttpLlmClient

### Community 196 - "ARCHITECTURE — AI Code Security Audit Platform"
Cohesion: 0.25
Nodes (7): 1. Tech Stack, 2. Gambaran Arsitektur, 3. Struktur Folder, 5. Komunikasi Antarkomponen, 6. Alur Sistem Utama (ringkas), 7. Prinsip Keamanan Arsitektur, ARCHITECTURE — AI Code Security Audit Platform

## Knowledge Gaps
- **3 isolated node(s):** `Environment configuration`, `Security limitations (not full sandbox)`, `Team responsibilities`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 365 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **134 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `A. Sudah Disetujui (dari master prompt)` connect `A. Sudah Disetujui (dari master prompt)` to `AuditVulnerabilitiesTest`, `VulnerabilityStoreTest`, `HttpLlmClient`, `RemediationOutputValidatorTest`, `AuditRemediationsTest`, `RemediationOutputValidator`, `RemediationService`, `CombinedFixResolverTest`?**
  _High betweenness centrality (0.115) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `AuditRemediationsTest` (e.g. with `A. Sudah Disetujui (dari master prompt)` and `AI Remediation`) actually correct?**
  _`AuditRemediationsTest` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Environment configuration`, `Security limitations (not full sandbox)`, `Team responsibilities` to the rest of the system?**
  _3 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `AuditVulnerabilitiesTest` be split into smaller, more focused modules?**
  _Cohesion score 0.11153846153846154 - nodes in this community are weakly interconnected._
- **Why does `AuditRemediationsTest` connect `AuditRemediationsTest` to `AuditVulnerabilitiesTest`, `RemediationOutputValidatorTest`, `2. Skenario Uji per Modul`, `A. Sudah Disetujui (dari master prompt)`, `RemediationService`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `AuditVulnerabilitiesTest` (e.g. with `A. Sudah Disetujui (dari master prompt)` and `SCA`) actually correct?**
  _`AuditVulnerabilitiesTest` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `ChatCompletionsLlmClientTest` be split into smaller, more focused modules?**
  _Cohesion score 0.09856035437430787 - nodes in this community are weakly interconnected._