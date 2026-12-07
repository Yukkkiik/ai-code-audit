# Graph Report - ai-code-security-audit-platform  (2026-12-07)

## Corpus Check
- 424 files · ~146,648 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 7, .css 2, .xml 1)

## Summary
- 415 nodes · 643 edges · 160 communities (11 shown, 149 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 9 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `0e5abb68`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- results.ts
- 1. Konvensi
- ARCHITECTURE — AI Code Security Audit Platform
- AiReportLive.tsx
- Session.tsx
- ScaView.tsx
- AiReport.tsx
- 2. Skenario Uji per Modul
- Summary.tsx
- audit.ts
- IMPLEMENTATION ROADMAP
- SCREEN_SPECS_FASE_01.md

## God Nodes (most connected - your core abstractions)
1. `ApiError` - 17 edges
2. `useLoad()` - 14 edges
3. `apiFetch()` - 13 edges
4. `IMPLEMENTATION ROADMAP` - 13 edges
5. `useSession()` - 12 edges
6. `2. Skenario Uji per Modul` - 11 edges
7. `Remediation` - 11 edges
8. `useRemediations()` - 11 edges
9. `AiReportLive()` - 10 edges
10. `getFindings()` - 10 edges

## Surprising Connections (you probably didn't know these)
- `Representasi `Audit`` --references--> `Audit`  [INFERRED]
  API_CONTRACT.md → frontend/src/lib/types.ts
- `4. Pembagian Modul` --references--> `ScaCoverage`  [INFERRED]
  ARCHITECTURE.md → frontend/src/lib/types.ts
- `1. Tingkatan Pengujian` --references--> `describeDependencyCheck()`  [INFERRED]
  TESTING.md → frontend/src/lib/results.ts
- `1. Tingkatan Pengujian` --references--> `describeTool()`  [INFERRED]
  TESTING.md → frontend/src/lib/results.ts
- `1. Tingkatan Pengujian` --references--> `httpUrls()`  [INFERRED]
  TESTING.md → frontend/src/lib/results.ts

## Import Cycles
- None detected.

## Communities (160 total, 149 thin omitted)

### Community 0 - "results.ts"
Cohesion: 0.12
Nodes (22): DependencyQuery, describeDependencyCheck(), describeTool(), FindingQuery, httpUrls(), readableVectors(), g, VULN_SEVERITIES (+14 more)

### Community 1 - "1. Konvensi"
Cohesion: 0.08
Nodes (24): 1. Konvensi, 2.1 System, 2.2 Auth (FR-02, FR-03), 2.3.1 Hasil SCA: `dependencies` dan `vulnerabilities` (item 7.7), 2.3.2 Hasil SAST: `findings` dan `metrics` (item 6.7), 2.3 Audit (FR-05, FR-09), 2.4.1 Data acuan versi perbaikan (internal, tidak dikirim di API), 2.4 AI Remediation (FR-08, FR-04) (+16 more)

### Community 25 - "ARCHITECTURE — AI Code Security Audit Platform"
Cohesion: 0.22
Nodes (8): 1. Tech Stack, 2. Gambaran Arsitektur, 3. Struktur Folder, 4. Pembagian Modul, 5. Komunikasi Antarkomponen, 6. Alur Sistem Utama (ringkas), 7. Prinsip Keamanan Arsitektur, ARCHITECTURE — AI Code Security Audit Platform

### Community 34 - "AiReportLive.tsx"
Cohesion: 0.15
Nodes (21): Boundary(), Findings(), Advisories(), AdvisoryModal(), Dependencies(), ScaView(), useLoad(), useRemediations() (+13 more)

### Community 36 - "Session.tsx"
Cohesion: 0.09
Nodes (21): Context, GOOGLE_LOGIN_URL, noQuota, Session, SessionProvider(), ApiError, apiFetch(), ApiResult (+13 more)

### Community 66 - "ScaView.tsx"
Cohesion: 0.10
Nodes (15): GuestCta(), filterLabel, filters, Loaded, MetricsTable(), Query, SastView(), depFilters (+7 more)

### Community 67 - "AiReport.tsx"
Cohesion: 0.14
Nodes (16): AiReport(), download(), hasResults(), mockRequest(), order, Row, rowsFor(), AiReportLive() (+8 more)

### Community 91 - "2. Skenario Uji per Modul"
Cohesion: 0.13
Nodes (14): 2. Skenario Uji per Modul, 3. Perintah Pengujian (diisi saat setiap tahap selesai), 4. Definition of Done (per fitur), AI Remediation, Audit Management, Auth & Access Control, Background Processing, Database Foundation (+6 more)

### Community 93 - "Summary.tsx"
Cohesion: 0.11
Nodes (12): config, ScaSummary(), SeverityGrid(), stageIcon, stageLabel, StatusBadge(), statusLabel, Summary() (+4 more)

### Community 96 - "audit.ts"
Cohesion: 0.18
Nodes (12): AuditInput, createAudit(), FINAL, getAudit(), guestHeaders(), isAuditId(), isFinal(), submitError() (+4 more)

### Community 98 - "IMPLEMENTATION ROADMAP"
Cohesion: 0.14
Nodes (13): IMPLEMENTATION ROADMAP, TAHAP 0 — Project Preparation, TAHAP 10 — Frontend, Dashboard & Reporting, TAHAP 11 — End-to-End Integration, TAHAP 1 — Backend Foundation, TAHAP 2 — Database Foundation, TAHAP 3 — Audit Management, TAHAP 4 — Repository Ingestion (Yuki) (+5 more)

## Knowledge Gaps
- **149 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `1. Tingkatan Pengujian` connect `results.ts` to `2. Skenario Uji per Modul`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Should `results.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11904761904761904 - nodes in this community are weakly interconnected._
- **Why does `TESTING — Strategi Pengujian` connect `2. Skenario Uji per Modul` to `results.ts`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Should `1. Konvensi` be split into smaller, more focused modules?**
  _Cohesion score 0.07692307692307693 - nodes in this community are weakly interconnected._
- **Why does `AiQuota` connect `1. Konvensi` to `results.ts`, `Session.tsx`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Should `Session.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.09246088193456614 - nodes in this community are weakly interconnected._
- **Should `ScaView.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.10114942528735632 - nodes in this community are weakly interconnected._