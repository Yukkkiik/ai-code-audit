# Graph Report - ai-code-security-audit-platform  (2026-12-07)

## Corpus Check
- 418 files · ~143,126 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 7, .css 2, .xml 1)

## Summary
- 318 nodes · 293 edges · 157 communities (8 shown, 149 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 3 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5fdaa096`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- audit.ts
- 1. Konvensi
- ARCHITECTURE — AI Code Security Audit Platform
- types.ts
- SastView.tsx
- 2. Skenario Uji per Modul
- Summary.tsx
- IMPLEMENTATION ROADMAP
- SCREEN_SPECS_FASE_01.md

## God Nodes (most connected - your core abstractions)
1. `IMPLEMENTATION ROADMAP` - 13 edges
2. `2. Skenario Uji per Modul` - 11 edges
3. `useLoad()` - 8 edges
4. `getFindings()` - 8 edges
5. `ARCHITECTURE — AI Code Security Audit Platform` - 8 edges
6. `ScaSummary()` - 7 edges
7. `Findings()` - 6 edges
8. `getMetrics()` - 6 edges
9. `getVulnerabilitySummary()` - 6 edges
10. `guestHeaders()` - 6 edges

## Surprising Connections (you probably didn't know these)
- `1. Tingkatan Pengujian` --references--> `describeTool()`  [INFERRED]
  TESTING.md → frontend/src/lib/results.ts
- `Representasi `Audit`` --references--> `Audit`  [INFERRED]
  API_CONTRACT.md → frontend/src/lib/types.ts
- `3. Rate Limit` --references--> `AiQuota`  [INFERRED]
  API_CONTRACT.md → frontend/src/lib/types.ts
- `MetricsTable()` --calls--> `getMetrics()`  [EXTRACTED]
  frontend/src/components/audit/SastView.tsx → frontend/src/lib/results.ts
- `ScaSummary()` --calls--> `useLoad()`  [EXTRACTED]
  frontend/src/components/audit/ScaSummary.tsx → frontend/src/components/audit/useLoad.ts

## Import Cycles
- None detected.

## Communities (157 total, 149 thin omitted)

### Community 0 - "audit.ts"
Cohesion: 0.10
Nodes (14): Load, Result, AuditInput, createAudit(), FINAL, getAudit(), isAuditId(), isFinal() (+6 more)

### Community 1 - "1. Konvensi"
Cohesion: 0.10
Nodes (19): 1. Konvensi, 2.1 System, 2.2 Auth (FR-02, FR-03), 2.3.1 Hasil SCA: `dependencies` dan `vulnerabilities` (item 7.7), 2.3.2 Hasil SAST: `findings` dan `metrics` (item 6.7), 2.3 Audit (FR-05, FR-09), 2.4.1 Data acuan versi perbaikan (internal, tidak dikirim di API), 2.4 AI Remediation (FR-08, FR-04) (+11 more)

### Community 25 - "ARCHITECTURE — AI Code Security Audit Platform"
Cohesion: 0.22
Nodes (8): 1. Tech Stack, 2. Gambaran Arsitektur, 3. Struktur Folder, 4. Pembagian Modul, 5. Komunikasi Antarkomponen, 6. Alur Sistem Utama (ringkas), 7. Prinsip Keamanan Arsitektur, ARCHITECTURE — AI Code Security Audit Platform

### Community 36 - "types.ts"
Cohesion: 0.14
Nodes (19): guestHeaders(), FindingQuery, getMetrics(), getVulnerabilitySummary(), path(), VULN_SEVERITIES, Dependency, Finding (+11 more)

### Community 66 - "SastView.tsx"
Cohesion: 0.14
Nodes (13): Boundary(), filterLabel, filters, Findings(), Loaded, MetricsTable(), Query, SastView() (+5 more)

### Community 91 - "2. Skenario Uji per Modul"
Cohesion: 0.13
Nodes (14): 2. Skenario Uji per Modul, 3. Perintah Pengujian (diisi saat setiap tahap selesai), 4. Definition of Done (per fitur), AI Remediation, Audit Management, Auth & Access Control, Background Processing, Database Foundation (+6 more)

### Community 93 - "Summary.tsx"
Cohesion: 0.08
Nodes (10): config, ScaSummary(), SeverityGrid(), stageIcon, stageLabel, StatusBadge(), statusLabel, Summary() (+2 more)

### Community 98 - "IMPLEMENTATION ROADMAP"
Cohesion: 0.14
Nodes (13): IMPLEMENTATION ROADMAP, TAHAP 0 — Project Preparation, TAHAP 10 — Frontend, Dashboard & Reporting, TAHAP 11 — End-to-End Integration, TAHAP 1 — Backend Foundation, TAHAP 2 — Database Foundation, TAHAP 3 — Audit Management, TAHAP 4 — Repository Ingestion (Yuki) (+5 more)

## Knowledge Gaps
- **149 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `describeTool()` connect `SastView.tsx` to `audit.ts`, `types.ts`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Should `audit.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.0989247311827957 - nodes in this community are weakly interconnected._
- **Why does `1. Tingkatan Pengujian` connect `SastView.tsx` to `2. Skenario Uji per Modul`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Should `1. Konvensi` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Why does `TESTING — Strategi Pengujian` connect `2. Skenario Uji per Modul` to `SastView.tsx`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Should `types.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._
- **Should `SastView.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._