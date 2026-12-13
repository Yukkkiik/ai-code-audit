# PROJECT_CONTEXT.md — AuditKode (AI Code Security Audit Platform)

> Dokumen konteks hasil audit kode READ-ONLY. Dibuat 2026-12-13 dari repository pada branch `main` (HEAD `d531fd4`, 138 commit).
> Aturan bukti: setiap klaim menyebut path file. Nomor baris hanya dicantumkan bila saya melihat nomor barisnya langsung; selain itu dirujuk dengan nama kelas/method.
> Status implementasi: **(a)** terimplementasi · **(b)** parsial/stub · **(c)** hanya di rencana/dokumen · **(d)** tidak ada.
>
> **Cakupan baca (jujur):** lihat bagian 16 "Bagian yang belum dibaca". Dokumen ini TIDAK didasarkan pada pembacaan seluruh file; sebagian disimpulkan dari grep, daftar file, dan dokumen hasil uji milik repo.

---

## 1. Ringkasan Project

- **Nama:** AuditKode (repo: `ai-code-security-audit-platform`). Proyek Akhir D3 Teknik Informatika; tim 3 orang (`README.md`).
- **Tujuan:** platform web audit kualitas dan keamanan kode: **SAST** JavaScript/TypeScript (Semgrep + ESLint + metrik kode), **SCA** paket npm (OSV.dev), dan **satu rekomendasi AI per audit** (SAST + SCA digabung) untuk user login.
- **Masalah yang diselesaikan:** developer/mahasiswa perlu cara cepat melihat kerentanan kode dan dependensi tanpa menyiapkan toolchain sendiri.
- **Pengguna sasaran:** developer, DevSecOps, mahasiswa/tim engineering (`CLAUDE.md` §12).
- **Alur end-to-end (1 paragraf):** pengguna (guest atau login Google) mengunggah `.zip` ≤ 50 MB atau menempel URL Git publik (github/gitlab/bitbucket) di frontend Next.js. Frontend memanggil `POST /api/v1/audits` lewat proxy same-origin; backend Laravel memvalidasi input, memotong kuota harian (guest 2/hari per IP, user 10/hari), membuat baris `audit_scans`, lalu mendorong `ProcessAuditJob` ke antrean Redis dan membalas `202`. Worker membuat workspace sementara, mengekstrak ZIP (anti zip-slip/zip-bomb) atau `git clone --depth 1`, lalu menjalankan dua tahap independen: SAST (Semgrep + ESLint + skrip metrik Node → temuan, metrik, skor kesehatan) dan SCA (parse `package.json`/`package-lock.json` → `OSV.dev /v1/querybatch` → ambil detail `/v1/vulns/{id}` → simpan advisori). Status audit berakhir `completed`/`partial`/`failed`, workspace dihapus di `finally`. Frontend melakukan polling status (2–5 dtk), lalu memuat temuan/dependensi/advisori. User login pemilik audit dapat meminta rekomendasi AI (LLM lewat API chat-completions, divalidasi, 1 kuota) dan mengunduh laporan PDF/JSON.

---

## 2. Tech Stack & Versi

| Komponen | Teknologi | Versi (sumber) | Fungsi |
|---|---|---|---|
| Backend | PHP / Laravel | php `^8.3` (Docker: 8.4), `laravel/framework ^13.17` (`backend/composer.json`) | REST API `/api/v1` |
| Auth | Laravel Sanctum (SPA, cookie session) + Socialite | `sanctum ^4.5`, `socialite ^5.33` | Login Google, sesi cookie. **Bukan JWT** |
| PDF | barryvdh/laravel-dompdf | `^3.1` | Ekspor PDF |
| Database | MySQL | `mysql:9.4` (Docker), `DB_CONNECTION=mysql` | Penyimpanan hasil |
| Queue/cache/session | Redis (phpredis) | `redis:8-alpine` (Docker) | Antrean job, session, cache, rate limit |
| SAST | Semgrep (rules lokal) | `semgrep==1.180.0` (`backend/Dockerfile`) | 7 aturan JS/TS (`backend/tooling/semgrep/js-ts-security.yml`) |
| SAST | ESLint + eslint-plugin-security | `eslint 10.15.0`, `eslint-plugin-security 4.2.1`, `@typescript-eslint/parser 8.73.0` (`backend/tooling/package.json`) | Temuan keamanan/kualitas |
| Metrik | `tooling/metrics.mjs` + `typescript 6.0.3` | idem | CC, Halstead, LOC, MI |
| SCA | OSV.dev REST | `https://api.osv.dev` (`/v1/querybatch`, `/v1/vulns/{id}`) | Advisori npm |
| LLM | API chat-completions kompatibel OpenAI | `.env.example`: `AI_MODEL=deepseek/deepseek-v4.1-flash:free`, `AI_BASE_URL=https://api.sandbase.ai/v1` | Rekomendasi AI |
| Frontend | Next.js (App Router), React, TypeScript | `next ^16.5.0`, `react ^19.3.1`, `typescript ^5.9.3` (`frontend/package.json`) | UI |
| Styling/animasi | Tailwind CSS 4, GSAP, lucide-react | `tailwindcss ^4.3.5`, `gsap ^3.15.1`, `lucide-react ^1.88.0` | UI |
| Test backend | PHPUnit | `^12.5.12` | Unit/feature |
| Test frontend | `node --test` | `npm test` → `node --test "src/lib/*.test.ts"` | Unit lib |
| Test sistem | Python (pytest, Locust, Playwright?) | `testing/requirements.txt` — **isi tidak dibaca** | Fungsional/API/integrasi/beban/akurasi |
| Kontainer | Docker Compose | `compose.yaml`, `backend/compose.yaml`, `frontend/compose.yaml` | Demo lokal (bukan production) |
| Lint PHP | Laravel Pint | `^1.27` | Format |

Catatan: tidak ada CI (`.github/` TIDAK DITEMUKAN).

---

## 3. Struktur Repository

```
.
├── backend/                 Laravel 13 (artisan, composer.json langsung di sini)
│   ├── app/
│   │   ├── Enums/           26 enum (status, severity, alasan gagal, dll.)
│   │   ├── Exceptions/      11 exception domain + ApiExceptionRenderer
│   │   ├── Http/            Controllers/Api/V1 (9), Requests, Resources, Middleware/NoStoreResponse
│   │   ├── Jobs/            ProcessAuditJob
│   │   ├── Models/          10 model
│   │   ├── Policies/        AuditScanPolicy
│   │   ├── Providers/       AppServiceProvider (binding, rate limiter api-general)
│   │   └── Services/        Access, Ai, Audit, Auth, Ingestion, Reporting, Sast, Sca
│   ├── config/audit.php     Semua konstanta pipeline (batas, timeout, kuota)
│   ├── database/            12 migrasi, 10 factory, seeder
│   ├── routes/api.php       Seluruh endpoint
│   ├── tests/               Feature + Unit (±107 file)
│   ├── tooling/             ESLint, Semgrep rules, metrics.mjs (milik platform, tepercaya)
│   └── resources/views/reports/audit.blade.php   Template PDF
├── frontend/                Next.js (package.json langsung di sini)
│   ├── src/app/             Routes: /, /login, /history, /audits/[id], /audits/[id]/sast, /audits/[id]/sca
│   ├── src/components/      landing, audit, modals, ui
│   ├── src/lib/             api client, tipe, polling, validasi, mock (+ *.test.ts)
│   └── docs/                DESIGN_SYSTEM.md, SCREEN_SPECS_FASE_01.md
├── testing/                 Harness pengujian sistem (Python), fixture, hasil, UAT, arsip bukti
├── .claude/skills/          Skill proyek (10)
├── graphify-out/            Knowledge graph (artefak tooling, bukan produk)
└── *.md                     PRD, ARCHITECTURE, DATABASE, API_CONTRACT, FLOWS, TESTING, DECISIONS, IMPLEMENTATION_ROADMAP
```

---

## 4. Arsitektur & Alur Data

### 4.1 Diagram arsitektur

```mermaid
flowchart LR
  U[Browser] -->|same-origin /api/v1/*| N[Next.js proxy<br/>next.config.ts rewrites]
  N --> API[Laravel API<br/>php artisan serve]
  API <--> R[(Redis<br/>session, cache, rate limit, queue)]
  API <--> M[(MySQL)]
  API -->|dispatch ProcessAuditJob| R
  R --> W[Queue worker<br/>queue:work redis]
  W --> WS[Workspace sementara<br/>storage/app/private/workspaces]
  W -->|Process array args| SG[Semgrep]
  W -->|Process array args| ES[ESLint via node]
  W -->|Process array args| MT[metrics.mjs via node]
  W -->|git clone --depth 1| GH[(GitHub/GitLab/Bitbucket)]
  W -->|HTTPS querybatch + vulns| OSV[(OSV.dev)]
  API -->|POST chat/completions, sinkron| LLM[(LLM provider)]
  API -->|OAuth| G[(Google)]
```

