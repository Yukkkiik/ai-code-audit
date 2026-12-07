# Graph Report - ai-code-security-audit-platform  (2026-12-07)

## Corpus Check
- 412 files · ~140,613 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 7, .css 2, .xml 1)

## Summary
- 316 nodes · 291 edges · 160 communities (10 shown, 150 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 1 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b407e94f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- audit.ts
- poll.ts
- ARCHITECTURE — AI Code Security Audit Platform
- StagePage.tsx
- types.ts
- AuditProvider.tsx
- api.ts
- 2. Skenario Uji per Modul
- Summary.tsx
- IMPLEMENTATION ROADMAP
- SCREEN_SPECS_FASE_01.md

## God Nodes (most connected - your core abstractions)
1. `IMPLEMENTATION ROADMAP` - 13 edges
2. `ApiError` - 11 edges
3. `2. Skenario Uji per Modul` - 11 edges
4. `apiFetch()` - 10 edges
5. `ARCHITECTURE — AI Code Security Audit Platform` - 8 edges
6. `StagePage()` - 7 edges
7. `getAudit()` - 7 edges
8. `useAudit()` - 6 edges
9. `useReadyAudit()` - 6 edges
10. `AuditProvider()` - 6 edges

## Surprising Connections (you probably didn't know these)
- `AuditPage()` --calls--> `Summary()`  [EXTRACTED]
  src/app/audits/[id]/page.tsx → src/components/audit/Summary.tsx
- `Page()` --calls--> `StagePage()`  [EXTRACTED]
  src/app/audits/[id]/sast/page.tsx → src/components/audit/StagePage.tsx
- `Page()` --calls--> `StagePage()`  [EXTRACTED]
  src/app/audits/[id]/sca/page.tsx → src/components/audit/StagePage.tsx
- `StagePage()` --calls--> `useReadyAudit()`  [EXTRACTED]
  src/components/audit/StagePage.tsx → src/components/audit/AuditProvider.tsx
- `AuditProvider()` --calls--> `isAuditId()`  [EXTRACTED]
  src/components/audit/AuditProvider.tsx → src/lib/audit.ts

## Import Cycles
- None detected.

## Communities (160 total, 150 thin omitted)

### Community 0 - "audit.ts"
Cohesion: 0.15
Nodes (13): AuditForm(), AuditInput, createAudit(), FINAL, getAudit(), isAuditId(), submitError(), g (+5 more)

### Community 1 - "poll.ts"
Cohesion: 0.27
Nodes (10): isFinal(), MAX_DURATION_MS, MAX_FAILURES, nextDelay(), Options, pollAudit(), pollById(), audit() (+2 more)

### Community 25 - "ARCHITECTURE — AI Code Security Audit Platform"
Cohesion: 0.22
Nodes (8): 1. Tech Stack, 2. Gambaran Arsitektur, 3. Struktur Folder, 4. Pembagian Modul, 5. Komunikasi Antarkomponen, 6. Alur Sistem Utama (ringkas), 7. Prinsip Keamanan Arsitektur, ARCHITECTURE — AI Code Security Audit Platform

### Community 34 - "StagePage.tsx"
Cohesion: 0.16
Nodes (5): Page(), Page(), StagePage(), Preview, toPreview()

### Community 36 - "types.ts"
Cohesion: 0.17
Nodes (11): AiQuota, Dependency, Finding, FindingSeverity, Metric, Remediation, Severity, StageStatus (+3 more)

### Community 66 - "AuditProvider.tsx"
Cohesion: 0.16
Nodes (13): AuditLayout(), AuditHeader(), AuditProvider(), Context, outcomeState, State, useAudit(), Value (+5 more)

### Community 67 - "api.ts"
Cohesion: 0.28
Nodes (10): ApiError, apiFetch(), ApiResult, logout(), MUTATING, Options, readCookie(), refreshCsrf() (+2 more)

### Community 91 - "2. Skenario Uji per Modul"
Cohesion: 0.12
Nodes (15): 1. Tingkatan Pengujian, 2. Skenario Uji per Modul, 3. Perintah Pengujian (diisi saat setiap tahap selesai), 4. Definition of Done (per fitur), AI Remediation, Audit Management, Auth & Access Control, Background Processing (+7 more)

### Community 93 - "Summary.tsx"
Cohesion: 0.14
Nodes (7): AuditPage(), useReadyAudit(), stageIcon, stageLabel, StatusBadge(), statusLabel, Summary()

### Community 98 - "IMPLEMENTATION ROADMAP"
Cohesion: 0.14
Nodes (13): IMPLEMENTATION ROADMAP, TAHAP 0 — Project Preparation, TAHAP 10 — Frontend, Dashboard & Reporting, TAHAP 11 — End-to-End Integration, TAHAP 1 — Backend Foundation, TAHAP 2 — Database Foundation, TAHAP 3 — Audit Management, TAHAP 4 — Repository Ingestion (Yuki) (+5 more)

## Knowledge Gaps
- **150 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useReadyAudit()` connect `Summary.tsx` to `AuditProvider.tsx`, `StagePage.tsx`?**
  _High betweenness centrality (0.006) - this node is a cross-community bridge._
- **Should `2. Skenario Uji per Modul` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Why does `ApiError` connect `api.ts` to `audit.ts`, `poll.ts`?**
  _High betweenness centrality (0.005) - this node is a cross-community bridge._
- **Should `Summary.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.13725490196078433 - nodes in this community are weakly interconnected._
- **Why does `StagePage()` connect `StagePage.tsx` to `Summary.tsx`?**
  _High betweenness centrality (0.004) - this node is a cross-community bridge._
- **Should `IMPLEMENTATION ROADMAP` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._