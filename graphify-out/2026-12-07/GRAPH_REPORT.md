# Graph Report - ai-code-audit  (2026-12-05)

## Corpus Check
- 403 files · ~137,183 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 7, .css 2, .xml 1)

## Summary
- 3495 nodes · 9076 edges · 170 communities (113 shown, 57 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 535 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4aa1cb86`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- .guestAudit
- VulnerabilityStoreTest
- ChatCompletionsLlmClientTest
- 1. Konvensi
- RemediationOutputValidatorTest
- AuditRateLimitTest.php
- .collect
- AuditStage
- ProcessAuditJob
- FixMatchReason
- Illuminate\Database\Schema\Blueprint
- 3. Detail Tabel
- PackageJsonParser
- 4. Pembagian Modul
- GitRepositoryClonerTest
- OsvClientTest
- InteractsWithSchema
- Dependency
- DependencyScope
- PRD — AI Code Security Audit Platform
- ProcessAuditJobTest.php
- Severity
- rules
- ScaStageRunnerTest.php
- PackageLockParserTest
- ProcessAuditJobTest
- ExplicitVersionsMatchTest
- frontend/package.json
- api.php
- SemgrepRunnerTest.php
- PackageLockParser
- OsvFailureReason
- AuditScan
- ApiErrorFormatTest.php
- index.tsx
- FixMatch
- mock.ts
- ScaStageRunnerTest
- EslintParser
- SastStageRunner
- RemediationPromptBuilder
- HealthCategory
- SemgrepParser
- AuditRemediationsTest.php
- RealLoginAccessTest
- OsvClientTest.php
- IngestionException
- PackageJsonParserTest
- AuditStatus
- AuditStatusManager
- AuditRemediationsTest
- OsvClientDetailsTest
- .request
- StageStatus
- ListAuditChildrenRequest
- FindingPromptInput
- Controller
- AuditRemediationController.php
- AI Code Security Audit Platform
- backend/package.json
- GoogleOAuthTest
- OsvVulnerabilityParserTest
- react
- GitUrlValidator
- SemgrepRunnerTest
- CombinedFixMatchTest
- app/page.tsx
- ScaView.tsx
- compilerOptions
- SourceType
- SafeZipExtractor
- StaticRemediationTemplatesTest
- OsvQueryResult
- .tryParse
- UnresolvedReason
- Vulnerability
- SafeZipExtractorTest
- SafeZipExtractorTest.php
- ExplicitVersionsMatchTest.php
- AiQuotaExceededException
- VulnerabilitySeverity
- A. Sudah Disetujui (dari master prompt)
- SastStageRunnerTest
- DependencyCollectorTest.php
- StoreAuditTest
- OsvVulnerabilityRef
- AuthController.php
- RepositoryIngestor.php
- metrics.mjs
- tooling/package.json
- ProcessAuditJob.php
- .parse
- AiReport.tsx
- User
- CLAUDE.md — Aturan Kerja Claude Code
- AuditForm.tsx
- AuditRateLimitTest
- GuestModeTest
- ShowAuditTest
- Repo Sandbox Safety
- MetricScope
- ManifestFailure
- DatabaseSeeder.php
- TestCase
- bootstrap/app.php
- AuditResultModelsTest
- OsvQuery
- .store
- ToolRunResult
- Illuminate\Filesystem\Filesystem
- composer.json
- scripts
- AppConfigTest
- Auth & Access Control
- package-lock-v2.json
- AI Remediation Guardrail
- AppServiceProvider.php
- Brainstorming
- Requesting Code Review
- SAST & AST Rules
- SCA Dependency Audit
- OsvClient.php
- PHPUnit\Framework\TestCase
- Systematic Debugging
- FixedVersionMatcher
- Test-Driven Development
- Writing Plans
- require-dev
- README.md
- MetricValues
- GeneralRateLimitTest
- config
- AuditScanModelTest
- app/layout.tsx
- require
- CLAUDE.md — AuditKode Frontend Engineering Guide
- Design System — AuditKode
- psr-4
- packages
- node_modules/fsevents
- node_modules/jest
- Illuminate\Http\Request
- node_modules/jest-util
- node_modules/ms
- DECISIONS — Keputusan Teknis
- node_modules/express
- node_modules/qs
- node_modules/@scope/pkg
- node_modules/@scope/pkg/node_modules/qs
- autoload-dev
- extra
- AGENTS.md
- security-pipeline-ui/SKILL.md
- SCREEN_SPECS_FASE_01.md
- postcss.config.mjs
- Closure
- RemediationOutput
- HttpLlmClient
- AI Remediation

## God Nodes (most connected - your core abstractions)
1. `AuditScan` - 178 edges
2. `TestCase` - 124 edges
3. `A. Sudah Disetujui (dari master prompt)` - 85 edges
4. `FixMatchReason` - 67 edges
5. `User` - 65 edges
6. `StageStatus` - 61 edges
7. `OsvClientTest` - 57 edges
8. `PackageLockParserTest` - 52 edges
9. `FixedVersionMatcherTest` - 50 edges
10. `ExplicitVersionsMatchTest` - 46 edges

## Surprising Connections (you probably didn't know these)
- `3.2 `audit_scans`` --references--> `HealthCategory`  [INFERRED]
  DATABASE.md → backend/app/Enums/HealthCategory.php
- `3.7 `vulnerabilities`` --references--> `VulnerabilitySeverity`  [INFERRED]
  DATABASE.md → backend/app/Enums/VulnerabilitySeverity.php
- `Input yang diperlukan` --references--> `CombinedFixResolver`  [INFERRED]
  .claude/skills/ai-remediation-guardrail/SKILL.md → backend/app/Services/Sca/CombinedFixResolver.php
- `TAHAP 8 — Authentication & Access Control` --references--> `GuestModeTest`  [INFERRED]
  IMPLEMENTATION_ROADMAP.md → backend/tests/Feature/Api/V1/GuestModeTest.php
- `Representasi `Audit`` --references--> `Audit`  [INFERRED]
  API_CONTRACT.md → frontend/src/lib/types.ts

## Import Cycles
- None detected.

## Communities (170 total, 57 thin omitted)

### Community 0 - ".guestAudit"
Cohesion: 0.07
Nodes (16): FindingTool, Eslint, Semgrep, AuditDependenciesTest, {closure#1}(), AuditFindingsTest, {closure#1}(), {closure#3}() (+8 more)

### Community 2 - "ChatCompletionsLlmClientTest"
Cohesion: 0.12
Nodes (11): LlmFailureReason, ClientError, Connection, InvalidResponse, NotConfigured, RateLimited, Refused, Timeout (+3 more)

### Community 3 - "1. Konvensi"
Cohesion: 0.14
Nodes (13): 1. Konvensi, 2.1 System, 2.2 Auth (FR-02, FR-03), 2.4 AI Remediation (FR-08, FR-04), 2.5 Reporting (FR-10), 2. Endpoint, 3. Rate Limit, API CONTRACT — Versi Awal (+5 more)

### Community 5 - "AuditRateLimitTest.php"
Cohesion: 0.07
Nodes (6): DatabaseConnectionTest, RedisConnectionTest, 1. Tingkatan Pengujian, 3. Perintah Pengujian (diisi saat setiap tahap selesai), 4. Definition of Done (per fitur), TESTING — Strategi Pengujian

### Community 6 - ".collect"
Cohesion: 0.06
Nodes (8): RepositoryFileWalker, {closure#1}(), ManifestFinder, ManifestProject, UsersTableTest, RepositoryFileWalkerTest, DependencyCollectorTest, ManifestFinderTest

### Community 7 - "AuditStage"
Cohesion: 0.08
Nodes (19): AuditStage, Sast, Sca, AuditStageRunners, StageRunner, UnavailableStageRunner, IngestedRepository, RecordingStageRunner (+11 more)

### Community 8 - "ProcessAuditJob"
Cohesion: 0.08
Nodes (22): 2.3.1 Hasil SCA: `dependencies` dan `vulnerabilities` (item 7.7), 2.3.2 Hasil SAST: `findings` dan `metrics` (item 6.7), 2.3 Audit (FR-05, FR-09), 1. Tech Stack, 2. Gambaran Arsitektur, 3. Struktur Folder, 5. Komunikasi Antarkomponen, 6. Alur Sistem Utama (ringkas) (+14 more)

### Community 9 - "FixMatchReason"
Cohesion: 0.13
Nodes (7): FixMatchReason, DetailUnavailable, InvalidVersion, NoRangeData, NotInListedRanges, UnevaluableRange, FixedVersionMatcherTest

### Community 10 - "Illuminate\Database\Schema\Blueprint"
Cohesion: 0.06
Nodes (12): {closure#1}(), {closure#1}(), {closure#1}(), {closure#1}(), {closure#1}(), {closure#1}(), {closure#1}(), {closure#1}() (+4 more)

### Community 11 - "3. Detail Tabel"
Cohesion: 0.11
Nodes (17): 1. Prinsip Desain, 2. Ringkasan Tabel, 3.10 `failed_jobs` (bawaan Laravel), 3.1 `users`, 3.2 `audit_scans`, 3.3 `scan_tool_runs`, 3.4 `scan_findings`, 3.5 `code_metrics` (+9 more)

### Community 12 - "PackageJsonParser"
Cohesion: 0.12
Nodes (5): ManifestParseException, ManifestJsonReader, PackageJsonParser, ManifestJsonReaderTest, SCA

### Community 13 - "4. Pembagian Modul"
Cohesion: 0.10
Nodes (9): 4. Pembagian Modul, AuditDependencyController, AuditVulnerabilityController, DependencyCollection, VulnerabilityCollection, AuditAccessGuard, ExactVersion, ScaCoverage (+1 more)

### Community 14 - "GitRepositoryClonerTest"
Cohesion: 0.17
Nodes (3): {closure#2}(), {closure#3}(), GitRepositoryClonerTest

### Community 16 - "InteractsWithSchema"
Cohesion: 0.11
Nodes (5): AiTablesTest, AuditScansTableTest, SastTablesTest, ScaTablesTest, InteractsWithSchema

### Community 17 - "Dependency"
Cohesion: 0.07
Nodes (9): Dependency, {closure#1}(), AiRefactoringFactory, AiUsageLogFactory, CodeMetricFactory, DependencyFactory, ScanFindingFactory, UserFactory (+1 more)

### Community 18 - "DependencyScope"
Cohesion: 0.07
Nodes (22): DependencyRelation, Direct, Transitive, DependencyScope, Development, Optional, Peer, Production (+14 more)

### Community 19 - "PRD — AI Code Security Audit Platform"
Cohesion: 0.17
Nodes (11): 1. Ringkasan Produk, 2. Target Pengguna, 3. Kebutuhan Fungsional, 4. Kebutuhan Nonfungsional, 5. Ruang Lingkup, 6. Batasan, 7. Prioritas Implementasi, 8. Kriteria Keberhasilan Produk (+3 more)

### Community 20 - "ProcessAuditJobTest.php"
Cohesion: 0.05
Nodes (9): HostResolver, ingest(), AuditWorkspaceTest, RepositoryIngestorTest, BuildsZipArchives, FakeGitBinary, FakeHostResolver, UsesTemporaryAuditStorage (+1 more)

### Community 21 - "Severity"
Cohesion: 0.08
Nodes (18): FindingCategory, BestPractice, Quality, Security, Severity, Critical, High, Info (+10 more)

### Community 22 - "rules"
Cohesion: 0.13
Nodes (15): category, cwe, owasp, pattern, pattern, pattern-either, pattern-not, rules (+7 more)

### Community 23 - "ScaStageRunnerTest.php"
Cohesion: 0.08
Nodes (23): {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}() (+15 more)

### Community 27 - "frontend/package.json"
Cohesion: 0.06
Nodes (40): config, dependencies, gsap@^3.15.1, @gsap/react@^2.1.2, lucide-react@^1.88.0, next@^16.5.0, react@^19.3.1, react-dom@^19.3.1 (+32 more)

### Community 29 - "SemgrepRunnerTest.php"
Cohesion: 0.08
Nodes (7): EslintRunner, SastToolExecutor, {closure#1}(), EslintRunnerTest, {closure#1}(), {closure#1}(), {closure#1}()

### Community 30 - "PackageLockParser"
Cohesion: 0.09
Nodes (7): ManifestType, PackageJson, PackageLockV2, PackageLockV3, PackageLockParser, ParsedLockfile, PackageLockParserNoNetworkTest

### Community 31 - "OsvFailureReason"
Cohesion: 0.11
Nodes (10): OsvFailureReason, ClientError, InvalidResponse, PaginationIncomplete, RateLimited, ServerError, TimeBudgetExhausted, Timeout (+2 more)

### Community 32 - "AuditScan"
Cohesion: 0.11
Nodes (9): {closure#1}(), AuditScan, AuditScanPolicy, CreatedAuditScan, AuditWorkspace, {closure#1}(), {closure#2}(), {closure#1}() (+1 more)

### Community 34 - "index.tsx"
Cohesion: 0.17
Nodes (21): config, AuditLoading(), AuditPage(), Error(), HistoryLoading(), HistoryPage(), NotFound(), HistoryView() (+13 more)

### Community 35 - "FixMatch"
Cohesion: 0.08
Nodes (14): FixMatchStatus, FixAvailable, NoFixRecorded, Undetermined, VersionChange, Major, Minor, Patch (+6 more)

### Community 36 - "mock.ts"
Cohesion: 0.10
Nodes (26): stageIcon, stageLabel, statusLabel, useSimulated(), Context, Session, SessionProvider(), ItemState (+18 more)

### Community 37 - "ScaStageRunnerTest"
Cohesion: 0.09
Nodes (9): AiQuota, AiQuotaReservation, {closure#1}(), {closure#2}(), {closure#3}(), {closure#1}(), {closure#1}(), AiQuotaTest (+1 more)

### Community 38 - "EslintParser"
Cohesion: 0.09
Nodes (5): SastToolException, EslintParser, {closure#2}(), SastText, EslintParserTest

### Community 39 - "SastStageRunner"
Cohesion: 0.11
Nodes (5): MetricsRunner, MetricsStore, SastResultStore, SastStageRunner, MetricsRunnerTest

### Community 40 - "RemediationPromptBuilder"
Cohesion: 0.18
Nodes (4): RemediationPrompt, {closure#1}(), RemediationPromptBuilder, RemediationPromptBuilderTest

### Community 41 - "HealthCategory"
Cohesion: 0.13
Nodes (8): HealthCategory, Fair, Good, Poor, HealthScore, HealthScoreCalculator, MetricsAggregate, HealthScoreCalculatorTest

### Community 42 - "SemgrepParser"
Cohesion: 0.11
Nodes (6): {closure#2}(), SemgrepParser, {closure#2}(), SemgrepRunner, ToolReport, SemgrepParserTest

### Community 43 - "AuditRemediationsTest.php"
Cohesion: 0.11
Nodes (16): {closure#5}(), LlmClient, LlmException, LlmResponse, UnconfiguredLlmClient, {closure#1}(), {closure#2}(), {closure#3}() (+8 more)

### Community 44 - "RealLoginAccessTest"
Cohesion: 0.16
Nodes (4): AuthMeQuotaTest, RealLoginAccessTest, SessionLogoutTest, LogsInViaGoogle

### Community 45 - "OsvClientTest.php"
Cohesion: 0.09
Nodes (15): {closure#11}(), {closure#15}(), {closure#17}(), {closure#18}(), {closure#2}(), {closure#20}(), {closure#22}(), {closure#23}() (+7 more)

### Community 46 - "IngestionException"
Cohesion: 0.19
Nodes (4): IngestionException, GitRepositoryCloner, RepositoryIngestor, TAHAP 4 — Repository Ingestion (Yuki)

### Community 48 - "AuditStatus"
Cohesion: 0.14
Nodes (16): AuditStatus, Completed, Failed, Ingesting, Partial, Queued, Scanning, InvalidAuditTransitionException (+8 more)

### Community 53 - "StageStatus"
Cohesion: 0.18
Nodes (8): StageStatus, Completed, Failed, Partial, Pending, Running, Skipped, SastScanSummaryTest

### Community 54 - "ListAuditChildrenRequest"
Cohesion: 0.11
Nodes (6): ListAuditChildrenRequest, ListAuditsRequest, ListDependenciesRequest, ListFindingsRequest, ListRemediationsRequest, ListVulnerabilitiesRequest

### Community 55 - "FindingPromptInput"
Cohesion: 0.17
Nodes (4): FindingPromptInput, RemediationOutputValidator, VulnerabilityPromptInput, Langkah kerja

### Community 56 - "Controller"
Cohesion: 0.15
Nodes (7): AuditFindingController, AuditMetricController, Controller, ListMetricsRequest, FindingCollection, MetricCollection, SastScanSummary

### Community 57 - "AuditRemediationController.php"
Cohesion: 0.12
Nodes (6): AuditRemediationController, StoreRemediationRequest, AuditCollection, RemediationCollection, SastListCollection, ScaListCollection

### Community 58 - "AI Code Security Audit Platform"
Cohesion: 0.12
Nodes (18): AI Code Security Audit Platform, Backend (setelah clone repository), Batasan yang Perlu Diketahui, Database MySQL (sekali per mesin), Project README, Dokumentasi, Environment configuration, Fitur yang Sudah Berjalan (backend) (+10 more)

### Community 59 - "backend/package.json"
Cohesion: 0.13
Nodes (20): devDependencies, concurrently@^10.0.3, laravel-vite-plugin@^3.1, tailwindcss@^4.0.0, @tailwindcss/vite@^4.0.0, vite@^8.0.0, tailwindcss, optionalDependencies (+12 more)

### Community 62 - "react"
Cohesion: 0.16
Nodes (11): AuditLayout(), messages, Page(), AuditHeader(), ExportButton(), GoogleIcon(), LoginModal(), LoginPage() (+3 more)

### Community 63 - "GitUrlValidator"
Cohesion: 0.16
Nodes (3): InvalidRepositoryUrlException, GitUrlValidator, GitUrlValidatorTest

### Community 66 - "app/page.tsx"
Cohesion: 0.17
Nodes (16): Home(), Cta(), COLORS, HeroParticles(), STOPS, IconBand(), items, Motion() (+8 more)

### Community 67 - "ScaView.tsx"
Cohesion: 0.20
Nodes (16): Page(), Page(), filterLabel, filters, SastView(), depFilters, ScaView(), StagePage() (+8 more)

### Community 68 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib (+11 more)

### Community 69 - "SourceType"
Cohesion: 0.18
Nodes (5): SourceType, Git, Zip, AuditScanCreator, AuditScanCreatorTest

### Community 74 - "UnresolvedReason"
Cohesion: 0.13
Nodes (10): UnresolvedReason, LockfileUnreadable, MissingVersion, NonRegistrySource, RangeWithoutLockfile, UnsupportedLockfile, {closure#1}(), {closure#2}() (+2 more)

### Community 75 - "Vulnerability"
Cohesion: 0.06
Nodes (19): AiSource, Llm, StaticTemplate, AiStatus, Completed, Failed, Pending, RejectedValidation (+11 more)

### Community 77 - "SafeZipExtractorTest.php"
Cohesion: 0.16
Nodes (9): {closure#10}(), {closure#2}(), {closure#3}(), {closure#4}(), {closure#5}(), {closure#6}(), {closure#7}(), {closure#8}() (+1 more)

### Community 78 - "ExplicitVersionsMatchTest.php"
Cohesion: 0.12
Nodes (4): AdvisoryAffects, {closure#10}(), {closure#11}(), {closure#7}()

### Community 79 - "AiQuotaExceededException"
Cohesion: 0.15
Nodes (4): AiQuotaExceededException, AiUpstreamException, GET /(), GET /api/v1/_test/quota-exceeded()

### Community 80 - "VulnerabilitySeverity"
Cohesion: 0.12
Nodes (7): VulnerabilitySeverity, Critical, High, Low, Medium, Unknown, OsvVulnerabilityDetail

### Community 81 - "A. Sudah Disetujui (dari master prompt)"
Cohesion: 0.14
Nodes (4): DependencyStore, OsvClient, ScaStageRunner, A. Sudah Disetujui (dari master prompt)

### Community 86 - "OsvVulnerabilityRef"
Cohesion: 0.17
Nodes (6): OsvVulnerabilityRef, VulnerabilityMatch, {closure#1}(), {closure#3}(), VulnerabilityStore, {closure#1}()

### Community 87 - "AuthController.php"
Cohesion: 0.20
Nodes (3): AuthController, GoogleUserResolver, GoogleUserResolverTest

### Community 89 - "metrics.mjs"
Cohesion: 0.15
Nodes (13): analyze(), CLOSING_KINDS, DECISION_KINDS, decisions(), FUNCTION_KINDS, functionName(), halstead(), IGNORED_KINDS (+5 more)

### Community 90 - "tooling/package.json"
Cohesion: 0.17
Nodes (14): dependencies, eslint@10.15.0, eslint-plugin-security@4.2.1, typescript@6.0.3, @typescript-eslint/parser@8.73.0, description, engines, node (+6 more)

### Community 91 - "ProcessAuditJob.php"
Cohesion: 0.17
Nodes (7): FailingProbeJob, QueueProbeJob, 2. Skenario Uji per Modul, Audit Management, Background Processing, Foundation, Reporting

### Community 93 - "AiReport.tsx"
Cohesion: 0.25
Nodes (12): AiReport(), download(), hasResults(), order, Row, rowsFor(), QuotaModal(), RemediationModal() (+4 more)

### Community 94 - "User"
Cohesion: 0.10
Nodes (4): {closure#1}(), {closure#2}(), User, AuditScanFactory

### Community 95 - "CLAUDE.md — Aturan Kerja Claude Code"
Cohesion: 0.14
Nodes (13): 10. Skills Proyek, 11. Git, 1. Perintah Pengguna, 2. Workflow Plan-First, 3. Format Laporan Akhir Fitur, 4. Struktur Folder, 5. Teknologi & Dependency, 6. Keamanan (non-negotiable) (+5 more)

### Community 96 - "AuditForm.tsx"
Cohesion: 0.27
Nodes (8): AuditForm(), FolderDrop(), SampleLabel(), DEMO_ID, GIT_HOSTS, gitUrlError(), MAX_ZIP_BYTES, zipError()

### Community 101 - "Repo Sandbox Safety"
Cohesion: 0.17
Nodes (11): Git, Input yang diperlukan, Kapan digunakan, Langkah kerja, Larangan, Output yang diharapkan, Repo Sandbox Safety, Tujuan (+3 more)

### Community 102 - "MetricScope"
Cohesion: 0.20
Nodes (4): MetricScope, File, Function, {closure#2}()

### Community 105 - "TestCase"
Cohesion: 0.06
Nodes (10): AiQuotaConcurrencyTest, {closure#1}(), {closure#3}(), HealthCheckTest, ListAuditsTest, DatabaseSchemaTest, ExampleTest, QueueConnectionTest (+2 more)

### Community 106 - "bootstrap/app.php"
Cohesion: 0.14
Nodes (5): ApiExceptionRenderer, {closure#1}(), {closure#2}(), {closure#3}(), {closure#4}()

### Community 109 - ".store"
Cohesion: 0.16
Nodes (4): AuditController, AuditResource, {closure#7}(), AuditSubmissionLimiter

### Community 110 - "ToolRunResult"
Cohesion: 0.17
Nodes (4): MetricsResult, ToolRunResult, {closure#1}(), SastResultStoreTest

### Community 111 - "Illuminate\Filesystem\Filesystem"
Cohesion: 0.12
Nodes (5): {closure#1}(), JsTsFileSelector, JsTsSelection, SastIgnoredDirectoriesTest, JsTsFileSelectorTest

### Community 112 - "composer.json"
Cohesion: 0.22
Nodes (8): description, keywords, license, minimum-stability, name, prefer-stable, $schema, type

### Community 113 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, dev, post-autoload-dump, post-create-project-cmd, post-root-package-install, post-update-cmd, pre-package-uninstall, setup (+1 more)

### Community 116 - "package-lock-v2.json"
Cohesion: 0.22
Nodes (8): dependencies, legacy-only, resolved, version, lockfileVersion, name, requires, version

### Community 117 - "AI Remediation Guardrail"
Cohesion: 0.22
Nodes (8): AI Remediation Guardrail, Aturan versi perbaikan (A-37j, A-43d, A-46d), Input yang diperlukan, Kapan digunakan, Larangan, Output yang diharapkan, Prinsip: deteksi terpisah dari rekomendasi (A-47), Tujuan

### Community 119 - "AppServiceProvider.php"
Cohesion: 0.08
Nodes (8): AppServiceProvider, {closure#2}(), {closure#3}(), {closure#6}(), DnsHostResolver, FindingNormalizer, NormalizedFindings, SnippetReader

### Community 120 - "Brainstorming"
Cohesion: 0.22
Nodes (8): Brainstorming, Input yang diperlukan, Kapan digunakan, Langkah kerja, Larangan, Output yang diharapkan, Tujuan, Validasi

### Community 121 - "Requesting Code Review"
Cohesion: 0.22
Nodes (8): Input yang diperlukan, Kapan digunakan, Langkah kerja, Larangan, Output yang diharapkan, Requesting Code Review, Tujuan, Validasi

### Community 122 - "SAST & AST Rules"
Cohesion: 0.22
Nodes (8): Input yang diperlukan, Kapan digunakan, Langkah kerja, Larangan, Output yang diharapkan, SAST & AST Rules, Tujuan, Validasi

### Community 123 - "SCA Dependency Audit"
Cohesion: 0.22
Nodes (8): Input yang diperlukan, Kapan digunakan, Langkah kerja, Larangan, Output yang diharapkan, SCA Dependency Audit, Tujuan, Validasi

### Community 124 - "OsvClient.php"
Cohesion: 0.23
Nodes (5): {closure#2}(), {closure#3}(), {closure#5}(), {closure#6}(), {closure#7}()

### Community 126 - "Systematic Debugging"
Cohesion: 0.22
Nodes (8): Input yang diperlukan, Kapan digunakan, Langkah kerja, Larangan, Output yang diharapkan, Systematic Debugging, Tujuan, Validasi

### Community 127 - "FixedVersionMatcher"
Cohesion: 0.11
Nodes (7): 2.4.1 Data acuan versi perbaikan (internal, tidak dikirim di API), CombinedFixResolver, {closure#2}(), {closure#3}(), FixedVersionMatcher, SemverVersion, {closure#4}()

### Community 128 - "Test-Driven Development"
Cohesion: 0.22
Nodes (8): Input yang diperlukan, Kapan digunakan, Langkah kerja, Larangan, Output yang diharapkan, Test-Driven Development, Tujuan, Validasi

### Community 129 - "Writing Plans"
Cohesion: 0.22
Nodes (8): Input yang diperlukan, Kapan digunakan, Langkah kerja, Larangan, Output yang diharapkan, Tujuan, Validasi, Writing Plans

### Community 130 - "require-dev"
Cohesion: 0.25
Nodes (8): require-dev, fakerphp/faker, laravel/pail, laravel/pao, laravel/pint, mockery/mockery, nunomaduro/collision, phpunit/phpunit

### Community 131 - "README.md"
Cohesion: 0.25
Nodes (7): About Laravel, Agentic Development, Code of Conduct, Contributing, Learning Laravel, License, Security Vulnerabilities

### Community 132 - "MetricValues"
Cohesion: 0.11
Nodes (10): CodeLanguage, Javascript, Typescript, FileMetrics, FunctionMetrics, MetricsParser, MetricsReport, MetricValues (+2 more)

### Community 134 - "config"
Cohesion: 0.29
Nodes (7): pestphp/pest-plugin, php-http/discovery, config, allow-plugins, optimize-autoloader, preferred-install, sort-packages

### Community 136 - "app/layout.tsx"
Cohesion: 0.33
Nodes (5): figtree, metadata, mono, RootLayout(), Navbar()

### Community 137 - "require"
Cohesion: 0.33
Nodes (6): require, laravel/framework, laravel/sanctum, laravel/socialite, laravel/tinker, php

### Community 138 - "CLAUDE.md — AuditKode Frontend Engineering Guide"
Cohesion: 0.33
Nodes (5): 1. Identitas & Konteks Produk, 2. Tech Stack & Arsitektur Kode, 3. Aturan Visual & Interaksi, 4. Batasan Produk (WAJIB), CLAUDE.md — AuditKode Frontend Engineering Guide

### Community 139 - "Design System — AuditKode"
Cohesion: 0.33
Nodes (5): Bentuk & Motion, Design System — AuditKode, Pemakaian warna, Tipografi, Warna

### Community 140 - "psr-4"
Cohesion: 0.40
Nodes (5): autoload, psr-4, App\\, Database\\Factories\\, Database\\Seeders\\

### Community 141 - "packages"
Cohesion: 0.40
Nodes (5): integrity, resolved, version, packages, node_modules/body-parser

### Community 142 - "node_modules/fsevents"
Cohesion: 0.40
Nodes (5): integrity, optional, resolved, version, node_modules/fsevents

### Community 143 - "node_modules/jest"
Cohesion: 0.40
Nodes (5): dev, integrity, resolved, version, node_modules/jest

### Community 144 - "Illuminate\Http\Request"
Cohesion: 0.13
Nodes (7): DependencyResource, FindingResource, MetricResource, RemediationResource, UserResource, VulnerabilityDetailResource, VulnerabilityResource

### Community 145 - "node_modules/jest-util"
Cohesion: 0.40
Nodes (5): dev, integrity, resolved, version, node_modules/jest-util

### Community 146 - "node_modules/ms"
Cohesion: 0.40
Nodes (5): devOptional, integrity, resolved, version, node_modules/ms

### Community 147 - "DECISIONS — Keputusan Teknis"
Cohesion: 0.40
Nodes (4): B. Usulan (menunggu persetujuan), C. Terbuka (perlu keputusan tim — tidak dikarang), D. Catatan, DECISIONS — Keputusan Teknis

### Community 148 - "node_modules/express"
Cohesion: 0.50
Nodes (4): integrity, resolved, version, node_modules/express

### Community 149 - "node_modules/qs"
Cohesion: 0.50
Nodes (4): integrity, resolved, version, node_modules/qs

### Community 150 - "node_modules/@scope/pkg"
Cohesion: 0.50
Nodes (4): integrity, resolved, version, node_modules/@scope/pkg

### Community 151 - "node_modules/@scope/pkg/node_modules/qs"
Cohesion: 0.50
Nodes (4): integrity, resolved, version, node_modules/@scope/pkg/node_modules/qs

### Community 153 - "autoload-dev"
Cohesion: 0.67
Nodes (3): autoload-dev, psr-4, Tests\\

### Community 154 - "extra"
Cohesion: 0.67
Nodes (3): extra, laravel, dont-discover

### Community 166 - "Closure"
Cohesion: 0.14
Nodes (5): NoStoreResponse, {closure#1}(), {closure#2}(), StoreAuditRequest, ValidatedGitUrl

## Knowledge Gaps
- **98 isolated node(s):** `Llm`, `StaticTemplate`, `Pending`, `Completed`, `Failed` (+93 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 965 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **57 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `TestCase` connect `TestCase` to `.guestAudit`, `VulnerabilityStoreTest`, `ChatCompletionsLlmClientTest`, `MetricValues`, `AuditRateLimitTest.php`, `GeneralRateLimitTest`, `.collect`, `AuditScanModelTest`, `RemediationOutputValidatorTest`, `GitRepositoryClonerTest`, `OsvClientTest`, `InteractsWithSchema`, `ProcessAuditJobTest.php`, `ScaStageRunnerTest.php`, `ProcessAuditJobTest`, `SemgrepRunnerTest.php`, `PackageLockParser`, `ApiErrorFormatTest.php`, `ScaStageRunnerTest`, `SastStageRunner`, `RemediationPromptBuilder`, `AuditRemediationsTest.php`, `RealLoginAccessTest`, `OsvClientTest.php`, `AuditStatus`, `AuditStatusManager`, `AuditRemediationsTest`, `OsvClientDetailsTest`, `StageStatus`, `FindingPromptInput`, `GoogleOAuthTest`, `SemgrepRunnerTest`, `SourceType`, `AI Remediation`, `StaticRemediationTemplatesTest`, `UnresolvedReason`, `Vulnerability`, `SafeZipExtractorTest`, `SafeZipExtractorTest.php`, `AiQuotaExceededException`, `SastStageRunnerTest`, `StoreAuditTest`, `AuthController.php`, `AuditRateLimitTest`, `GuestModeTest`, `ShowAuditTest`, `AuditResultModelsTest`, `OsvQuery`, `ToolRunResult`, `Illuminate\Filesystem\Filesystem`, `AppConfigTest`, `GoogleOAuthTest.php`?**
  _High betweenness centrality (0.165) - this node is a cross-community bridge._
- **Are the 84 inferred relationships involving `A. Sudah Disetujui (dari master prompt)` (e.g. with `FixMatchReason` and `FixMatchStatus`) actually correct?**
  _`A. Sudah Disetujui (dari master prompt)` has 84 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Llm`, `StaticTemplate`, `Pending` to the rest of the system?**
  _98 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `.guestAudit` be split into smaller, more focused modules?**
  _Cohesion score 0.06984126984126984 - nodes in this community are weakly interconnected._
- **Why does `A. Sudah Disetujui (dari master prompt)` connect `A. Sudah Disetujui (dari master prompt)` to `.guestAudit`, `VulnerabilityStoreTest`, `ChatCompletionsLlmClientTest`, `AuditRateLimitTest.php`, `.collect`, `AuditStage`, `ProcessAuditJob`, `FixMatchReason`, `PackageJsonParser`, `4. Pembagian Modul`, `Illuminate\Http\Request`, `DECISIONS — Keputusan Teknis`, `ProcessAuditJobTest`, `PackageLockParser`, `OsvFailureReason`, `AuditScan`, `FixMatch`, `ScaStageRunnerTest`, `Closure`, `SastStageRunner`, `RemediationPromptBuilder`, `AuditRemediationsTest.php`, `AuditStatusManager`, `AuditRemediationsTest`, `RemediationOutput`, `.request`, `FindingPromptInput`, `Controller`, `OsvVulnerabilityParserTest`, `SemgrepRunnerTest`, `HttpLlmClient`, `SourceType`, `AI Remediation`, `ExplicitVersionsMatchTest.php`, `AiQuotaExceededException`, `VulnerabilitySeverity`, `DependencyCollectorTest.php`, `OsvVulnerabilityRef`, `AuthController.php`, `User`, `ManifestFailure`, `bootstrap/app.php`, `OsvQuery`, `.store`, `FixedVersionMatcher`?**
  _High betweenness centrality (0.120) - this node is a cross-community bridge._
- **Should `ChatCompletionsLlmClientTest` be split into smaller, more focused modules?**
  _Cohesion score 0.1226890756302521 - nodes in this community are weakly interconnected._
- **Why does `2. Endpoint` connect `1. Konvensi` to `ProcessAuditJob`?**
  _High betweenness centrality (0.094) - this node is a cross-community bridge._