### 4.2 Alur request utama (dengan rujukan)

| # | Langkah | File / fungsi |
|---|---|---|
| 1 | Form unggah/URL; validasi klien (ZIP ≤ 50 MB, host allowlist) | `frontend/src/components/landing/AuditForm.tsx`, `frontend/src/lib/validate.ts` |
| 2 | `POST /audits` (multipart atau JSON); CSRF cookie (`/sanctum/csrf-cookie`) | `frontend/src/lib/audit.ts::createAudit`, `lib/api.ts::apiFetch` |
| 3 | Validasi request: `source_type`, `.zip` + magic bytes `PK\x03\x04`/`PK\x05\x06`, >50 MB → 413, URL Git divalidasi (https, allowlist host, DNS publik) | `StoreAuditRequest` (`rules`, `zipSignature`, `prepareForValidation`, `after`) |
| 4 | Batas harian guest/user (lock cache + `RateLimiter`), rollback bila gagal | `AuditSubmissionLimiter::hit/release`, dipanggil di `AuditController::store` |
| 5 | Buat `audit_scans` (+ `guest_token` acak 64 hex untuk guest, hanya hash disimpan), simpan ZIP ke `uploads` | `AuditScanCreator`, `AuditWorkspace::storeUpload` |
| 6 | Dispatch `ProcessAuditJob`; balas `202`; bila dispatch gagal → `QUEUE_UNAVAILABLE` + cleanup | `AuditController::dispatchProcessing` |
| 7 | Ingesti: buat workspace `0700`, ekstrak ZIP aman atau clone Git | `RepositoryIngestor`, `SafeZipExtractor`, `GitRepositoryCloner` |
| 8 | Loop tahap `AuditStage::cases()` = SAST lalu SCA; exception per tahap → tahap `failed`, tahap lain tetap jalan | `ProcessAuditJob::handle/runStage`, `AuditStageRunners` (didaftarkan di `AppServiceProvider`) |
| 9 | SAST: seleksi file → Semgrep, ESLint, metrik → normalisasi → simpan → skor kesehatan | `SastStageRunner::run` |
| 10 | SCA: temukan manifest → parse → simpan dependensi → OSV querybatch → detail advisori → simpan | `ScaStageRunner::run` (L40) |
| 11 | Finalisasi status audit; `finally` hapus workspace + upload | `AuditStatusManager::finalize`, `AuditWorkspace::cleanup` |
| 12 | Polling status; muat findings/metrics/dependencies/vulnerabilities | `frontend/src/lib/poll.ts`, `lib/results.ts` |
| 13 | AI (login, pemilik): reservasi kuota → seleksi data → prompt → LLM → validasi → simpan | `AuditAiReportController`, `ProjectReportService::request` |
| 14 | Ekspor PDF/JSON (login, pemilik; tanpa kuota) | `AuditReportController`, `AuditPdfReport`, `AuditJsonReport` |

---

## 5. Database

Sumber: `backend/database/migrations/*` (12 file). Tidak ada migrasi tabel `sessions`/`cache`/`jobs` (semua di Redis); hanya `failed_jobs` untuk job gagal.

| Tabel | Kolom penting | Key / index |
|---|---|---|
| `users` | id, `google_id`(64, unique), name, `email`(unique), `avatar_url`(2048,null), `last_login_at`(null), timestamps | Tidak ada kolom password |
| `audit_scans` | id, `public_id` ULID unique, `user_id` FK→users (null, cascade), `guest_token_hash` char64 null, `source_type`(10), `repository_name`, `repository_url`(2048,null), `original_filename`, `source_size_bytes`, `commit_sha` char40, `status`(def `queued`), `sast_status`/`sca_status`(def `pending`), `sast_error`/`sca_error`(500), `error_code`(50), `error_message`(500), `health_score` tinyint, `health_category`(20), `queued_at/started_at/finished_at`, timestamps | idx (`user_id`,`created_at`), idx `status` |
| `scan_tool_runs` | id, `audit_scan_id` FK cascade, `tool`, `status`, files_scanned, findings_count, error_message, duration_ms, started/finished_at | unique (`audit_scan_id`,`tool`) |
| `scan_findings` | id, `audit_scan_id` FK, `tool`, `rule_id`, `category`(30), `severity`(10), `file_path`(1024), line_start/end, column_start, `code_snippet` text, `message` text, `cwe`(50), `fingerprint` char64 | unique (`audit_scan_id`,`fingerprint`), idx (`audit_scan_id`,`severity`), idx (`audit_scan_id`,`tool`) |
| `code_metrics` | id, `audit_scan_id` FK, `scope`(file/function), `language`, `file_path`, `function_name`, line_start, loc, sloc, `cyclomatic_complexity`, `halstead_volume/difficulty/effort`, `maintainability_index` | idx (`audit_scan_id`,`scope`) |
| `dependencies` | id, `audit_scan_id` FK, `ecosystem`(def `npm`), `name`(214), `version`(100,null), `declared_spec`(1024), `scope`, `relation`, `manifest_path`, `source_file_type`, `lock_path`, `version_status`, `unresolved_reason`, `osv_status`(def `not_queried`) | idx (`audit_scan_id`,`name`), idx (`audit_scan_id`,`version_status`) |
| `vulnerabilities` | id, `audit_scan_id` FK, `dependency_id` FK, `osv_id`(100), `aliases` json, `summary`(1000), `details` mediumText, `severity_label`(10), `severity_vectors` json, `affected_ranges` json, **`affected_versions` json (migrasi 2026_11_23)**, `fixed_versions` json, `reference_urls` json, `published_at`, `modified_at` | unique (`dependency_id`,`osv_id`), idx (`audit_scan_id`,`severity_label`) |
| `audit_ai_reports` | id, `audit_scan_id` FK **unique**, `requested_by_user_id` FK→users (null on delete), `source`, `provider`, `model`, `prompt_version`, `status`(def `pending`), `content` json, `coverage` json, `validation_errors` json, `latency_ms` | unique `audit_scan_id` (satu laporan per audit) |
| `ai_usage_logs` | id, `user_id` FK, `usage_date` date, `request_count`, `success_count`, `failed_count`, `fallback_count` | unique (`user_id`,`usage_date`) |
| `ai_refactorings` | id, `audit_scan_id`, `scan_finding_id`, `vulnerability_id`, `requested_by_user_id`, source, provider, model, prompt_version, status, original_code, root_cause, impact, recommendation, suggested_code, rationale, validation_errors, latency_ms | idx 3 FK. **Status (b): tabel + model ada, tidak dipakai kode runtime** (lihat bagian 9/14) |
| `failed_jobs` | bawaan Laravel | — |

**Enum yang disimpan sebagai string** (bukan enum DB): `AuditStatus` = queued, ingesting, scanning, completed, partial, failed; `StageStatus` = pending, running, completed, partial, failed, skipped; `OsvFailureReason`, `UnresolvedReason` (range_without_lockfile, non_registry_source, missing_version, unsupported_lockfile, lockfile_unreadable), `ManifestType` (package_json, package_lock_v2, package_lock_v3), `FindingCategory` (security, quality, best_practice), `AiStatus` (pending, completed, failed, rejected_validation).

```mermaid
erDiagram
  users ||--o{ audit_scans : "user_id (null=guest)"
  users ||--o{ ai_usage_logs : has
  users ||--o{ audit_ai_reports : requested_by
  audit_scans ||--o{ scan_tool_runs : has
  audit_scans ||--o{ scan_findings : has
  audit_scans ||--o{ code_metrics : has
  audit_scans ||--o{ dependencies : has
  audit_scans ||--o{ vulnerabilities : has
  dependencies ||--o{ vulnerabilities : has
  audit_scans ||--o| audit_ai_reports : "1:1"
  audit_scans ||--o{ ai_refactorings : "tidak dipakai"
```

**Perbandingan dengan `DATABASE.md`:** TIDAK DIBANDINGKAN (dokumen tidak dibaca). Roadmap menyebut `ai_refactorings`/endpoint `/remediations` "dihapus dari backend (A-54)", tetapi tabel dan model masih ada → perbedaan kode vs. rencana yang perlu dicatat.

---

## 6. API

Semua di prefix `/api/v1` (`backend/routes/api.php`). Throttle `api-general` (guest 120/menit per HMAC IP, user 300/menit per id; `AppServiceProvider::boot`) berlaku untuk semua kecuali `/health`.

