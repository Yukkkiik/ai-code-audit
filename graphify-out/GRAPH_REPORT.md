# Graph Report - ai-code-security-audit-platform  (2026-11-30)

## Corpus Check
- 338 files · ~116,971 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .xml 1, .ico 1)

## Summary
- 364 nodes · 244 edges · 201 communities (6 shown, 195 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 6 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a5fc92b4`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- ChatCompletionsLlmClientTest
- IMPLEMENTATION ROADMAP
- 2. Skenario Uji per Modul
- AppServiceProvider.php
- ChatCompletionsLlmClientTest.php
- AI Code Security Audit Platform
- HttpLlmClient
- ChatCompletionsLlmClient
- ARCHITECTURE — AI Code Security Audit Platform

## God Nodes (most connected - your core abstractions)
1. `ChatCompletionsLlmClientTest` - 25 edges
2. `HttpLlmClient` - 13 edges
3. `IMPLEMENTATION ROADMAP` - 13 edges
4. `2. Skenario Uji per Modul` - 11 edges
5. `ChatCompletionsLlmClient` - 10 edges
6. `AI Code Security Audit Platform` - 10 edges
7. `ARCHITECTURE — AI Code Security Audit Platform` - 8 edges
8. `AppServiceProvider` - 6 edges
9. `DECISIONS — Keputusan Teknis` - 5 edges
10. `TESTING — Strategi Pengujian` - 5 edges

## Surprising Connections (you probably didn't know these)
- `AI Remediation` --references--> `ChatCompletionsLlmClientTest`  [INFERRED]
  TESTING.md → backend/tests/Unit/Ai/ChatCompletionsLlmClientTest.php
- `TAHAP 6 — SAST Engine JavaScript/TypeScript (Raihan)` --references--> `AppServiceProvider`  [INFERRED]
  IMPLEMENTATION_ROADMAP.md → backend/app/Providers/AppServiceProvider.php
- `TAHAP 7 — SCA Engine Node.js/npm (Yuki)` --references--> `AppServiceProvider`  [INFERRED]
  IMPLEMENTATION_ROADMAP.md → backend/app/Providers/AppServiceProvider.php
- `A. Sudah Disetujui (dari master prompt)` --references--> `HttpLlmClient`  [INFERRED]
  DECISIONS.md → backend/app/Services/Ai/HttpLlmClient.php
- `A. Sudah Disetujui (dari master prompt)` --references--> `ChatCompletionsLlmClient`  [INFERRED]
  DECISIONS.md → backend/app/Services/Ai/ChatCompletionsLlmClient.php

## Import Cycles
- None detected.

## Communities (201 total, 195 thin omitted)

### Community 3 - "IMPLEMENTATION ROADMAP"
Cohesion: 0.12
Nodes (14): AppServiceProvider, IMPLEMENTATION ROADMAP, TAHAP 0 — Project Preparation, TAHAP 10 — Frontend, Dashboard & Reporting, TAHAP 11 — End-to-End Integration, TAHAP 1 — Backend Foundation, TAHAP 2 — Database Foundation, TAHAP 3 — Audit Management (+6 more)

### Community 5 - "2. Skenario Uji per Modul"
Cohesion: 0.12
Nodes (15): 1. Tingkatan Pengujian, 2. Skenario Uji per Modul, 3. Perintah Pengujian (diisi saat setiap tahap selesai), 4. Definition of Done (per fitur), AI Remediation, Audit Management, Auth & Access Control, Background Processing (+7 more)

### Community 11 - "ChatCompletionsLlmClientTest.php"
Cohesion: 0.12
Nodes (4): {closure#1}(), {closure#2}(), {closure#3}(), {closure#5}()

### Community 58 - "AI Code Security Audit Platform"
Cohesion: 0.12
Nodes (18): AI Code Security Audit Platform, Backend (setelah clone repository), Batasan yang Perlu Diketahui, Database MySQL (sekali per mesin), Project README, Dokumentasi, Environment configuration, Fitur yang Sudah Berjalan (backend) (+10 more)

### Community 195 - "ChatCompletionsLlmClient"
Cohesion: 0.13
Nodes (7): {closure#5}(), ChatCompletionsLlmClient, A. Sudah Disetujui (dari master prompt), B. Usulan (menunggu persetujuan), C. Terbuka (perlu keputusan tim — tidak dikarang), D. Catatan, DECISIONS — Keputusan Teknis

### Community 196 - "ARCHITECTURE — AI Code Security Audit Platform"
Cohesion: 0.22
Nodes (8): 1. Tech Stack, 2. Gambaran Arsitektur, 3. Struktur Folder, 4. Pembagian Modul, 5. Komunikasi Antarkomponen, 6. Alur Sistem Utama (ringkas), 7. Prinsip Keamanan Arsitektur, ARCHITECTURE — AI Code Security Audit Platform

## Knowledge Gaps
- **3 isolated node(s):** `Environment configuration`, `Security limitations (not full sandbox)`, `Team responsibilities`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 289 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **195 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `ChatCompletionsLlmClientTest` connect `ChatCompletionsLlmClientTest` to `ChatCompletionsLlmClientTest.php`, `2. Skenario Uji per Modul`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `ChatCompletionsLlmClient` (e.g. with `{closure#5}()` and `A. Sudah Disetujui (dari master prompt)`) actually correct?**
  _`ChatCompletionsLlmClient` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Environment configuration`, `Security limitations (not full sandbox)`, `Team responsibilities` to the rest of the system?**
  _3 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `IMPLEMENTATION ROADMAP` be split into smaller, more focused modules?**
  _Cohesion score 0.11764705882352941 - nodes in this community are weakly interconnected._
- **Why does `ChatCompletionsLlmClient` connect `ChatCompletionsLlmClient` to `HttpLlmClient`, `ChatCompletionsLlmClientTest`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Should `2. Skenario Uji per Modul` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Why does `AppServiceProvider` connect `IMPLEMENTATION ROADMAP` to `AppServiceProvider.php`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._