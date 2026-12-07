# Graph Report - ai-code-security-audit-platform  (2026-12-07)

## Corpus Check
- 420 files · ~144,217 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 7, .css 2, .xml 1)

## Summary
- 343 nodes · 396 edges · 158 communities (9 shown, 149 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `68a47e8d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- audit.ts
- 1. Konvensi
- ARCHITECTURE — AI Code Security Audit Platform
- ScaSummary.tsx
- types.ts
- ScaView.tsx
- 2. Skenario Uji per Modul
- Summary.tsx
- IMPLEMENTATION ROADMAP
- SCREEN_SPECS_FASE_01.md

## God Nodes (most connected - your core abstractions)
1. `IMPLEMENTATION ROADMAP` - 13 edges
2. `useLoad()` - 12 edges
3. `2. Skenario Uji per Modul` - 11 edges
4. `guestHeaders()` - 9 edges
5. `Boundary()` - 8 edges
6. `getFindings()` - 8 edges
7. `ARCHITECTURE — AI Code Security Audit Platform` - 8 edges
8. `Dependencies()` - 7 edges
9. `AdvisoryModal()` - 7 edges
10. `path()` - 7 edges

## Surprising Connections (you probably didn't know these)
- `Representasi `Audit`` --references--> `Audit`  [INFERRED]
  API_CONTRACT.md → frontend/src/lib/types.ts
- `1. Tingkatan Pengujian` --references--> `describeDependencyCheck()`  [INFERRED]
  TESTING.md → frontend/src/lib/results.ts
- `1. Tingkatan Pengujian` --references--> `httpUrls()`  [INFERRED]
  TESTING.md → frontend/src/lib/results.ts
- `1. Tingkatan Pengujian` --references--> `describeTool()`  [INFERRED]
  TESTING.md → frontend/src/lib/results.ts
- `3. Rate Limit` --references--> `AiQuota`  [INFERRED]
  API_CONTRACT.md → frontend/src/lib/types.ts

## Import Cycles
- None detected.

## Communities (158 total, 149 thin omitted)

### Community 0 - "audit.ts"
Cohesion: 0.13
Nodes (12): AuditInput, createAudit(), FINAL, getAudit(), guestHeaders(), isAuditId(), isFinal(), submitError() (+4 more)

### Community 1 - "1. Konvensi"
Cohesion: 0.11
Nodes (17): 1. Konvensi, 2.1 System, 2.2 Auth (FR-02, FR-03), 2.3.1 Hasil SCA: `dependencies` dan `vulnerabilities` (item 7.7), 2.3.2 Hasil SAST: `findings` dan `metrics` (item 6.7), 2.3 Audit (FR-05, FR-09), 2.4.1 Data acuan versi perbaikan (internal, tidak dikirim di API), 2.4 AI Remediation (FR-08, FR-04) (+9 more)

### Community 25 - "ARCHITECTURE — AI Code Security Audit Platform"
Cohesion: 0.22
Nodes (8): 1. Tech Stack, 2. Gambaran Arsitektur, 3. Struktur Folder, 4. Pembagian Modul, 5. Komunikasi Antarkomponen, 6. Alur Sistem Utama (ringkas), 7. Prinsip Keamanan Arsitektur, ARCHITECTURE — AI Code Security Audit Platform

### Community 34 - "ScaSummary.tsx"
Cohesion: 0.19
Nodes (13): Representasi `Audit`, ScaSummary(), SeverityGrid(), StatusBadge(), Summary(), TopFindings(), Load, Result (+5 more)

### Community 36 - "types.ts"
Cohesion: 0.16
Nodes (17): DependencyQuery, FindingQuery, VULN_SEVERITIES, Dependency, Finding, FindingSeverity, Metric, PageMeta (+9 more)

### Community 66 - "ScaView.tsx"
Cohesion: 0.08
Nodes (28): Boundary(), GuestCta(), filterLabel, filters, Findings(), Loaded, MetricsTable(), Query (+20 more)

### Community 91 - "2. Skenario Uji per Modul"
Cohesion: 0.13
Nodes (14): 2. Skenario Uji per Modul, 3. Perintah Pengujian (diisi saat setiap tahap selesai), 4. Definition of Done (per fitur), AI Remediation, Audit Management, Auth & Access Control, Background Processing, Database Foundation (+6 more)

### Community 93 - "Summary.tsx"
Cohesion: 0.09
Nodes (6): config, stageIcon, stageLabel, statusLabel, AuditStatus, StageStatus

### Community 98 - "IMPLEMENTATION ROADMAP"
Cohesion: 0.14
Nodes (13): IMPLEMENTATION ROADMAP, TAHAP 0 — Project Preparation, TAHAP 10 — Frontend, Dashboard & Reporting, TAHAP 11 — End-to-End Integration, TAHAP 1 — Backend Foundation, TAHAP 2 — Database Foundation, TAHAP 3 — Audit Management, TAHAP 4 — Repository Ingestion (Yuki) (+5 more)

## Knowledge Gaps
- **149 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `1. Tingkatan Pengujian` connect `ScaView.tsx` to `2. Skenario Uji per Modul`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._
- **Should `audit.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.12535612535612536 - nodes in this community are weakly interconnected._
- **Why does `TESTING — Strategi Pengujian` connect `2. Skenario Uji per Modul` to `ScaView.tsx`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Should `1. Konvensi` be split into smaller, more focused modules?**
  _Cohesion score 0.1111111111111111 - nodes in this community are weakly interconnected._
- **Why does `AiQuota` connect `1. Konvensi` to `types.ts`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **Should `ScaView.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.0824524312896406 - nodes in this community are weakly interconnected._
- **Should `2. Skenario Uji per Modul` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._