| Method | Path | Controller@method | Middleware | Catatan validasi / response |
|---|---|---|---|---|
| GET | `/health` | `HealthController` | — | 200 `{data:{status,checks:{database,redis},time}}`, 503 bila degraded |
| GET | `/auth/google/redirect` | `AuthController@redirect` | throttle, EncryptCookies, StartSession | redirect ke Google |
| GET | `/auth/google/callback` | `AuthController@callback` | idem | tolak bila `email_verified` ≠ true; redirect ke `FRONTEND_URL` atau `/login?error=` |
| GET | `/auth/me` | `AuthController@me` | auth, NoStore | `UserResource` (+ `ai_quota`) |
| POST | `/auth/logout` | `AuthController@logout` | auth | 204; invalidasi session + regenerate token |
| POST | `/audits` | `AuditController@store` | throttle (+ batas harian di controller) | `StoreAuditRequest`; **202** `{data:{audit, guest_token?}}` |
| GET | `/audits` | `AuditController@index` | auth | paginasi `page`, `per_page` (default 15, maks 100); hanya audit milik user |
| GET | `/audits/{public_id}` | `AuditController@show` | — | Gate `view`: pemilik, atau guest dengan header `X-Guest-Token`; selain itu **404** |
| GET | `/audits/{id}/findings` | `AuditFindingController@index` | NoStore | `ListFindingsRequest`; 409 bila belum selesai |
| GET | `/audits/{id}/metrics` | `AuditMetricController@index` | NoStore | `ListMetricsRequest` |
| GET | `/audits/{id}/dependencies` | `AuditDependencyController@index` | NoStore | `ListDependenciesRequest` |
| GET | `/audits/{id}/vulnerabilities` | `AuditVulnerabilityController@index` | NoStore | `ListVulnerabilitiesRequest` |
| GET | `/audits/{id}/vulnerabilities/{vulnerability}` | `AuditVulnerabilityController@show` | NoStore | id numerik `^[0-9]{1,18}$`; 404 lintas audit |
| POST | `/audits/{id}/ai-report` | `AuditAiReportController@store` | auth, NoStore | **201** baru, **200** sudah ada, 409 `AI_REPORT_IN_PROGRESS`/audit belum selesai, 422 tanpa temuan, 429 `AI_QUOTA_EXCEEDED`, 502/504 upstream |
| GET | `/audits/{id}/ai-report` | `AuditAiReportController@show` | auth, NoStore | 404 bila belum `completed` |
| GET | `/audits/{id}/report.json` | `AuditReportController@json` | auth, NoStore | hanya pemilik; stream |
| GET | `/audits/{id}/report.pdf` | `AuditReportController@pdf` | auth, NoStore | hanya pemilik; `auditkode-{id}.pdf` |

**Format error standar** (`ApiExceptionRenderer`): `{ "error": { "code", "message", "details" } }`. Kode: `BAD_REQUEST, UNAUTHENTICATED, FORBIDDEN, NOT_FOUND, METHOD_NOT_ALLOWED, AUDIT_NOT_READY(409), PAYLOAD_TOO_LARGE(413), CSRF_TOKEN_MISMATCH(419), RATE_LIMITED(429), VALIDATION_FAILED(422), AI_QUOTA_EXCEEDED, AI_REPORT_IN_PROGRESS, UPSTREAM_TIMEOUT(504), UPSTREAM_ERROR(502), INTERNAL_ERROR(500)`. Pesan 500 generik (tanpa stack trace). Sukses: envelope `{ "data": ... }`.

Catatan: `routes/web.php` hanya `GET /` → view `welcome` (bawaan Laravel, tidak dipakai produk). Route `/sanctum/csrf-cookie` disediakan Sanctum.

---

## 7. Pemetaan Fitur ke Kebutuhan Fungsional

| FR | Status | File kunci | Cara implementasi |
|---|---|---|---|
| FR-01 Guest & IP rate limit (Redis) | **(a)** | `Services/Access/AuditSubmissionLimiter.php`, `config/audit.php` (`rate_limits`), `AuditScanCreator`, `AuditScanPolicy` | Kunci `audit-submit:guest:{HMAC-SHA256(ip, APP_KEY)}:{Y-m-d}`; hitung dengan `RateLimiter::hit` di dalam `Cache::lock` (5 dtk); reset 00:00 `Asia/Jakarta`; limit guest 2. IP tidak disimpan mentah. Guest mengakses hasil via `X-Guest-Token` (hash disimpan). Perbaikan BUG-02 (race) sudah ada. **Risiko:** akurasi IP bergantung `TRUSTED_PROXIES` (lihat §10). |
| FR-02 Google OAuth (Socialite) & JWT/token | **(a)** Google OAuth, **(d)** JWT | `AuthController`, `GoogleUserResolver`, `config/sanctum.php` | Socialite `google` driver; sesi **cookie session Sanctum SPA** (guard `web`), bukan JWT/Bearer. Tolak email tidak terverifikasi, batas panjang field, tolak bila email sudah dipakai `google_id` lain. |
| FR-03 Sesi & logout (HttpOnly cookie) | **(a)** | `AuthController@logout`, `config/session.php` | `http_only` default `true`, `same_site` default `lax`, `secure` dari env (default null), driver Redis, lifetime 120 mnt. Logout: `logout()`, `session()->invalidate()`, `regenerateToken()`. |
| FR-04 Kuota harian AI | **(a)** | `Services/Access/AiQuota.php`, tabel `ai_usage_logs`, `ProjectReportService` | Reservasi atomik: upsert baris harian lalu `UPDATE … WHERE request_count < limit`; sukses → `success_count++`; gagal → refund (`failed_count++`, `request_count--`). Limit 10/hari (`AUDIT_AI_QUOTA_PER_DAY`). Kuota ditampilkan di `/auth/me`. Hasil yang sudah tersimpan dipakai ulang tanpa kuota. |
| FR-05 Ingesti ZIP ≤ 50 MB / Git URL | **(a)** keduanya | `StoreAuditRequest`, `SafeZipExtractor`, `GitUrlValidator`, `GitRepositoryCloner`, `RepositoryIngestor` | Git URL **benar-benar berfungsi** (clone dangkal). Detail §8. |
| FR-06 SAST (Semgrep/ESLint/Bandit) | **(a)** Semgrep+ESLint, **(d)** Bandit | `Services/Sast/*`, `tooling/` | Hanya JS/TS (`js,jsx,mjs,cjs,ts,tsx,mts,cts`). 7 aturan Semgrep + `eslint-plugin-security` + 4 aturan inti. Tidak ada Bandit/Python (lihat §13). |
| FR-07 SCA (OSV.dev) | **(a)** | `Services/Sca/*` | Detail §8. |
| FR-08 AI Tutor & Automated Refactoring | **(b)** | `Services/Ai/*`, `ProjectReportService` | Yang ada: **satu rekomendasi per audit** (ringkasan + prioritas + langkah lanjutan), *advisory*, tanpa kode patch. **Tidak ada** "Automated Refactoring"/kode perbaikan/Diff Viewer: rekomendasi per temuan + Diff Viewer pernah dibuat lalu **dihapus** (roadmap 10.7→10.13, A-51/A-54). Tidak ada fallback engine (§9). |
| FR-09 Dashboard rapor & split-screen diff viewer | **(a)** dashboard, **(d)** diff viewer | `frontend/src/app/audits/[id]/*`, `components/audit/*` | Ringkasan, tab SAST (temuan+metrik), tab SCA (dependensi+advisori+modal), riwayat. Pencarian `diff`/`split` di `frontend/src` tidak menemukan komponen diff. |
| FR-10 Ekspor PDF/JSON | **(a)** | `Services/Reporting/*`, `components/modals/ExportButton.tsx` | PDF via dompdf (maks 100 baris per daftar), JSON lengkap. Hanya pemilik audit login. |

**Fitur di kode yang tidak ada di daftar FR:**
- Riwayat audit berpaginasi (`GET /audits`, `HistoryView.tsx`, halaman `/history`).
- Skor kesehatan SAST + kategori (`HealthScoreCalculator`) dan metrik kode CC/Halstead/MI (`MetricsRunner`, `tooling/metrics.mjs`, tabel `code_metrics`).
- Pemecahan status parsial per tahap (`partial`), `scan_tool_runs` (log per tool).
- Hitung "fix match"/versi perbaikan gabungan (`FixedVersionMatcher`, `CombinedFixResolver`, `SemverVersion`): dipakai sebagai data acuan AI; **tidak dikirim ke API** (`VulnerabilityDetailResource` komentar).
- Health endpoint, header `Cache-Control: private, no-store` untuk data privat.
- Hasil contoh (`frontend/src/lib/mock.ts`) berlabel "contoh" di UI.
- Docker Compose demo.

---

## 8. Deep Dive: Ingestion & SCA

### 8.1 Ingesti & sandbox

