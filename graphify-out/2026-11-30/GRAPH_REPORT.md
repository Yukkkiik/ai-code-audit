# Graph Report - ai-code-security-audit-platform  (2026-11-30)

## Corpus Check
- 341 files · ~118,126 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .xml 1, .ico 1)

## Summary
- 356 nodes · 239 edges · 200 communities (5 shown, 195 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 7 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a5fc92b4`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- ChatCompletionsLlmClientTest
- IMPLEMENTATION ROADMAP
- 2. Skenario Uji per Modul
- AnthropicLlmClient
- AppServiceProvider.php
- ChatCompletionsLlmClientTest.php
- AI Code Security Audit Platform
- HttpLlmClient
- ChatCompletionsLlmClient

## God Nodes (most connected - your core abstractions)
1. `ChatCompletionsLlmClientTest` - 22 edges
2. `HttpLlmClient` - 14 edges
3. `ChatCompletionsLlmClient` - 13 edges
4. `IMPLEMENTATION ROADMAP` - 13 edges
5. `2. Skenario Uji per Modul` - 11 edges
6. `AnthropicLlmClient` - 10 edges
7. `AI Code Security Audit Platform` - 10 edges
8. `AppServiceProvider` - 7 edges
9. `DECISIONS — Keputusan Teknis` - 5 edges
10. `A. Sudah Disetujui (dari master prompt)` - 5 edges

## Surprising Connections (you probably didn't know these)
- `AI Remediation` --references--> `ChatCompletionsLlmClientTest`  [INFERRED]
  TESTING.md → backend/tests/Unit/Ai/ChatCompletionsLlmClientTest.php
- `A. Sudah Disetujui (dari master prompt)` --references--> `AppServiceProvider`  [INFERRED]
  DECISIONS.md → backend/app/Providers/AppServiceProvider.php
- `TAHAP 6 — SAST Engine JavaScript/TypeScript (Raihan)` --references--> `AppServiceProvider`  [INFERRED]
  IMPLEMENTATION_ROADMAP.md → backend/app/Providers/AppServiceProvider.php
- `TAHAP 7 — SCA Engine Node.js/npm (Yuki)` --references--> `AppServiceProvider`  [INFERRED]
  IMPLEMENTATION_ROADMAP.md → backend/app/Providers/AppServiceProvider.php
- `A. Sudah Disetujui (dari master prompt)` --references--> `ChatCompletionsLlmClient`  [INFERRED]
  DECISIONS.md → backend/app/Services/Ai/ChatCompletionsLlmClient.php

## Import Cycles
- None detected.

## Communities (200 total, 195 thin omitted)

### Community 3 - "IMPLEMENTATION ROADMAP"
Cohesion: 0.12
Nodes (14): AppServiceProvider, IMPLEMENTATION ROADMAP, TAHAP 0 — Project Preparation, TAHAP 10 — Frontend, Dashboard & Reporting, TAHAP 11 — End-to-End Integration, TAHAP 1 — Backend Foundation, TAHAP 2 — Database Foundation, TAHAP 3 — Audit Management (+6 more)

### Community 5 - "2. Skenario Uji per Modul"
Cohesion: 0.12
Nodes (15): 1. Tingkatan Pengujian, 2. Skenario Uji per Modul, 3. Perintah Pengujian (diisi saat setiap tahap selesai), 4. Definition of Done (per fitur), AI Remediation, Audit Management, Auth & Access Control, Background Processing (+7 more)

### Community 6 - "AnthropicLlmClient"
Cohesion: 0.14
Nodes (7): {closure#5}(), AnthropicLlmClient, A. Sudah Disetujui (dari master prompt), B. Usulan (menunggu persetujuan), C. Terbuka (perlu keputusan tim — tidak dikarang), D. Catatan, DECISIONS — Keputusan Teknis

### Community 11 - "ChatCompletionsLlmClientTest.php"
Cohesion: 0.13
Nodes (3): {closure#1}(), {closure#2}(), {closure#3}()

### Community 58 - "AI Code Security Audit Platform"
Cohesion: 0.12
Nodes (18): AI Code Security Audit Platform, Backend (setelah clone repository), Batasan yang Perlu Diketahui, Database MySQL (sekali per mesin), Project README, Dokumentasi, Environment configuration, Fitur yang Sudah Berjalan (backend) (+10 more)

## Knowledge Gaps
- **3 isolated node(s):** `Environment configuration`, `Security limitations (not full sandbox)`, `Team responsibilities`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 283 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **195 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `ChatCompletionsLlmClient` connect `ChatCompletionsLlmClient` to `ChatCompletionsLlmClientTest`, `HttpLlmClient`, `AnthropicLlmClient`, `AppServiceProvider.php`, `ChatCompletionsLlmClientTest.php`?**
  _High betweenness centrality (0.064) - this node is a cross-community bridge._
- **What connects `Environment configuration`, `Security limitations (not full sandbox)`, `Team responsibilities` to the rest of the system?**
  _3 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `IMPLEMENTATION ROADMAP` be split into smaller, more focused modules?**
  _Cohesion score 0.11764705882352941 - nodes in this community are weakly interconnected._
- **Why does `ChatCompletionsLlmClientTest` connect `ChatCompletionsLlmClientTest` to `ChatCompletionsLlmClientTest.php`, `2. Skenario Uji per Modul`, `ChatCompletionsLlmClient`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Should `2. Skenario Uji per Modul` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Why does `AppServiceProvider` connect `IMPLEMENTATION ROADMAP` to `AnthropicLlmClient`, `AppServiceProvider.php`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Should `AnthropicLlmClient` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._