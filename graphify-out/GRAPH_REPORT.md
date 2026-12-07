# Graph Report - ai-code-security-audit-platform  (2026-12-07)

## Corpus Check
- 417 files · ~142,069 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 7, .css 2, .xml 1)

## Summary
- 292 nodes · 215 edges · 157 communities (8 shown, 149 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `464965d2`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- audit.ts
- 1. Konvensi
- ARCHITECTURE — AI Code Security Audit Platform
- types.ts
- TopFindings.tsx
- 2. Skenario Uji per Modul
- Summary.tsx
- IMPLEMENTATION ROADMAP
- SCREEN_SPECS_FASE_01.md

## God Nodes (most connected - your core abstractions)
1. `IMPLEMENTATION ROADMAP` - 13 edges
2. `2. Skenario Uji per Modul` - 11 edges
3. `ARCHITECTURE — AI Code Security Audit Platform` - 8 edges
4. `ScaCoverage()` - 6 edges
5. `getFindings()` - 6 edges
6. `getVulnerabilitiesMeta()` - 6 edges
7. `1. Konvensi` - 6 edges
8. `2. Endpoint` - 6 edges
9. `TopFindings()` - 5 edges
10. `useLoad()` - 5 edges

## Surprising Connections (you probably didn't know these)
- `Representasi `Audit`` --references--> `Audit`  [INFERRED]
  API_CONTRACT.md → frontend/src/lib/types.ts
- `3. Rate Limit` --references--> `AiQuota`  [INFERRED]
  API_CONTRACT.md → frontend/src/lib/types.ts
- `Summary()` --calls--> `ScaCoverage()`  [EXTRACTED]
  frontend/src/components/audit/Summary.tsx → frontend/src/components/audit/ScaCoverage.tsx
- `Summary()` --calls--> `TopFindings()`  [EXTRACTED]
  frontend/src/components/audit/Summary.tsx → frontend/src/components/audit/TopFindings.tsx
- `TopFindings()` --calls--> `getFindings()`  [EXTRACTED]
  frontend/src/components/audit/TopFindings.tsx → frontend/src/lib/results.ts

## Import Cycles
- None detected.

## Communities (157 total, 149 thin omitted)

### Community 0 - "audit.ts"
Cohesion: 0.11
Nodes (15): AuditInput, createAudit(), FINAL, getAudit(), guestHeaders(), isAuditId(), isFinal(), submitError() (+7 more)

### Community 1 - "1. Konvensi"
Cohesion: 0.11
Nodes (17): 1. Konvensi, 2.1 System, 2.2 Auth (FR-02, FR-03), 2.3.1 Hasil SCA: `dependencies` dan `vulnerabilities` (item 7.7), 2.3.2 Hasil SAST: `findings` dan `metrics` (item 6.7), 2.3 Audit (FR-05, FR-09), 2.4.1 Data acuan versi perbaikan (internal, tidak dikirim di API), 2.4 AI Remediation (FR-08, FR-04) (+9 more)

### Community 25 - "ARCHITECTURE — AI Code Security Audit Platform"
Cohesion: 0.22
Nodes (8): 1. Tech Stack, 2. Gambaran Arsitektur, 3. Struktur Folder, 4. Pembagian Modul, 5. Komunikasi Antarkomponen, 6. Alur Sistem Utama (ringkas), 7. Prinsip Keamanan Arsitektur, ARCHITECTURE — AI Code Security Audit Platform

### Community 36 - "types.ts"
Cohesion: 0.15
Nodes (15): FindingQuery, Dependency, Finding, FindingSeverity, Metric, PageMeta, Paginated, Remediation (+7 more)

### Community 66 - "TopFindings.tsx"
Cohesion: 0.20
Nodes (8): Representasi `Audit`, ScaCoverage(), TopFindings(), Load, useLoad(), describeCoverage(), getVulnerabilitiesMeta(), Audit

### Community 91 - "2. Skenario Uji per Modul"
Cohesion: 0.12
Nodes (15): 1. Tingkatan Pengujian, 2. Skenario Uji per Modul, 3. Perintah Pengujian (diisi saat setiap tahap selesai), 4. Definition of Done (per fitur), AI Remediation, Audit Management, Auth & Access Control, Background Processing (+7 more)

### Community 93 - "Summary.tsx"
Cohesion: 0.09
Nodes (6): config, stageIcon, stageLabel, StatusBadge(), statusLabel, Summary()

### Community 98 - "IMPLEMENTATION ROADMAP"
Cohesion: 0.14
Nodes (13): IMPLEMENTATION ROADMAP, TAHAP 0 — Project Preparation, TAHAP 10 — Frontend, Dashboard & Reporting, TAHAP 11 — End-to-End Integration, TAHAP 1 — Backend Foundation, TAHAP 2 — Database Foundation, TAHAP 3 — Audit Management, TAHAP 4 — Repository Ingestion (Yuki) (+5 more)

## Knowledge Gaps
- **149 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `AiQuota` connect `1. Konvensi` to `types.ts`?**
  _High betweenness centrality (0.020) - this node is a cross-community bridge._
- **Should `audit.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.10846560846560846 - nodes in this community are weakly interconnected._
- **Should `1. Konvensi` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Should `types.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.14705882352941177 - nodes in this community are weakly interconnected._
- **Should `2. Skenario Uji per Modul` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Should `Summary.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.09090909090909091 - nodes in this community are weakly interconnected._
- **Should `IMPLEMENTATION ROADMAP` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._