- **Batas ukuran:** `audit.max_repository_bytes` = 50 MiB (`config/audit.php`; env `AUDIT_MAX_REPOSITORY_BYTES`). Upload > batas → `413` di `StoreAuditRequest::prepareForValidation` (juga bila PHP menolak `UPLOAD_ERR_INI/FORM_SIZE`). Docker: `upload_max_filesize=50M`, `post_max_size=55M` (`backend/Dockerfile`). Proxy Next: `proxyClientMaxBodySize "51mb"` (`next.config.ts`).
- **Validasi ZIP:** ekstensi `.zip`, `file`, magic bytes `PK\x03\x04` atau `PK\x05\x06` (`StoreAuditRequest::zipSignature`).
- **`SafeZipExtractor`:**
  - buka `RDONLY|CHECKCONS`; arsip korup → `archiveCorrupt`.
  - `inspect()`: jumlah entri ≤ `zip.max_entries` (20000); total ukuran *deklarasi* ≤ 50 MiB; rasio deklarasi/ukuran arsip ≤ `max_compression_ratio` (100) → "indikasi zip bomb".
  - `normalizePath()`: tolak nama kosong/`\0`, path absolut `/` atau `C:`, segmen `..` → `zipSlip`; normalisasi `\`→`/`.
  - symlink entri (atribut Unix `S_IFLNK`) → `zipSlip`; entri terenkripsi → `archiveEncrypted`.
  - direktori `node_modules`, `vendor`, `.git` di kedalaman mana pun **tidak diekstrak** (`audit.ignored_directories`).
  - `writeEntry()`: tulis streaming 64 KiB/chunk, buka `xb` (tidak menimpa), hitung byte nyata dan tolak bila melebihi ukuran deklarasi entri atau total 50 MiB; `chmod 0644`.
  - `ensureDirectory()`: `realpath` direktori harus di bawah root tujuan (anti traversal via symlink direktori).
- **`AuditWorkspace`:** `workspaces/{public_id lowercase}/{source,home}` mode `0700`; upload `uploads/{id}.zip` mode `0600`; `public_id` wajib ULID (cegah path injection); `cleanup()` hapus direktori + upload, log error bila gagal. Dipanggil di `finally` `ProcessAuditJob::handle` dan di `failed()`.
- **`detectRoot()`**: bila arsip hanya berisi satu direktori (bukan symlink), root pemindaian = direktori itu.
- **Git:** `GitUrlValidator` — https saja, tanpa userinfo, port hanya 443, tanpa query/fragment, host bukan IP, host ∈ allowlist `github.com,gitlab.com,bitbucket.org`, minimal 2 segmen path, segmen `^[A-Za-z0-9][A-Za-z0-9._-]*$`, panjang ≤ 2048, **DNS wajib resolve ke IP publik** (blok privat/reserved, CGNAT, multicast, ULA, link-local, 6to4, NAT64, IPv4-mapped). `GitRepositoryCloner`: `git clone --depth 1 --no-tags --single-branch --no-recurse-submodules --template=`, hardening `core.hooksPath=/dev/null`, `core.symlinks=false`, `protocol.allow=never` + `https=always`, `http.followRedirects=false`, `transfer.fsckObjects=true`; environment dibersihkan (semua env induk di-unset kecuali `PATH`), `HOME` diarahkan ke workspace, `GIT_TERMINAL_PROMPT=0`, `GIT_CONFIG_GLOBAL=/dev/null`; timeout 120 dtk; ukuran direktori dipantau tiap 200 ms dan proses dihentikan bila > 50 MiB; `.git` dihapus sesudah clone; SHA 40 hex divalidasi.
- **Eksekusi proses:** `Illuminate\Process\Process` dengan **array argumen** (bukan shell string) dan timeout — catatan: bukan `Symfony\Process` langsung, tetapi wrapper Laravel (di atas Symfony Process).

### 8.2 Deteksi & parsing manifest

- **`ManifestFinder`** (`Services/Sca/ManifestFinder.php`): menelusuri `*.json` via `RepositoryFileWalker` (abaikan symlink, `node_modules/vendor/.git`), mengambil `package.json` (satu per direktori) dan `package-lock.json` pada direktori yang sama → `ManifestProject`. **`yarn.lock`/`pnpm-lock.yaml` tidak dicari** (fixture `FX-YARN` ada di `testing/`).
- **`ManifestJsonReader::read`** (L22): `realpath` harus di bawah root, bukan symlink, `is_file`, ukuran ≤ 5 MiB (`max_manifest_bytes`/`max_lockfile_bytes`), baca ≤ max+1 byte, `json_decode` kedalaman 64 + `JSON_THROW_ON_ERROR`.
- **`PackageLockParser::parse`** (L32): hanya **`lockfileVersion` 2 dan 3**; versi lain (termasuk 1) → `ParsedLockfile::unsupported()`. Membaca `packages`; entri `node_modules/...` jadi dependensi. `dev`→Development, `optional`→Optional, `devOptional`→Development, `peer`→Peer, lainnya Production. **Direct vs transitive:** direct bila key `node_modules/{nama}` dan nama ada di bagian `dependencies/devDependencies/optionalDependencies/peerDependencies` root (`''`) atau workspace. Versi = `ExactVersion::parse` (regex semver `x.y.z[-pre][+build]`); versi tidak pasti/`link: true`/`resolved` bukan http(s) atau bukan tarball registry (`/nama/-/bare-versi.tgz`) → `unresolved` (alasan `non_registry_source`/`missing_version`). Batas: nama 214, path 1024.
- **`PackageJsonParser::parse`**: 4 bagian (`dependencies`, `devDependencies`, `optionalDependencies`, `peerDependencies`). Spec **exact** hanya bila persis semver (mis. `1.2.3`, `=1.2.3`, `v1.2.3`); alias `npm:nama@versi` diurai ke nama asli; spec `git+`, `github:`, `file:`, `link:`, `workspace:`, `http(s)://`, `user/repo` → `non_registry_source`; sisanya (rentang `^`, `~`, `*`, tag) → `range_without_lockfile`. **Tidak menebak versi dari rentang.**
- **`DependencyCollector::collect`** (L30): per proyek, lockfile didahulukan; bila lockfile didukung → pakai hasil lockfile + deklarasi `package.json` yang belum ada di lockfile (kecuali peer). **Fallback tanpa lockfile:** hanya spec exact di `package.json` yang diperiksa; sisanya `unresolved/range_without_lockfile` (dilabeli ke UI sebagai tidak diperiksa). Lockfile versi tak didukung → `unsupported_lockfile`; lockfile gagal dibaca → `lockfile_unreadable`. Workspace anak yang dicakup lockfile induk dilewati (`isCoveredWorkspace`). Deduplikasi per (manifest, nama, versi, lock_path) dengan prioritas scope production > optional > development > peer.
- **Identitas komponen:** `ecosystem` selalu `'npm'`, `name`, `version`, plus `manifest_path`, `lock_path`, `source_file_type`. **purl: TIDAK DITEMUKAN** (grep `purl` di `backend/app` dan `backend/database` kosong). Kunci query OSV = pasangan (name, version) dengan `ecosystem: npm`.

### 8.3 Integrasi OSV.dev (`Services/Sca/OsvClient.php`)

| Aspek | Nilai / perilaku | Sumber |
|---|---|---|
| Endpoint | `POST {base}/v1/querybatch`, `GET {base}/v1/vulns/{id}` | `sendBatch` L248, `fetchVulnerabilities` L183 |
| base_url | `https://api.osv.dev`; **wajib https** kecuali `testing` | `AppServiceProvider` |
| Batch | `batch_size` 1000 (batas keras `MAX_BATCH_SIZE` 1000) | `audit.sca.osv`, L26/L63 |
| Konkurensi | **Sekuensial. Tidak memakai `Http::pool`** (`Http::...->post` per batch, `get` per advisori) | L123–130, L188–211 |
| Timeout | 15 dtk total, 5 dtk connect; dikecilkan sesuai sisa anggaran waktu | `request()` L308 |
| Retry | `max_attempts` 3; backoff `500 ms × 2^(percobaan-1)`; retry hanya untuk timeout/koneksi, 429, ≥500; 4xx lain & respons tidak valid tidak di-retry; berhenti bila backoff ≥ sisa anggaran | `execute()` L268 |
| Anggaran waktu | `max_total_seconds` 180 per audit; deadline = min(anggaran OSV, `job.timeout − job_margin(30)`) dihitung dari `started_at` | `ScaStageRunner::deadline` L154 |
| Paginasi | `next_page_token`; maks 20 putaran; token berulang → `pagination_incomplete` | L106–157 |
| Dedup | Query identik (name+version) dikirim sekali | L82–95 |
| Validasi respons | `results` harus list dengan jumlah = jumlah query; tiap entri objek; `vulns[].id` string ≤ 100, `modified` ≤ 64; token ≤ 4096; ID detail wajib cocok `^[A-Za-z0-9][A-Za-z0-9._:+-]{0,99}$`; tanpa redirect | `parse` L325, `entry` L380 |
| Kegagalan sebagian | Kegagalan per batch menandai tiap dependensi di batch itu `failed` (`osv_status`), yang lain tetap `queried`; semua gagal → tahap `failed`; sebagian gagal → tahap `partial` (audit `partial`). Detail advisori gagal → advisori disimpan tanpa detail (kolom null) dan tahap `partial` | `ScaStageRunner::run` L86–116, `VulnerabilityStore::row` |
| Caching | **Tidak ada** cache respons OSV (tidak ada `Cache::` di `OsvClient`) | — |
| Status per dependensi | `osv_status`: `not_queried` / `queried` / `failed`; dependensi tanpa versi pasti **tidak dikirim** | `ScaStageRunner` L58–68, L103–104 |

