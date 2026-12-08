# Graph Report - ai-code-security-audit-platform  (2026-12-08)

## Corpus Check
- 433 files · ~155,473 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 7, .css 2, .xml 1)

## Summary
- 3755 nodes · 9870 edges · 170 communities (111 shown, 59 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 586 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `00d643b0`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- ScaView.tsx
- ProjectReportSelector.php
- OsvFailureReason
- UnresolvedReason
- SafeZipExtractor
- ScaStageRunner
- VulnerabilitySeverity
- ProcessAuditJobTest.php
- ProcessAuditJobTest
- OsvVulnerabilityRef
- .response
- .now
- .read
- .guestAudit
- GitRepositoryClonerTest
- Vulnerability
- app/page.tsx
- AuditScan
- LlmFailureReason
- DatabaseSeeder.php
- ProcessAuditJob
- AppServiceProvider.php
- .trim
- ScaStageRunnerTest.php
- ProjectReportInput
- ARCHITECTURE — AI Code Security Audit Platform
- 1. Konvensi
- Controller
- FixMatchReason
- SemgrepRunnerTest.php
- PackageLockParser
- RepositoryFileWalker
- AuditJsonReport
- AI Code Security Audit Platform
- AuditJsonReportTest
- OsvClientTest
- audit.ts
- index.tsx
- AuditProvider.tsx
- User
- PackageLockParserTest
- InteractsWithSchema
- GoogleOAuthTest
- audit.ts
- RealLoginAccessTest
- TestCase
- IngestionException
- ExplicitVersionsMatchTest
- composer.json
- .collect
- OsvClient
- Severity
- FixedVersionMatcher
- AuditStage
- ListAuditChildrenRequest
- ScaStageRunnerTest
- frontend/package.json
- SastListCollection
- Illuminate\Http\Request
- AuditController.php
- scripts
- OsvClientTest.php
- require-dev
- config
- FakeHostResolver
- PackageJsonParserTest
- HistoryView.tsx
- AiReportLive.tsx
- AuditStatus
- HealthCategory
- AuditStatusManager
- FixMatch
- Illuminate\Database\Eloquent\Factories\Factory
- DependencyCollectorTest.php
- require
- Illuminate\Database\Schema\Blueprint
- SafeZipExtractorTest.php
- OsvClientDetailsTest
- StageStatus
- AuditRateLimitTest.php
- CombinedFixMatchTest
- Session.tsx
- backend/package.json
- OsvVulnerabilityParserTest
- A. Sudah Disetujui (dari master prompt)
- ApiErrorFormatTest.php
- MetricsRunnerTest
- Illuminate\Support\Str
- VulnerabilityStoreTest
- SemgrepParser
- psr-4
- autoload-dev
- extra
- compilerOptions
- ToolRunStatus
- ProjectPromptBuilder
- AuditRateLimitTest
- EslintParser
- CLAUDE.md — Aturan Kerja Claude Code
- MetricsRunner
- ProjectReportService
- StoreAuditTest
- DependencyStoreTest
- FindingNormalizerTest
- metrics.mjs
- tooling/package.json
- rules
- .validate
- .parse
- AuditWorkspace
- SemgrepRunnerTest
- .create
- ShowAuditTest
- Repo Sandbox Safety
- Closure
- LlmClient
- PRD — AI Code Security Audit Platform
- ManifestFailure
- ProjectReportSelectorTest
- ApiErrorFormatTest
- AuditResultModelsTest
- AppConfigTest
- package-lock-v2.json
- AI Remediation Guardrail
- AuditAiReportTest
- SemverVersion
- Brainstorming
- Requesting Code Review
- SAST & AST Rules
- SCA Dependency Audit
- MetricValues
- Systematic Debugging
- Test-Driven Development
- PHPUnit\Framework\TestCase
- Writing Plans
- 2. Skenario Uji per Modul
- backend/README.md
- GeneralRateLimitTest
- ProjectValidation
- UsersTableTest
- AuditScanModelTest
- Design System — AuditKode
- OsvQuery
- packages
- node_modules/fsevents
- node_modules/jest
- node_modules/jest-util
- node_modules/ms
- DECISIONS — Keputusan Teknis
- node_modules/express
- node_modules/qs
- node_modules/@scope/pkg
- node_modules/@scope/pkg/node_modules/qs
- AGENTS.md
- security-pipeline-ui/SKILL.md
- postcss.config.mjs
- SourceType
- GitUrlValidator

## God Nodes (most connected - your core abstractions)
1. `AuditScan` - 213 edges
2. `TestCase` - 130 edges
3. `A. Sudah Disetujui (dari master prompt)` - 85 edges
4. `StageStatus` - 69 edges
5. `User` - 68 edges
6. `FixMatchReason` - 65 edges
7. `OsvClientTest` - 57 edges
8. `PackageLockParserTest` - 52 edges
9. `FixedVersionMatcherTest` - 50 edges
10. `AuditStatus` - 48 edges

## Surprising Connections (you probably didn't know these)
- `3.7 `vulnerabilities`` --references--> `VulnerabilitySeverity`  [INFERRED]
  DATABASE.md → backend/app/Enums/VulnerabilitySeverity.php
- `Kapan digunakan` --references--> `AuditAiReportController`  [INFERRED]
  .claude/skills/ai-remediation-guardrail/SKILL.md → backend/app/Http/Controllers/Api/V1/AuditAiReportController.php
- `Queue worker` --references--> `ProcessAuditJob`  [INFERRED]
  README.md → backend/app/Jobs/ProcessAuditJob.php
- `Validasi` --references--> `LlmClient`  [INFERRED]
  .claude/skills/ai-remediation-guardrail/SKILL.md → backend/app/Services/Ai/LlmClient.php
- `Representasi `Audit`` --references--> `Audit`  [INFERRED]
  API_CONTRACT.md → frontend/src/lib/types.ts

## Import Cycles
- 2-file cycle: `frontend/src/components/modals/LoginModal.tsx -> frontend/src/components/ui/Session.tsx -> frontend/src/components/modals/LoginModal.tsx`

## Communities (170 total, 59 thin omitted)

### Community 0 - "ScaView.tsx"
Cohesion: 0.07
Nodes (61): NotFound(), Boundary(), filterLabel, filters, Findings(), Loaded, MetricsTable(), Query (+53 more)

### Community 1 - "ProjectReportSelector.php"
Cohesion: 0.12
Nodes (7): {closure#2}(), {closure#1}(), {closure#2}(), {closure#3}(), {closure#5}(), ProjectReportSelector, PromptText

### Community 2 - "OsvFailureReason"
Cohesion: 0.10
Nodes (11): OsvFailureReason, ClientError, InvalidResponse, PaginationIncomplete, RateLimited, ServerError, TimeBudgetExhausted, Timeout (+3 more)

### Community 3 - "UnresolvedReason"
Cohesion: 0.06
Nodes (25): DependencyRelation, Direct, Transitive, DependencyScope, Development, Optional, Peer, Production (+17 more)

### Community 4 - "SafeZipExtractor"
Cohesion: 0.24
Nodes (3): SafeZipExtractor, {closure#3}(), {closure#5}()

### Community 6 - "VulnerabilitySeverity"
Cohesion: 0.12
Nodes (7): VulnerabilitySeverity, Critical, High, Low, Medium, Unknown, OsvVulnerabilityDetail

### Community 9 - "OsvVulnerabilityRef"
Cohesion: 0.16
Nodes (6): OsvVulnerabilityRef, VulnerabilityMatch, {closure#1}(), {closure#3}(), VulnerabilityStore, {closure#1}()

### Community 10 - ".response"
Cohesion: 0.08
Nodes (10): ApiExceptionRenderer, HealthController, {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#1}(), {closure#3}() (+2 more)

### Community 11 - ".now"
Cohesion: 0.10
Nodes (10): AiQuotaExceededException, AiQuota, AiQuotaReservation, {closure#1}(), {closure#2}(), {closure#1}(), {closure#1}(), {closure#2}() (+2 more)

### Community 13 - ".guestAudit"
Cohesion: 0.07
Nodes (17): FindingTool, Eslint, Semgrep, AuditDependenciesTest, {closure#1}(), {closure#2}(), AuditFindingsTest, {closure#1}() (+9 more)

### Community 14 - "GitRepositoryClonerTest"
Cohesion: 0.13
Nodes (6): {closure#2}(), {closure#3}(), {closure#4}(), GitRepositoryClonerTest, RepositoryIngestorTest, FakeGitBinary

### Community 15 - "Vulnerability"
Cohesion: 0.06
Nodes (24): AiStatus, Completed, Failed, Pending, RejectedValidation, Ecosystem, Npm, MetricScope (+16 more)

### Community 16 - "app/page.tsx"
Cohesion: 0.12
Nodes (25): dependencies, gsap@^3.15.1, @gsap/react@^2.1.2, lucide-react@^1.88.0, next@^16.5.0, react@^19.3.1, Home(), Cta() (+17 more)

### Community 17 - "AuditScan"
Cohesion: 0.08
Nodes (10): AuditScan, AuditScanPolicy, CreatedAuditScan, {closure#1}(), {closure#3}(), AuditPdfReport, {closure#2}(), ScaCoverage (+2 more)

### Community 18 - "LlmFailureReason"
Cohesion: 0.07
Nodes (18): LlmFailureReason, ClientError, Connection, InvalidResponse, NotConfigured, RateLimited, Refused, Timeout (+10 more)

### Community 20 - "ProcessAuditJob"
Cohesion: 0.09
Nodes (18): 2.3.1 Hasil SCA: `dependencies` dan `vulnerabilities` (item 7.7), 2.3.2 Hasil SAST: `findings` dan `metrics` (item 6.7), 2.3 Audit (FR-05, FR-09), ProcessAuditJob, {closure#1}(), FailingProbeJob, QueueProbeJob, 2. Alur Utama (Happy Path) (+10 more)

### Community 21 - "AppServiceProvider.php"
Cohesion: 0.09
Nodes (7): {closure#2}(), {closure#3}(), FindingNormalizer, NormalizedFindings, SastResultStore, SastStageRunner, SnippetReader

### Community 22 - ".trim"
Cohesion: 0.13
Nodes (4): {closure#1}(), SastText, {closure#1}(), EnvExampleTest

### Community 23 - "ScaStageRunnerTest.php"
Cohesion: 0.07
Nodes (24): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}() (+16 more)

### Community 25 - "ARCHITECTURE — AI Code Security Audit Platform"
Cohesion: 0.25
Nodes (7): 1. Tech Stack, 2. Gambaran Arsitektur, 3. Struktur Folder, 5. Komunikasi Antarkomponen, 6. Alur Sistem Utama (ringkas), 7. Prinsip Keamanan Arsitektur, ARCHITECTURE — AI Code Security Audit Platform

### Community 26 - "1. Konvensi"
Cohesion: 0.13
Nodes (14): 1. Konvensi, 2.1 System, 2.2 Auth (FR-02, FR-03), 2.4.0 Rekomendasi AI per audit (A-51, item 10.12), 2.4 Rekomendasi AI (FR-08, FR-04), 2.5 Reporting (FR-10), 2. Endpoint, 3. Rate Limit (+6 more)

### Community 27 - "Controller"
Cohesion: 0.10
Nodes (5): AuditDependencyController, AuditFindingController, AuditMetricController, AuthController, Controller

### Community 28 - "FixMatchReason"
Cohesion: 0.13
Nodes (7): FixMatchReason, DetailUnavailable, InvalidVersion, NoRangeData, NotInListedRanges, UnevaluableRange, FixedVersionMatcherTest

### Community 29 - "SemgrepRunnerTest.php"
Cohesion: 0.08
Nodes (7): EslintRunner, SastToolExecutor, {closure#1}(), EslintRunnerTest, {closure#1}(), {closure#1}(), {closure#1}()

### Community 30 - "PackageLockParser"
Cohesion: 0.13
Nodes (6): ManifestType, PackageJson, PackageLockV2, PackageLockV3, PackageLockParser, ParsedLockfile

### Community 31 - "RepositoryFileWalker"
Cohesion: 0.07
Nodes (7): {closure#1}(), RepositoryFileWalker, JsTsFileSelector, JsTsSelection, RepositoryFileWalkerTest, JsTsFileSelectorTest, ManifestFinderTest

### Community 33 - "AI Code Security Audit Platform"
Cohesion: 0.13
Nodes (14): AI Code Security Audit Platform, Backend (setelah clone repository), Batasan yang Perlu Diketahui, Database MySQL (sekali per mesin), Dokumentasi, Fitur yang Sudah Berjalan (backend), Instalasi & Menjalankan, Konfigurasi Environment (+6 more)

### Community 34 - "AuditJsonReportTest"
Cohesion: 0.10
Nodes (6): AuditJsonReportTest, {closure#2}(), AuditPdfReportTest, {closure#1}(), {closure#2}(), Reporting

### Community 36 - "audit.ts"
Cohesion: 0.10
Nodes (30): ExportButton(), formats, save(), QuotaModal(), Modal(), useSession(), apiDownload(), ApiError (+22 more)

### Community 37 - "index.tsx"
Cohesion: 0.13
Nodes (23): config, securityHeaders, AuditPage(), Error(), AiReport(), ScaSummary(), SeverityGrid(), stageIcon (+15 more)

### Community 38 - "AuditProvider.tsx"
Cohesion: 0.13
Nodes (23): AuditLayout(), AuditLoading(), Page(), Page(), HistoryLoading(), AuditHeader(), AuditProvider(), Context (+15 more)

### Community 39 - "User"
Cohesion: 0.13
Nodes (3): User, GoogleUserResolver, GoogleUserResolverTest

### Community 41 - "InteractsWithSchema"
Cohesion: 0.11
Nodes (5): AiTablesTest, AuditScansTableTest, SastTablesTest, ScaTablesTest, InteractsWithSchema

### Community 43 - "audit.ts"
Cohesion: 0.08
Nodes (30): AuditForm(), FolderDrop(), Props, AuditInput, createAudit(), FINAL, getAudit(), HISTORY_PER_PAGE (+22 more)

### Community 44 - "RealLoginAccessTest"
Cohesion: 0.15
Nodes (5): AuthMeQuotaTest, RealLoginAccessTest, SessionLogoutTest, LogsInViaGoogle, Auth & Access Control

### Community 45 - "TestCase"
Cohesion: 0.05
Nodes (12): AiQuotaConcurrencyTest, {closure#1}(), {closure#3}(), HealthCheckTest, ListAuditsTest, DatabaseSchemaTest, DatabaseConnectionTest, ExampleTest (+4 more)

### Community 48 - "composer.json"
Cohesion: 0.22
Nodes (8): description, keywords, license, minimum-stability, name, prefer-stable, $schema, type

### Community 50 - "OsvClient"
Cohesion: 0.12
Nodes (7): OsvRequestException, {closure#2}(), {closure#3}(), {closure#5}(), {closure#6}(), {closure#7}(), OsvClient

### Community 51 - "Severity"
Cohesion: 0.08
Nodes (17): FindingCategory, BestPractice, Quality, Security, Severity, Critical, High, Info (+9 more)

### Community 52 - "FixedVersionMatcher"
Cohesion: 0.15
Nodes (4): 2.4.1 Data acuan versi perbaikan (internal, tidak dikirim di API), AdvisoryAffects, CombinedFixResolver, FixedVersionMatcher

### Community 53 - "AuditStage"
Cohesion: 0.10
Nodes (11): AuditStage, Sast, Sca, {closure#6}(), AuditStageRunners, StageResult, StageRunner, UnavailableStageRunner (+3 more)

### Community 54 - "ListAuditChildrenRequest"
Cohesion: 0.12
Nodes (6): ListAuditChildrenRequest, ListAuditsRequest, ListDependenciesRequest, ListFindingsRequest, ListMetricsRequest, ListVulnerabilitiesRequest

### Community 56 - "frontend/package.json"
Cohesion: 0.08
Nodes (31): config, react-dom@^19.3.1, devDependencies, eslint@^9.39.5, eslint-config-next@^16.5.0, postcss@^8.5.34, tailwindcss@^4.3.5, @tailwindcss/postcss@^4.3.5 (+23 more)

### Community 57 - "SastListCollection"
Cohesion: 0.13
Nodes (6): AuditCollection, DependencyCollection, FindingCollection, MetricCollection, SastListCollection, ScaListCollection

### Community 58 - "Illuminate\Http\Request"
Cohesion: 0.07
Nodes (15): AiUpstreamException, DependencyResource, FindingResource, MetricResource, UserResource, VulnerabilityDetailResource, VulnerabilityResource, {closure#2}() (+7 more)

### Community 59 - "AuditController.php"
Cohesion: 0.13
Nodes (4): AuditController, AuditResource, {closure#7}(), AuditSubmissionLimiter

### Community 60 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, dev, post-autoload-dump, post-create-project-cmd, post-root-package-install, post-update-cmd, pre-package-uninstall, setup (+1 more)

### Community 61 - "OsvClientTest.php"
Cohesion: 0.09
Nodes (15): {closure#11}(), {closure#15}(), {closure#17}(), {closure#18}(), {closure#2}(), {closure#20}(), {closure#22}(), {closure#23}() (+7 more)

### Community 62 - "require-dev"
Cohesion: 0.25
Nodes (8): require-dev, fakerphp/faker, laravel/pail, laravel/pao, laravel/pint, mockery/mockery, nunomaduro/collision, phpunit/phpunit

### Community 63 - "config"
Cohesion: 0.29
Nodes (7): pestphp/pest-plugin, php-http/discovery, config, allow-plugins, optimize-autoloader, preferred-install, sort-packages

### Community 64 - "FakeHostResolver"
Cohesion: 0.08
Nodes (5): DnsHostResolver, HostResolver, AuditWorkspaceTest, FakeHostResolver, UsesTemporaryAuditStorage

### Community 66 - "HistoryView.tsx"
Cohesion: 0.18
Nodes (11): HistoryPage(), AuditRow(), HistoryView(), StatusBadge(), Load, Result, getAuditHistory(), isAuditId() (+3 more)

### Community 67 - "AiReportLive.tsx"
Cohesion: 0.19
Nodes (16): Spesifikasi UI — AuditKode, AiReportLive(), hasResults(), AiReportView(), Section(), AI_REPORT_TIMEOUT_MS, aiReportError(), AiReportErrorKind (+8 more)

### Community 68 - "AuditStatus"
Cohesion: 0.14
Nodes (16): AuditStatus, Completed, Failed, Ingesting, Partial, Queued, Scanning, InvalidAuditTransitionException (+8 more)

### Community 69 - "HealthCategory"
Cohesion: 0.14
Nodes (8): HealthCategory, Fair, Good, Poor, HealthScore, HealthScoreCalculator, HealthScoreCalculatorTest, 3.2 `audit_scans`

### Community 71 - "FixMatch"
Cohesion: 0.09
Nodes (13): FixMatchStatus, FixAvailable, NoFixRecorded, Undetermined, VersionChange, Major, Minor, Patch (+5 more)

### Community 72 - "Illuminate\Database\Eloquent\Factories\Factory"
Cohesion: 0.08
Nodes (11): AiSource, Llm, StaticTemplate, AiRefactoringFactory, AiUsageLogFactory, AuditAiReportFactory, CodeMetricFactory, DependencyFactory (+3 more)

### Community 73 - "DependencyCollectorTest.php"
Cohesion: 0.11
Nodes (5): CollectedDependencies, DependencyCollector, {closure#1}(), ManifestFinder, ManifestProject

### Community 74 - "require"
Cohesion: 0.29
Nodes (7): require, barryvdh/laravel-dompdf, laravel/framework, laravel/sanctum, laravel/socialite, laravel/tinker, php

### Community 75 - "Illuminate\Database\Schema\Blueprint"
Cohesion: 0.06
Nodes (13): {closure#1}(), {closure#1}(), {closure#1}(), {closure#1}(), {closure#1}(), {closure#1}(), {closure#1}(), {closure#1}() (+5 more)

### Community 76 - "SafeZipExtractorTest.php"
Cohesion: 0.14
Nodes (9): {closure#10}(), {closure#2}(), {closure#4}(), {closure#6}(), {closure#7}(), {closure#8}(), {closure#9}(), SafeZipExtractorTest (+1 more)

### Community 78 - "StageStatus"
Cohesion: 0.17
Nodes (9): StageStatus, Completed, Failed, Partial, Pending, Running, Skipped, {closure#1}() (+1 more)

### Community 81 - "Session.tsx"
Cohesion: 0.13
Nodes (18): figtree, metadata, mono, RootLayout(), messages, Page(), Navbar(), GoogleIcon() (+10 more)

### Community 82 - "backend/package.json"
Cohesion: 0.13
Nodes (20): devDependencies, concurrently@^10.0.3, laravel-vite-plugin@^3.1, tailwindcss@^4.0.0, @tailwindcss/vite@^4.0.0, vite@^8.0.0, tailwindcss, optionalDependencies (+12 more)

### Community 85 - "A. Sudah Disetujui (dari master prompt)"
Cohesion: 0.12
Nodes (11): 4. Pembagian Modul, AuditAiReportController, AuditVulnerabilityController, AuditAiReportResource, VulnerabilityCollection, AuditAccessGuard, AuditReportSummary, SastScanSummary (+3 more)

### Community 90 - "SemgrepParser"
Cohesion: 0.16
Nodes (4): SemgrepParser, {closure#2}(), SemgrepRunner, SemgrepParserTest

### Community 91 - "psr-4"
Cohesion: 0.40
Nodes (5): autoload, psr-4, App\\, Database\\Factories\\, Database\\Seeders\\

### Community 92 - "autoload-dev"
Cohesion: 0.67
Nodes (3): autoload-dev, psr-4, Tests\\

### Community 93 - "extra"
Cohesion: 0.67
Nodes (3): extra, laravel, dont-discover

### Community 95 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 96 - "ToolRunStatus"
Cohesion: 0.06
Nodes (27): ToolRunStatus, Completed, Failed, Skipped, MetricsResult, ToolRunResult, {closure#1}(), SastResultStoreTest (+19 more)

### Community 97 - "ProjectPromptBuilder"
Cohesion: 0.26
Nodes (4): ProjectPromptBuilder, AiLiveTest, ProjectPromptBuilderTest, Rekomendasi AI

### Community 98 - "AuditRateLimitTest"
Cohesion: 0.08
Nodes (14): AppServiceProvider, AuditRateLimitTest, GuestModeTest, IMPLEMENTATION ROADMAP, TAHAP 0 — Project Preparation, TAHAP 10 — Frontend, Dashboard & Reporting, TAHAP 11 — End-to-End Integration, TAHAP 1 — Backend Foundation (+6 more)

### Community 99 - "EslintParser"
Cohesion: 0.16
Nodes (3): EslintParser, {closure#2}(), EslintParserTest

### Community 100 - "CLAUDE.md — Aturan Kerja Claude Code"
Cohesion: 0.11
Nodes (18): 10. Skills Proyek, 11. Git, 12. Frontend (AuditKode), 1. Perintah Pengguna, 2. Workflow Plan-First, 3. Format Laporan Akhir Fitur, 4. Struktur Folder, 5. Teknologi & Dependency (+10 more)

### Community 101 - "MetricsRunner"
Cohesion: 0.15
Nodes (7): MetricsParser, MetricsReport, {closure#2}(), {closure#3}(), MetricsRunner, ToolReport, Kinerja (11.4, 2026-12-08)

### Community 102 - "ProjectReportService"
Cohesion: 0.36
Nodes (3): AiReportInProgressException, {closure#3}(), ProjectReportService

### Community 106 - "metrics.mjs"
Cohesion: 0.15
Nodes (13): analyze(), CLOSING_KINDS, DECISION_KINDS, decisions(), FUNCTION_KINDS, functionName(), halstead(), IGNORED_KINDS (+5 more)

### Community 107 - "tooling/package.json"
Cohesion: 0.17
Nodes (14): dependencies, eslint@10.15.0, eslint-plugin-security@4.2.1, typescript@6.0.3, @typescript-eslint/parser@8.73.0, description, engines, node (+6 more)

### Community 108 - "rules"
Cohesion: 0.13
Nodes (15): category, cwe, owasp, pattern, pattern, pattern-either, pattern-not, rules (+7 more)

### Community 115 - "Repo Sandbox Safety"
Cohesion: 0.17
Nodes (11): Git, Input yang diperlukan, Kapan digunakan, Langkah kerja, Larangan, Output yang diharapkan, Repo Sandbox Safety, Tujuan (+3 more)

### Community 116 - "Closure"
Cohesion: 0.15
Nodes (5): NoStoreResponse, {closure#1}(), {closure#2}(), StoreAuditRequest, ValidatedGitUrl

### Community 117 - "LlmClient"
Cohesion: 0.12
Nodes (7): LlmClient, LlmResponse, RemediationPrompt, complete(), complete(), complete(), OsvLiveTest

### Community 118 - "PRD — AI Code Security Audit Platform"
Cohesion: 0.17
Nodes (11): 1. Ringkasan Produk, 2. Target Pengguna, 3. Kebutuhan Fungsional, 4. Kebutuhan Nonfungsional, 5. Ruang Lingkup, 6. Batasan, 7. Prioritas Implementasi, 8. Kriteria Keberhasilan Produk (+3 more)

### Community 124 - "package-lock-v2.json"
Cohesion: 0.22
Nodes (8): dependencies, legacy-only, resolved, version, lockfileVersion, name, requires, version

### Community 125 - "AI Remediation Guardrail"
Cohesion: 0.22
Nodes (8): AI Remediation Guardrail, Alur, Aturan versi perbaikan (A-37j), Kapan digunakan, Larangan, Prinsip: deteksi terpisah dari rekomendasi (A-47), Tujuan, Validasi

### Community 127 - "SemverVersion"
Cohesion: 0.10
Nodes (6): {closure#2}(), {closure#3}(), SemverVersion, {closure#3}(), {closure#4}(), {closure#8}()

### Community 128 - "Brainstorming"
Cohesion: 0.22
Nodes (8): Brainstorming, Input yang diperlukan, Kapan digunakan, Langkah kerja, Larangan, Output yang diharapkan, Tujuan, Validasi

### Community 129 - "Requesting Code Review"
Cohesion: 0.22
Nodes (8): Input yang diperlukan, Kapan digunakan, Langkah kerja, Larangan, Output yang diharapkan, Requesting Code Review, Tujuan, Validasi

### Community 130 - "SAST & AST Rules"
Cohesion: 0.22
Nodes (8): Input yang diperlukan, Kapan digunakan, Langkah kerja, Larangan, Output yang diharapkan, SAST & AST Rules, Tujuan, Validasi

### Community 131 - "SCA Dependency Audit"
Cohesion: 0.22
Nodes (8): Input yang diperlukan, Kapan digunakan, Langkah kerja, Larangan, Output yang diharapkan, SCA Dependency Audit, Tujuan, Validasi

### Community 132 - "MetricValues"
Cohesion: 0.10
Nodes (10): CodeLanguage, Javascript, Typescript, {closure#1}(), FileMetrics, FunctionMetrics, MetricsAggregate, MetricValues (+2 more)

### Community 133 - "Systematic Debugging"
Cohesion: 0.22
Nodes (8): Input yang diperlukan, Kapan digunakan, Langkah kerja, Larangan, Output yang diharapkan, Systematic Debugging, Tujuan, Validasi

### Community 134 - "Test-Driven Development"
Cohesion: 0.22
Nodes (8): Input yang diperlukan, Kapan digunakan, Langkah kerja, Larangan, Output yang diharapkan, Test-Driven Development, Tujuan, Validasi

### Community 136 - "PHPUnit\Framework\TestCase"
Cohesion: 0.10
Nodes (5): ExampleTest, {closure#1}(), {closure#4}(), {closure#4}(), SemverVersionTest

### Community 137 - "Writing Plans"
Cohesion: 0.22
Nodes (8): Input yang diperlukan, Kapan digunakan, Langkah kerja, Larangan, Output yang diharapkan, Tujuan, Validasi, Writing Plans

### Community 138 - "2. Skenario Uji per Modul"
Cohesion: 0.22
Nodes (8): 2. Skenario Uji per Modul, 3. Perintah Pengujian (diisi saat setiap tahap selesai), 4. Definition of Done (per fitur), Audit Management, Background Processing, End-to-End (11.2, 2026-12-08), Repository Ingestion, TESTING — Strategi Pengujian

### Community 139 - "backend/README.md"
Cohesion: 0.25
Nodes (7): About Laravel, Agentic Development, Code of Conduct, Contributing, Learning Laravel, License, Security Vulnerabilities

### Community 144 - "Design System — AuditKode"
Cohesion: 0.33
Nodes (5): Bentuk & Motion, Design System — AuditKode, Pemakaian warna, Tipografi, Warna

### Community 146 - "packages"
Cohesion: 0.40
Nodes (5): integrity, resolved, version, packages, node_modules/body-parser

### Community 147 - "node_modules/fsevents"
Cohesion: 0.40
Nodes (5): integrity, optional, resolved, version, node_modules/fsevents

### Community 148 - "node_modules/jest"
Cohesion: 0.40
Nodes (5): dev, integrity, resolved, version, node_modules/jest

### Community 149 - "node_modules/jest-util"
Cohesion: 0.40
Nodes (5): dev, integrity, resolved, version, node_modules/jest-util

### Community 150 - "node_modules/ms"
Cohesion: 0.40
Nodes (5): devOptional, integrity, resolved, version, node_modules/ms

### Community 151 - "DECISIONS — Keputusan Teknis"
Cohesion: 0.40
Nodes (4): B. Usulan (menunggu persetujuan), C. Terbuka (perlu keputusan tim — tidak dikarang), D. Catatan, DECISIONS — Keputusan Teknis

### Community 152 - "node_modules/express"
Cohesion: 0.50
Nodes (4): integrity, resolved, version, node_modules/express

### Community 153 - "node_modules/qs"
Cohesion: 0.50
Nodes (4): integrity, resolved, version, node_modules/qs

### Community 154 - "node_modules/@scope/pkg"
Cohesion: 0.50
Nodes (4): integrity, resolved, version, node_modules/@scope/pkg

### Community 155 - "node_modules/@scope/pkg/node_modules/qs"
Cohesion: 0.50
Nodes (4): integrity, resolved, version, node_modules/@scope/pkg/node_modules/qs

### Community 169 - "SourceType"
Cohesion: 0.14
Nodes (6): SourceType, Git, Zip, {closure#1}(), {closure#2}(), AuditScanFactory

### Community 171 - "GitUrlValidator"
Cohesion: 0.11
Nodes (6): InvalidRepositoryUrlException, GitUrlValidator, CorsTest, GitUrlValidatorTest, TAHAP 4 — Repository Ingestion (Yuki), Keamanan (11.3, 2026-12-08)

## Knowledge Gaps
- **95 isolated node(s):** `Llm`, `StaticTemplate`, `Pending`, `Completed`, `Failed` (+90 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1042 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **59 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `TestCase` connect `TestCase` to `MetricValues`, `ProcessAuditJobTest.php`, `ProcessAuditJobTest`, `ProjectOutputValidatorTest.php`, `.now`, `GeneralRateLimitTest`, `.guestAudit`, `UsersTableTest`, `Vulnerability`, `GitRepositoryClonerTest`, `AuditScanModelTest`, `LlmFailureReason`, `ScaStageRunnerTest.php`, `SemgrepRunnerTest.php`, `AuditJsonReportTest`, `OsvClientTest`, `User`, `InteractsWithSchema`, `GoogleOAuthTest`, `GitUrlValidator`, `RealLoginAccessTest`, `ScaStageRunnerTest`, `OsvClientTest.php`, `FakeHostResolver`, `AuditStatus`, `AuditStatusManager`, `SafeZipExtractorTest.php`, `OsvClientDetailsTest`, `StageStatus`, `AuditRateLimitTest.php`, `ApiErrorFormatTest.php`, `MetricsRunnerTest`, `VulnerabilityStoreTest`, `ToolRunStatus`, `ProjectPromptBuilder`, `AuditRateLimitTest`, `StoreAuditTest`, `DependencyStoreTest`, `.validate`, `SemgrepRunnerTest`, `.create`, `ShowAuditTest`, `LlmClient`, `ProjectReportSelectorTest`, `ApiErrorFormatTest`, `AuditResultModelsTest`, `AppConfigTest`, `AuditAiReportTest`?**
  _High betweenness centrality (0.214) - this node is a cross-community bridge._
- **Are the 84 inferred relationships involving `A. Sudah Disetujui (dari master prompt)` (e.g. with `FixMatchReason` and `FixMatchStatus`) actually correct?**
  _`A. Sudah Disetujui (dari master prompt)` has 84 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Llm`, `StaticTemplate`, `Pending` to the rest of the system?**
  _95 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `ScaView.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06639839034205232 - nodes in this community are weakly interconnected._
- **Why does `A. Sudah Disetujui (dari master prompt)` connect `A. Sudah Disetujui (dari master prompt)` to `OsvFailureReason`, `UnresolvedReason`, `MetricValues`, `ScaStageRunner`, `VulnerabilitySeverity`, `ProcessAuditJobTest`, `OsvVulnerabilityRef`, `.response`, `.now`, `.read`, `.guestAudit`, `AuditScan`, `LlmFailureReason`, `OsvQuery`, `ProcessAuditJob`, `AppServiceProvider.php`, `.trim`, `DECISIONS — Keputusan Teknis`, `ProjectReportInput`, `Controller`, `FixMatchReason`, `PackageLockParser`, `GitUrlValidator`, `TestCase`, `IngestionException`, `OsvClient`, `FixedVersionMatcher`, `AuditStage`, `Illuminate\Http\Request`, `AuditController.php`, `AuditStatusManager`, `FixMatch`, `DependencyCollectorTest.php`, `OsvVulnerabilityParserTest`, `VulnerabilityStoreTest`, `ProjectPromptBuilder`, `MetricsRunner`, `ProjectReportService`, `.create`, `Closure`, `LlmClient`, `ManifestFailure`, `SemverVersion`?**
  _High betweenness centrality (0.159) - this node is a cross-community bridge._
- **Should `ProjectReportSelector.php` be split into smaller, more focused modules?**
  _Cohesion score 0.1225296442687747 - nodes in this community are weakly interconnected._
- **Why does `1. Tingkatan Pengujian` connect `ScaView.tsx` to `HistoryView.tsx`, `2. Skenario Uji per Modul`, `TestCase`, `AuditRateLimitTest.php`?**
  _High betweenness centrality (0.151) - this node is a cross-community bridge._