Catatan: "hasil kosong ≠ aman" dijaga lewat pesan tahap ("N dependensi tidak diperiksa karena versi tidak pasti").

### 8.4 Normalisasi advisori (`OsvVulnerabilityParser`)

- Batas: aliases 50×100 B, summary 1000 B, details 200000 B, vektor severity 10, ranges 50, events 100, fixed 100, versions 1000 (>1000 → daftar versi dibuang = `null`), references 50 (hanya `http(s)://`, ≤ 2048 B).
- **Aliases:** disimpan apa adanya (GHSA/CVE tercakup sebagai string); tidak ada pemisahan tipe terpisah.
- **Severity:** hanya dari `database_specific.severity` (CRITICAL/HIGH/MODERATE→medium/MEDIUM/LOW; lainnya `unknown`). **Skor/vektor CVSS disimpan mentah** (`severity_vectors`: type+score string) **tetapi tidak dihitung menjadi skor numerik** (tidak ada parser CVSS).
- **Affected:** hanya entri `ecosystem == npm`; ranges tipe `SEMVER`/`ECOSYSTEM`; events `introduced/fixed/last_affected/limit`; daftar `fixed` dikumpulkan.
- **Fixed version:** `FixedVersionMatcher` + `CombinedFixResolver` (maks 200 advisori per dependensi; lebih → `undetermined`) menentukan versi perbaikan gabungan. Hasil ini dipakai oleh `ProjectReportSelector` untuk prompt AI, **tidak diekspos di API** (`VulnerabilityDetailResource`).
- **Peringkat:** daftar diurut menurut `SEVERITY_ORDER` di controller (critical, high, medium, low, unknown); ringkasan AI mengurutkan advisori dengan `FIELD(severity)`.

### 8.5 Penyimpanan & response

- `DependencyStore::store`: transaksi; hapus dependensi audit lalu insert per 500 baris. `VulnerabilityStore::store`: transaksi, per 500 baris; memverifikasi dependensi milik audit. Unique `(dependency_id, osv_id)`.
- Response API: item daftar advisori **tidak** memuat `details`, vektor CVSS, rentang terdampak, versi perbaikan, referensi (`VulnerabilityResource`); `show` memuat `details` dan `reference_urls` (`VulnerabilityDetailResource`). Lihat risiko §10 poin 3.

### 8.6 Konstanta penting (`backend/config/audit.php`)

| Konstanta | Nilai |
|---|---|
| `max_repository_bytes` | 52 428 800 (50 MiB) |
| `zip.max_entries` / `max_compression_ratio` | 20000 / 100 |
| `git.clone_timeout_seconds` | 120 |
| `job.timeout_seconds` / `REDIS_QUEUE_RETRY_AFTER` | 600 / 660 |
| `sca.max_manifest_bytes`, `max_lockfile_bytes` | 5 MiB masing-masing |
| `sca.job_margin_seconds` | 30 |
| `sca.osv` | timeout 15, connect 5, attempts 3, backoff 500 ms, batch 1000, max_pages 20, max_total 180 dtk |
| `ScaStageRunner` | `DETAIL_CHUNK_SIZE` 50, `OSV_STATUS_CHUNK_SIZE` 1000 |
| `sast.max_files` / `max_file_bytes` | 2000 / 1 MiB |
| `sast.max_findings` | 5000 (severity terendah dibuang lebih dulu) |
| `sast.semgrep` | timeout total 180, per-file 10, output ≤ 20 MiB, args ≤ 12000 B |
| `sast.eslint` | timeout 180, output ≤ 20 MiB |
| `sast.metrics` | timeout 120, output ≤ 6 MiB, 50 file/chunk, 10000 baris fungsi |
| `rate_limits` | guest 2/hari, user 10/hari, AI 10/hari, guest 120/mnt, user 300/mnt, TZ `Asia/Jakarta` |

---

## 9. Modul Lain Singkat

**SAST** (`Services/Sast/*`). `SastStageRunner` memilih file JS/TS (`JsTsFileSelector`), menjalankan Semgrep (aturan lokal `tooling/semgrep`, `--metrics=off`, `--disable-nosem`, tidak memakai registry), ESLint (`--no-config-lookup --no-inline-config`, config platform) dan metrik lewat `SastToolExecutor` (Process array args, env dibersihkan, HOME sementara, timeout, batasan ukuran output, chunk argumen). Temuan dinormalisasi (`FindingNormalizer`, fingerprint, cuplikan kode ≤ 5 baris), disimpan (`SastResultStore`) bersama metrik. Skor kesehatan: 100 − penalti temuan (bobot critical 15/high 8/medium 3/low 1; maks 60) − penalti MI (0.3×(100−MI), maks 30) − penalti CC (2×(CC−5), maks 10); kategori good ≥ 80, fair ≥ 50, selainnya poor. Tahap `skipped` bila tak ada file JS/TS; `failed` bila Semgrep dan ESLint sama-sama gagal. Konfigurasi menyatakan bobot skor "usulan awal belum divalidasi".

**AI/LLM** (`Services/Ai/*`). Satu provider generik `chat_completions` (`ChatCompletionsLlmClient`, `POST {AI_BASE_URL}/chat/completions`, Bearer `AI_API_KEY`, `response_format: json_object`, `max_tokens` 4000, timeout 60 dtk default). Model dan base URL **wajib diisi di `.env`** (kosong → `UnconfiguredLlmClient`). `ProjectReportSelector` memilih data (maks 50 temuan, 50 advisori, total 60000 karakter; teks dibersihkan `PromptText::clean`), `ProjectPromptBuilder` menyusun prompt (versi `VERSION`), `ProjectOutputValidator` memvalidasi JSON terstruktur (overview ≤ 800, ringkasan ≤ 600, maks 5 prioritas, `refs` harus merujuk id temuan/osv_id nyata, maks 3 langkah lanjutan); jawaban ditolak → status `rejected_validation` dan 502, kuota dikembalikan. Panggilan **sinkron** di request HTTP (`set_time_limit(timeout+connect+30)`). **Tidak ada fallback engine:** `AiSource::StaticTemplate` ada di enum tetapi tidak dipakai; template statis pernah dibuat (merge `feat/ai-static-remediation-templates`) lalu dihapus (A-51/A-54). Kegagalan LLM = error 502/504 ke user.

**Auth & rate limiting.** Lihat FR-01–FR-04. `AuditScanPolicy::view`: milik user → hanya pemilik; milik guest → pemegang `X-Guest-Token`; semua penolakan 404 (`AuditAccessGuard`). Rekomendasi AI dan ekspor: `authorizeOwner` (guest tidak bisa; migrasi audit guest ke akun **ditunda**, roadmap 10.11 ⬜).

**Dashboard (frontend).** `AuditShell`/`AuditProvider` memuat audit & polling (`lib/poll.ts`), halaman `/audits/[id]` (Summary, severity, top findings), `/sast` (`SastView`: temuan+metrik), `/sca` (`ScaView`: dependensi, advisori, `AdvisoryModal`), `/history`. State loading/kosong/error ada (`?contoh=loading|kosong|error` untuk pratinjau, `lib/preview.ts`). Data contoh (`lib/mock.ts`) hanya untuk audit contoh berlabel `SampleLabel`.

**Ekspor.** `AuditPdfReport` (dompdf, `isRemoteEnabled=false`, `isPhpEnabled=false`, `isJavascriptEnabled=false`, `chroot` ke `resources/views/reports`, font DejaVu Sans, maks 100 baris per daftar, peringatan bila ada karakter CJK/Arab/emoji); `AuditJsonReport` (data lengkap). Template `reports/audit.blade.php` **tidak dibaca**.

---

## 10. Keamanan

**Mekanisme yang ada (terverifikasi di kode):**
- Validasi input: `StoreAuditRequest` (magic bytes, ukuran, enum), `GitUrlValidator` (anti-SSRF: allowlist host, tolak IP literal, DNS → IP publik), validasi ID (`/^[0-9]{1,18}$/D`, ULID huruf kecil — perbaikan BUG-01).
- Anti zip-slip/zip bomb/symlink/terenkripsi, batas entri, rasio kompresi, batas stream per entri.
- Git hardening (hooks off, protocol https only, no redirect, fsck, env bersih, tanpa submodule/template).
- Proses eksternal: array argumen + timeout; env diwarisi **dihapus** kecuali `PATH` (`SastToolExecutor::environment`, `GitRepositoryCloner::environment`); HOME sementara.
- Tidak menjalankan kode repo target: Semgrep memakai aturan platform; ESLint `--no-config-lookup --no-inline-config`; tidak ada `npm install` pada repo target; `tooling/` dipasang `npm ci --ignore-scripts`.
- Workspace per audit `0700`, upload `0600`, cleanup di `finally`; ID workspace = ULID tervalidasi.
- Rate limit harian (atomik, `Cache::lock`) + umum per menit; IP di-HMAC.
- Akses: Gate/Policy, penolakan = 404 (tidak membocorkan keberadaan audit).
- Cookie: HttpOnly (default), SameSite lax, sesi Redis; CSRF Sanctum (`X-XSRF-TOKEN`, retry sekali pada 419); CORS **dimatikan** (`config/cors.php` `paths: []`) karena proxy same-origin.
- Header respons data privat `Cache-Control: private, no-store`, `nosniff`. Header Next: `frame-ancestors 'none'`, `X-Frame-Options DENY`, `nosniff`, `Referrer-Policy`.
- Pesan error generik, tanpa stack trace (`ApiExceptionRenderer`).
- Output LLM: JSON terstruktur divalidasi, `refs` dicek terhadap data nyata, teks dirender sebagai teks React (tanpa HTML mentah, `AiReportView`), tidak dieksekusi.
- Secret via `.env`; `.env.example` tidak berisi secret (`AI_API_KEY=` kosong, `GOOGLE_*` kosong). **Isi `.env` tidak dibaca.**
- PDF: JS/PHP/remote dimatikan.

**Celah/risiko yang saya temukan (jujur):**
1. **Isolasi SAST terbatas.** Semgrep/ESLint/Node berjalan sebagai user worker yang sama pada host yang sama dengan DB/Redis kredensial; hanya `cwd`, env bersih, dan timeout. Tidak ada container/namespace per audit (dinyatakan "bukan sandbox penuh" di `config/audit.php`).
2. **DNS rebinding/TOCTOU pada Git:** validasi DNS dilakukan di PHP (`DnsHostResolver`), lalu `git clone` me-resolve ulang sendiri. Jendela waktu ini tidak ditutup (mis. dengan pin IP). Redirect dimatikan sehingga risiko terbatas.
3. **Kebijakan guest vs API:** `CLAUDE.md` §12 menyatakan guest tidak boleh melihat `details`/`reference_urls` advisori. Penyaringan ini **hanya di frontend** (`ScaView.tsx` `AdvisoryModal`: `wantDetail = loggedIn && …`). Di backend `AuditVulnerabilityController@show` memakai `authorize()` yang mengizinkan pemegang guest token, dan `VulnerabilityDetailResource` mengembalikan `details`+`reference_urls` tanpa cek login → **guest dapat mengambilnya lewat API langsung** (PERLU KONFIRMASI apakah kontrak mengizinkan).
4. **Akurasi IP:** `TRUSTED_PROXIES` kosong → `X-Forwarded-For` diabaikan. Di arsitektur proxy Next, backend melihat IP proxy sehingga seluruh guest bisa berbagi satu kuota 2/hari; bila diisi tanpa proxy yang menimpa header, IP bisa dipalsukan (komentar `config/audit.php`).
5. **Panggilan LLM sinkron** di request HTTP: memblokir satu worker PHP selama hingga ±`AI_TIMEOUT_SECONDS`; latensi terukur 44–151 dtk (ACC-03) lebih besar dari default `AI_TIMEOUT_SECONDS=60` di `.env.example` (nilai lokal 250 dtk menurut komentar `next.config.ts`) → perlu konfirmasi konfigurasi sebenarnya.
6. **Prompt injection:** kode/pesan temuan dikirim ke LLM; mitigasi = `PromptText::clean` + validator keluaran + tidak ada eksekusi; tidak ada pengujian khusus injeksi yang saya lihat.
7. **OSV sekuensial** + detail advisori satu-satu → audit dengan banyak advisori berisiko menghabiskan anggaran 180 dtk dan menjadi `partial`.
8. **Metrik/ESLint/Semgrep membaca file target** (parse saja); eksploitasi parser (CVE pada Semgrep/TypeScript/ESLint) tidak dimitigasi selain timeout/ukuran.
9. `SESSION_SECURE_COOKIE` default `null`; `APP_DEBUG=true` di `.env.example` (README mewajibkan false di production). `SESSION_ENCRYPT=false`.
10. Tidak ada CI, SAST/SCA atas repo ini sendiri tidak terlihat.

---

## 11. Pengujian yang Ada di Repo

| Area | Lokasi | Framework | Isi / jumlah |
|---|---|---|---|
| Backend unit+feature | `backend/tests/{Unit,Feature,Support}` | PHPUnit 12 | ±107 file; **876** metode tes terdeteksi via grep (`public function test`/`#[Test]`); laporan `testing/results/summary.md` mencatat **1218** tes (1217 lulus, 1 dilewati) — selisih kemungkinan data provider |
| Frontend unit | `frontend/src/lib/*.test.ts` | `node --test` | 58 tes (lulus menurut `summary.md`); mencakup api, audit, guest, poll, report, results, aiReport, lib |
| Tes live (kondisional) | `backend/tests/Feature/Sca/OsvLiveTest.php`, `Feature/Ai/AiLiveTest.php` | PHPUnit | memanggil layanan nyata; **isi tidak dibaca** |
| Sistem (Python) | `testing/functional`, `api`, `integration`, `load`, `accuracy`, `run` | pytest/Locust (dugaan; `requirements.txt` tidak dibaca) | rencana 130 test case |
| Rencana & hasil | `testing/01-test-plan.md`, `02-test-priorities.md`, `testing/results/*.md`, `Bab-4.2-Pengujian.md`, `Lampiran-4.2.md` | — | hasil run bersih 2026-12-10 |
| Fixture/korpus | `testing/fixtures/projects/` | — | 14 proyek: FX-CLEAN, FX-CODE (20 pola tertanam, `FX-CODE.planted.json`), FX-COMBO, FX-VULN-V2/V3, FX-LOCK-V1, FX-NOLOCK, FX-YARN, FX-MIXED (php+py+js), FX-NOJS, FX-BROKEN-PKG, FX-TRAP (config ESLint/Semgrep jebakan) |
| Bukti | `testing/arsip-sebelum-perbaikan/evidence/` (145 file, dibaca hanya daftar) | — | log, JSON, CSV Locust sebelum perbaikan BUG-01/02 |
| UAT | `testing/uat/{kuesioner-sus.md,skenario-tugas.md,hitung_sus.py,rekap.csv}` | — | `rekap.csv` **hanya berisi header (belum ada responden)** → skor SUS belum ada |

**Cara menjalankan** (`README.md`, `frontend/package.json`): `cd backend && php artisan test` (butuh MySQL `audit_app_testing` + Redis); `cd frontend && npm test`; skrip sistem di `testing/run/*.sh` (`all.sh`, `start.sh`, `phase4.sh`).

**Ringkasan hasil** (`testing/results/summary.md`, run 2026-12-10): 130 rencana → 94 PASS, 0 FAIL, 1 target tidak tercapai (ACC-01), 3 dilaporkan tanpa ambang, 1 instrumen (UAT), **31 tidak dijalankan**.
- **ACC-01:** deteksi SAST 9/20 pola = **45%** (target ≥ 80% **tidak tercapai**); 0 false positive dari 9 temuan; kategori terlewat: SQL injection, secret hardcoded, `Math.random`, SSRF, open redirect, cookie flags, prototype pollution, CORS.
- **ACC-02:** kesesuaian ID advisori dengan `POST /v1/query` OSV: 32/32 = 100% pada FX-VULN-V2/V3.
- **ACC-03:** 5 sampel AI, 4 menghasilkan jawaban; 1 ditolak validator (`missing_field:sca`, 502); 1 kesalahan hitungan; **penilai = asisten AI, bukan ahli manusia** (ditandai `[ISI MANUAL]`).
- **LOAD:** hingga 75 VU endpoint baca, 0% gagal, p95 ≤ 51 ms; **OSV dan LLM ditiru**, satu mesin, `APP_DEBUG=true`; kapasitas maksimum tidak diketahui.
- **Bug ditemukan & diperbaiki:** BUG-01 (ID huruf besar), BUG-02 (race batas harian).

---

## 12. Konfigurasi & Cara Menjalankan

**Variabel env (nama saja; sumber `backend/.env.example`, `config/audit.php`):**
- App: `APP_NAME, APP_ENV, APP_KEY, APP_DEBUG, APP_URL, APP_TIMEZONE, FRONTEND_URL, TRUSTED_PROXIES`.
- DB: `DB_CONNECTION, DB_HOST, DB_PORT, DB_DATABASE, DB_USERNAME, DB_PASSWORD`.
- Redis/queue/session/cache: `REDIS_CLIENT/HOST/PASSWORD/PORT/DB/CACHE_DB/TIMEOUT, QUEUE_CONNECTION, REDIS_QUEUE_RETRY_AFTER, SESSION_DRIVER/LIFETIME/ENCRYPT/DOMAIN, CACHE_STORE, SANCTUM_STATEFUL_DOMAINS`.
- OAuth: `GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI`.
- Audit: `AUDIT_MAX_REPOSITORY_BYTES, AUDIT_ZIP_MAX_ENTRIES, AUDIT_ZIP_MAX_COMPRESSION_RATIO, AUDIT_GIT_BINARY, AUDIT_GIT_ALLOWED_HOSTS, AUDIT_GIT_CLONE_TIMEOUT, AUDIT_JOB_TIMEOUT, AUDIT_UPLOADS_PATH, AUDIT_WORKSPACES_PATH`.
- Rate limit/kuota: `AUDIT_RATE_TIMEZONE, AUDIT_RATE_GUEST_PER_DAY, AUDIT_RATE_USER_PER_DAY, AUDIT_RATE_GUEST_PER_MINUTE, AUDIT_RATE_USER_PER_MINUTE, AUDIT_AI_QUOTA_PER_DAY`.
- SCA/OSV: `AUDIT_SCA_MAX_MANIFEST_BYTES, AUDIT_SCA_MAX_LOCKFILE_BYTES, AUDIT_SCA_JOB_MARGIN_SECONDS, AUDIT_OSV_BASE_URL, AUDIT_OSV_TIMEOUT, AUDIT_OSV_CONNECT_TIMEOUT, AUDIT_OSV_MAX_ATTEMPTS, AUDIT_OSV_BACKOFF_MS, AUDIT_OSV_BATCH_SIZE, AUDIT_OSV_MAX_PAGES, AUDIT_OSV_MAX_TOTAL_SECONDS`.
- SAST: `AUDIT_SAST_MAX_FILES, AUDIT_SAST_MAX_FILE_BYTES, AUDIT_SAST_MAX_FINDINGS, AUDIT_SAST_SNIPPET_*, AUDIT_SEMGREP_BINARY/TIMEOUT/FILE_TIMEOUT/MAX_OUTPUT_BYTES/MAX_ARGS_BYTES, AUDIT_NODE_BINARY, AUDIT_ESLINT_TIMEOUT/…, AUDIT_METRICS_*`.
- AI: `AI_PROVIDER, AI_API_KEY, AI_MODEL, AI_BASE_URL, AI_TIMEOUT_SECONDS, AI_CONNECT_TIMEOUT_SECONDS, AI_MAX_OUTPUT_TOKENS, AI_JSON_MODE, AUDIT_AI_PROMPT_MAX_*, AUDIT_AI_PROJECT_MAX_*`.
- Frontend (`frontend/.env.example`, isi tidak dibaca): `BACKEND_URL` (+ `DOCKER_BACKEND_URL` di `compose.env`).

**Prasyarat** (`README.md`): PHP 8.4 + Composer, Node `^20.19 | ^22.13 | >=24`, MySQL, Redis (wajib: session, cache, queue), Git, Semgrep. WSL tidak disebut di README (PERLU KONFIRMASI bila dipakai pengembangan).

**Langkah (tanpa Docker):**
```bash
cd backend && composer install && (cd tooling && npm ci --ignore-scripts)
cp .env.example .env && php artisan key:generate && php artisan migrate
php artisan serve            # :8000
php artisan queue:work redis # terminal terpisah (WAJIB, tanpa worker audit tidak jalan)
cd ../frontend && npm ci && cp .env.example .env.local && npm run dev   # :3000
```
**Docker (demo):** `cp backend/.env.docker.example backend/.env.docker`, isi `APP_KEY` (dari `php artisan key:generate --show` di container), lalu `docker compose up --build` → `http://localhost:3000`. Layanan: backend, worker, mysql, redis, frontend. Bukan production.

---

## 13. Audit Kesesuaian dengan Laporan TA

| Klaim | Status | Bukti |
|---|---|---|
| Kuota guest 2×/hari via IP (Redis), user 10×/hari | **Sesuai** (dengan catatan) | `config/audit.php` `guest_audits_per_day=2`, `user_audits_per_day=10`; `AuditSubmissionLimiter` (kunci per hari, reset 00:00 Asia/Jakarta). Catatan: "IP" disimpan sebagai HMAC; user dihitung per akun. Kuota **AI** user = 10/hari (terpisah dari kuota audit). Cache store `cache.limiter` — driver aktual (Redis) perlu konfirmasi (`CACHE_STORE=redis` di `.env.example`). |
| Batas upload .zip 50 MB | **Sesuai** | `max_repository_bytes`; `StoreAuditRequest` 413; Dockerfile `upload_max_filesize=50M`; klien `MAX_ZIP_BYTES`. Batas yang sama juga untuk hasil ekstraksi dan hasil clone. |
| Git URL berfungsi atau ditunda | **Sesuai: berfungsi** | `GitRepositoryCloner`, `GitUrlValidator`, uji `GitRepositoryClonerTest`, `FUN-11` (`testing/`). Terbatas pada github.com/gitlab.com/bitbucket.org, https, publik. |
| Timeout SAST | **Sesuai (nilai)** | Semgrep 180 dtk (total) / 10 dtk per file; ESLint 180; metrik 120; job 600; clone 120. |
| Interval polling frontend | **Berbeda dari asumsi tunggal** | `frontend/src/lib/poll.ts::nextDelay`: 2 dtk, naik 0,5 dtk per polling hingga 5 dtk; bila gagal jeda digandakan (maks 15 dtk); berhenti setelah 5 kegagalan berturut-turut atau 15 menit. Polling status AI: 5 dtk, maks 60 kali (`AiReportLive.tsx`). |
| SCA hanya npm (package.json + package-lock v2/v3) | **Sesuai** | `ManifestFinder` hanya dua nama berkas; `PackageLockParser` hanya `lockfileVersion` 2/3; lockfile v1 → `unsupported_lockfile` (fixture `FX-LOCK-V1`). Jejak `requirements.txt`/`composer.json`/Bandit di `backend/app`, `frontend/src`, `config`: **tidak ditemukan**; hanya ada di fixture uji (`FX-MIXED/page.php, script.py`) untuk membuktikan file non-JS diabaikan. |
| Halaman 4.1.1 Halaman Utama | **Sesuai** | `app/page.tsx`, `components/landing/*` |
| 4.1.2 Modal Login | **Sesuai** | `components/modals/LoginModal.tsx` (Google saja, "Lanjut sebagai tamu"), `LoginPage.tsx`, `app/login/page.tsx` |
| 4.1.3 Ringkasan Hasil Audit | **Sesuai** | `app/audits/[id]/page.tsx`, `Summary.tsx`, `SeverityGrid.tsx`, `TopFindings.tsx` |
| 4.1.4 Temuan SAST | **Sesuai** | `app/audits/[id]/sast/page.tsx`, `SastView.tsx` |
| 4.1.5 Dependensi | **Sesuai** | `app/audits/[id]/sca/page.tsx`, `ScaView.tsx`, `ScaSummary.tsx` |
| 4.1.6 Modal Detail Advisori | **Sesuai** | `ScaView.tsx::AdvisoryModal` (guest: ajakan login, user login: `details`+`reference_urls`) |
| 4.1.7 Komponen Rekomendasi AI | **Sesuai (berbeda dari rancangan awal)** | `AiReportLive.tsx`, `AiReportView.tsx`: rekomendasi **satu per audit**, bukan per temuan; tanpa kode perbaikan/diff |
| 4.1.8 Modal Kuota AI Habis | **Sesuai** | `components/modals/QuotaModal.tsx` |
| 4.1.9 Modal Ekspor | **Sesuai** | `components/modals/ExportButton.tsx` (PDF + JSON) |
| 4.1.10 Riwayat Audit | **Sesuai** | `app/history/page.tsx`, `HistoryView.tsx` (hanya user login) |
| Nama merek di UI | **AuditKode** | `app/layout.tsx` title, `Navbar.tsx`, `LoginModal.tsx`, `app/page.tsx`, nama berkas ekspor `auditkode-{id}`. "CodeAudit AI" dan "AUDITKODE.AI": **tidak ditemukan** di `frontend/src`, `backend/resources`, `backend/config`, `.env.example`. `APP_NAME` backend = "AI Code Security Audit Platform"; nama proyek compose = `auditkode`. Merek pada template PDF belum diperiksa. |
| LLM yang dipakai | **Berbeda dari klaim "OpenAI/Gemini/DeepSeek" bila menyebut beberapa provider** | Satu klien generik chat-completions; config contoh: model `deepseek/deepseek-v4.1-flash:free` via `https://api.sandbase.ai/v1` (ACC-03 memakai model itu). Kode tidak punya adaptor OpenAI/Gemini terpisah. **Tidak ada fallback engine** (template statis dihapus; `AiSource::StaticTemplate` tak terpakai). |

**Perbedaan lain kode vs. klaim di daftar FR/permintaan:**
1. **JWT**: tidak ada; autentikasi = cookie session Sanctum SPA.
2. **Bandit/Python**: tidak ada (SAST hanya JS/TS).
3. **Automated Refactoring/Diff Viewer (FR-08, FR-09)**: dihapus dari desain; yang ada rekomendasi per audit tanpa patch kode. Tabel `ai_refactorings` yatim.
4. **ESLint**: berjalan dengan konfigurasi platform, bukan konfigurasi repo.
5. **Http::pool/konkurensi OSV**: tidak ada (sekuensial).
6. **Klaim ekspor "diff" atau rekomendasi per temuan**: tidak ada.
7. **Migrasi audit guest ke akun**: belum ada (roadmap 10.11 ⬜); user login yang membuka audit guest tidak dapat meminta AI/ekspor.
8. **Wrapper proses**: memakai `Illuminate\Support\Facades\Process` (bukan `Symfony\Process` langsung seperti tertulis di `CLAUDE.md` §6).

---

## 14. Keterbatasan, Technical Debt, dan TODO

- **TODO/FIXME di kode:** `grep TODO|FIXME|HACK` di `backend/app`, `backend/routes`, `backend/config`, `frontend/src` → **nol hasil**. Utang teknis dicatat sebagai komentar "angka awal belum divalidasi" di `config/audit.php` (skor kesehatan, rate limit umum, batas AI) dan di dokumen (`DECISIONS.md`, tidak dibaca).
- **Fitur parsial/ditunda:** migrasi audit guest ke akun; fallback AI; kode perbaikan & diff viewer (dihapus); tabel `ai_refactorings` tak terpakai; lockfile v1/yarn/pnpm tidak didukung (disengaja); CVSS tidak dihitung numerik; tidak ada deteksi secret/SQLi/SSRF di SAST.
- **Akurasi SAST rendah:** 45% pada fixture (7 aturan Semgrep + eslint-plugin-security; `detect-object-injection` sengaja dimatikan).
- **Kualitas AI:** kesalahan hitungan lolos validator (OBS-11); jawaban LLM kadang ditolak karena `sca` hilang (OBS-12, S5 → 502); penilaian kualitas bukan oleh ahli manusia.
- **Performa/skalabilitas:** OSV sekuensial; LLM sinkron di request web; satu worker pada pengujian; kapasitas maksimum tidak diketahui; beban diuji dengan OSV/LLM ditiru.
- **Hal belum diuji (menurut `summary.md`):** 31 test case "tidak dijalankan" (mis. FUN-03/05/14, UI-04/06/07/09, API-05, INT-04/06/10), `OBS-13` (batas umum per menit memakai RateLimiter yang sama, dibuka), UAT/SUS tanpa responden, uji keamanan penetrasi tidak ada.
- **Operasional:** tidak ada CI, tidak ada konfigurasi production (Docker "bukan production"), `php artisan serve` dipakai di Docker; `failed_jobs` manual; job `tries=1` (tanpa retry otomatis).
- **Keterbatasan cakupan:** hanya JS/TS dan npm; hasil kosong ≠ aman; skor kesehatan hanya dari SAST.
- **Risiko desain:** lihat §10 (poin 1–10).

---

## 15. Daftar "PERLU KONFIRMASI"

Lihat juga bagian akhir balasan di chat.

1. Apakah `GET /audits/{id}/vulnerabilities/{id}` memang boleh mengembalikan `details`/`reference_urls` ke **guest** (API_CONTRACT?), atau penyaringan di backend memang belum dikerjakan?
2. Daftar "claim" LLM di laporan (OpenAI/Gemini/DeepSeek): model/provider mana yang resmi dipakai di laporan? Apakah "fallback engine" pernah/masih diklaim di laporan?
3. Nama merek "CodeAudit AI" dan "AUDITKODE.AI": dari versi/desain mana? Merek pada template PDF `reports/audit.blade.php` (belum dibaca).
4. Nilai `.env` aktual: `AI_TIMEOUT_SECONDS` (contoh 60 vs ±250), `TRUSTED_PROXIES`, `SESSION_SECURE_COOKIE`, `CACHE_STORE` untuk limiter di lingkungan demo/pengujian.
5. Lingkungan WSL: apakah dipakai (README tidak menyebut)? OS pengujian tercatat macOS (`testing/results/load.md`).
6. UAT/SUS: apakah data responden ada di luar repo? `testing/uat/rekap.csv` kosong.
7. `testing/requirements.txt` — apakah memakai Playwright/Selenium untuk `UI-*` (`testing/functional/test_ui.py` tidak dibaca)?
8. Perbedaan skema vs `DATABASE.md`/ERD rancangan awal (tidak dibandingkan).
9. Apakah tabel/model `ai_refactorings` akan dihapus atau dipertahankan sebagai cadangan?
10. Angka 1218 tes di `summary.md` vs 876 metode tes yang saya hitung — apakah benar dihitung dengan data provider?
11. Apakah `README`/laporan menyatakan 5 dtk atau 2–5 dtk untuk polling? (Kode: 2→5 dtk adaptif.)
12. Apakah laporan menyebut "JWT" secara eksplisit, atau cukup "token/sesi"?

---

## 16. Bagian yang belum dibaca (agar bisa dilanjutkan)

Dibaca penuh atau hampir penuh: `routes/api.php`, `config/audit.php`, `bootstrap/app.php`, `ProcessAuditJob`, seluruh `Services/Ingestion` (8 file), `Services/Sca` inti (OsvClient, PackageLockParser, PackageJsonParser, ManifestFinder, ManifestJsonReader, DependencyCollector, ScaStageRunner, ExactVersion, OsvVulnerabilityParser, VulnerabilityStore, DependencyStore, CombinedFixResolver), `Services/Sast` inti (SastStageRunner, SastToolExecutor, SemgrepRunner, EslintRunner sebagian, HealthScoreCalculator), `AuditController`, `AuthController`, `AuditAiReportController`, `AuditReportController`, `AuditVulnerabilityController@show`, `StoreAuditRequest`, `AuditSubmissionLimiter`, `AiQuota`, `AuditAccessGuard`, `AuditScanPolicy`, `AppServiceProvider`, `ApiExceptionRenderer`, `NoStoreResponse`, `HealthController`, `GoogleUserResolver`, `ProjectReportService`, `ProjectReportSelector`, `ChatCompletionsLlmClient`, `AuditPdfReport`, 12 migrasi, `backend/Dockerfile`, `backend/compose.yaml`, `compose.yaml`, `backend/.env.example`, `composer.json`, `frontend/package.json`, `next.config.ts`, `README.md` (±setengah atas), `testing/results/{summary,accuracy,load,findings}.md` (bagian awal), frontend: `lib/{api,guest,report,audit,validate,poll}.ts`, `AuditForm`, `QuotaModal`, `LoginModal`, `ExportButton`, `AiReportLive`, `AiReportView`, `GuestCta`, `layout.tsx`.

**Belum dibaca:**
- Backend: seluruh `Models/` (10), `Http/Resources/` (kecuali komentar/field `AuditResource`, `VulnerabilityDetailResource`), controller `AuditFinding/Metric/Dependency`, `Requests/List*`, `AuditStatusManager` (baca sebagian), `AuditScanCreator` (grep saja), `Services/Sast/{JsTsFileSelector, FindingNormalizer, SemgrepParser, EslintParser, MetricsRunner/Parser/Store, SastResultStore, SnippetReader}`, `tooling/metrics.mjs`, `Services/Sca/{FixedVersionMatcher, SemverVersion, AdvisoryAffects}`, `Services/Ai/Project/{PromptBuilder, OutputValidator, PromptText, ProjectReportInput}`, `Services/Reporting/{AuditJsonReport, AuditReportSummary}`, `resources/views/reports/audit.blade.php`, factory/seeder, `config/{session,sanctum,auth,cache,queue}` (hanya grep).
- Frontend: sisa komponen (`SastView`, `ScaView` kecuali grep, `Summary`, `HistoryView`, `AuditProvider`, `Session`, `Modal`, `landing/*`), `lib/{types,results,aiReport,mock}.ts`, `globals.css`, `frontend/docs/*`, semua `*.test.ts`.
- Pengujian: **isi semua file `backend/tests/**`** (hanya daftar + hitung metode), seluruh skrip Python `testing/**`, `01-test-plan.md`, `02-test-priorities.md`, `Bab-4.2-Pengujian.md`, `Lampiran-4.2.md`, `functional.md`, `api.md`, `integration.md`, `uat/*` (kecuali header), `arsip-sebelum-perbaikan/` (hanya daftar).
- Dokumen: `PRD.md`, `ARCHITECTURE.md`, `DATABASE.md`, `API_CONTRACT.md`, `FLOWS.md`, `DECISIONS.md`, `TESTING.md` (tidak dibaca; `IMPLEMENTATION_ROADMAP.md` hanya grep status).
- `.env`, `.env.*` selain `.example`: sengaja tidak dibaca. `git log` dibaca ringkas (setiap commit ke-4 dari 138).
- `php artisan route:list` tidak dijalankan (routes dibaca langsung).
