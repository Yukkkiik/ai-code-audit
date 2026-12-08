# API CONTRACT — Versi Awal

> Status dokumen: **Disetujui; diperbarui seiring implementasi.** Endpoint bertanda ✅ sudah berjalan; Frontend memanggil endpoint audit, hasil SAST/SCA, riwayat, auth, rekomendasi AI per audit, dan ekspor laporan lewat proxy same-origin. `frontend/docs/SCREEN_SPECS_FASE_01.md` merujuk dokumen ini.
> Base URL: `{BACKEND_URL}/api/v1` · Format: JSON (`Content-Type: application/json`) kecuali upload (`multipart/form-data`) dan PDF.

## 1. Konvensi

### Response sukses
```json
{ "data": { ... }, "meta": { ... } }
```
`meta` untuk pagination (`current_page`, `per_page`, `total`, `last_page`). Daftar hasil SCA (`/dependencies`, `/vulnerabilities`) menambahkan `meta.scan` (lihat §2.3.1).

### Response error (seragam)
```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Pesan yang aman dibaca pengguna.",
    "details": { "repository_url": ["URL harus menggunakan https."] }
  }
}
```
`details` bernilai `null` jika tidak ada detail tambahan (diisi error per field untuk `VALIDATION_FAILED`).
Stack trace, path server, dan pesan exception mentah **tidak pernah** dikirim ke client — termasuk saat `APP_DEBUG=true`. Semua error di `/api/*` selalu JSON, walaupun request tidak mengirim header `Accept: application/json`. (Implementasi: `backend/app/Exceptions/ApiExceptionRenderer.php`.)

### Kode error umum
| HTTP | code | Kapan |
|---|---|---|
| 400 | `BAD_REQUEST` | Request tidak dapat diproses. |
| 401 | `UNAUTHENTICATED` | Endpoint butuh login. |
| 403 | `FORBIDDEN` | Dicadangkan; saat ini **tidak dipakai** untuk akses audit (A-22b). |
| 404 | `NOT_FOUND` | Resource tidak ada, **juga** audit milik orang lain / guest token salah (tidak membocorkan keberadaan). |
| 405 | `METHOD_NOT_ALLOWED` | Method HTTP tidak didukung endpoint. |
| 409 | `AUDIT_NOT_READY` | Data diminta sebelum tahap terkait selesai. |
| 413 | `PAYLOAD_TOO_LARGE` | File > 50 MB. |
| 422 | `VALIDATION_FAILED` | Validasi input gagal. |
| 419 | `CSRF_TOKEN_MISMATCH` | Request mutasi dari origin frontend tanpa `X-XSRF-TOKEN` yang valid. |
| 429 | `RATE_LIMITED` / `AI_QUOTA_EXCEEDED` | Batas guest atau kuota AI habis. Header `Retry-After`. |
| 500 | `INTERNAL_ERROR` | Kesalahan tak terduga. |
| 502/504 | `UPSTREAM_ERROR` / `UPSTREAM_TIMEOUT` | Layanan eksternal (LLM) gagal, bila tidak ada fallback. |

### Autentikasi & akses audit
- **User terdaftar**: cookie session (Sanctum SPA, D-06). Request mutasi wajib header `X-XSRF-TOKEN`. Ini berlaku untuk semua request mutasi dari origin frontend (`SANCTUM_STATEFUL_DOMAINS`), **termasuk guest** `POST /audits`: panggil `GET /sanctum/csrf-cookie` (204, di luar prefix `/api/v1`) lebih dulu. Request tanpa origin tersebut tidak dikenai CSRF.
- **Guest**: header `X-Guest-Token: <token>` yang diterima saat membuat audit.
- Akses audit diizinkan jika: `audit.user_id == user login`, **atau** audit guest dan `sha256(X-Guest-Token) == guest_token_hash`.

### Representasi `Audit`
```json
{
  "id": "01m976f00gwbsz2awvbd20ergk",
  "source_type": "git",
  "repository_name": "owner/repo",
  "repository_url": "https://github.com/owner/repo",
  "commit_sha": "a1b2c3...",
  "status": "scanning",
  "sast": { "status": "completed", "error": null },
  "sca":  { "status": "running", "error": null },
  "health_score": null,
  "health_category": null,
  "summary": {
    "findings_by_severity": { "critical": 0, "high": 2, "medium": 5, "low": 1, "info": 0 },
    "dependencies_total": null,
    "dependencies_unresolved": null,
    "vulnerabilities_total": null
  },
  "error": null,
  "queued_at": "2026-11-14T14:00:00Z",
  "started_at": "2026-11-14T14:00:02Z",
  "finished_at": null,
  "created_at": "2026-11-14T14:00:00Z"
}
```
`summary` hanya menghitung tahap yang `completed`/`partial`; untuk tahap lain field-nya bernilai **`null`** (contoh di atas: SCA masih `running`) — tidak pernah `0`, agar tidak terbaca sebagai "tidak ada masalah". Frontend wajib membaca `sast.status` / `sca.status`.

Field yang **tidak pernah** dikirim: `id` internal (integer), `user_id`, `guest_token_hash`.

## 2. Endpoint

### 2.1 System
| Method | Path | Auth | Keterangan |
|---|---|---|---|
| GET | `/health` | – | Status aplikasi dan dependensinya. |

Response `200`:
```json
{ "data": { "status": "ok", "checks": { "database": "ok", "redis": "ok" }, "time": "2026-11-14T14:00:00Z" } }
```
Jika salah satu dependensi gagal → `503` dengan `status: "degraded"` dan check terkait `"fail"`. Detail kegagalan hanya dicatat di log server. `time` selalu UTC (ISO-8601, akhiran `Z`).

### 2.2 Auth (FR-02, FR-03)
| Method | Path | Auth | Keterangan |
|---|---|---|---|
| GET | `/auth/google/redirect` | – | Redirect 302 ke Google (parameter `state` divalidasi). |
| GET | `/auth/google/callback` | – | Callback Google → buat/perbarui user (kunci `google_id`) → session (ID diregenerasi) → redirect ke `FRONTEND_URL`. Gagal → redirect `FRONTEND_URL/login?error=oauth_failed` (state tidak cocok, pertukaran kode gagal, email belum terverifikasi, email milik akun lain). Pengguna menolak di Google (`error=access_denied`) → `?error=oauth_cancelled`. Tujuan redirect hanya dari konfigurasi. ✅ |
| GET | `/auth/me` | User | Profil user (`id`, `name`, `email`, `avatar_url`); `google_id` tidak pernah dikirim. Termasuk `ai_quota` (item 8.5). `Cache-Control: private, no-store`. Tanpa session atau session kedaluwarsa → `401 UNAUTHENTICATED`. ✅ |
| POST | `/auth/logout` | User | Invalidasi session + regenerasi CSRF token. `204`. Session dihapus dari store sehingga cookie lama ditolak. Dari origin frontend wajib `X-XSRF-TOKEN` (`419` bila tidak ada). Tanpa session → `401`. ✅ |

`GET /auth/me` → `200`:
```json
{ "data": { "id": 1, "name": "…", "email": "…", "avatar_url": "…", "ai_quota": { "limit": 10, "used": 3, "remaining": 7, "resets_on": "2026-12-01" } } }
```
`ai_quota` (item 8.5): `used` = jatah terpakai hari ini (panggilan gagal/fallback tidak dihitung, D-03), `remaining = max(0, limit − used)`, `resets_on` = tanggal reset berikutnya (00:00 `Asia/Jakarta`). Membaca `/auth/me` tidak memakai jatah. Session kedaluwarsa setelah `SESSION_LIFETIME` menit (120) tanpa aktivitas. `/auth/me` dan `/auth/logout` hanya mengenali session untuk request dari origin frontend (`SANCTUM_STATEFUL_DOMAINS`, header `Origin`/`Referer`); membuka URL-nya langsung di address bar browser menghasilkan `401`.

### 2.3 Audit (FR-05, FR-09)
| Method | Path | Auth | Keterangan |
|---|---|---|---|
| POST | `/audits` | Guest / User | Buat audit + dispatch job. Guest dikenai rate limit IP. **Dibangun di TAHAP 4** (ZIP: 4.1, Git: 4.4) di atas `AuditScanCreator`. |
| GET | `/audits` | User | Riwayat audit milik user (paginated, terbaru dulu). Query: `page` (≥1), `per_page` (1–100, default 15). Tanpa login → `401 UNAUTHENTICATED`. ✅ |
| GET | `/audits/{id}` | Pemilik | Detail + status (dipakai polling). `{id}` = ULID huruf kecil (26 karakter, mis. `01m976f00gwbsz2awvbd20ergk`). Bukan pemilik / token salah / ID tidak valid → `404 NOT_FOUND`. ✅ |
| GET | `/audits/{id}/findings` | Pemilik / Guest | Temuan SAST (paginated). Query: `severity`, `tool`, `category`, `page`, `per_page` (1–100, default 15). Lihat §2.3.2. ✅ |
| GET | `/audits/{id}/metrics` | Pemilik / Guest | Metrik kode (paginated). Query: `scope=file\|function` (default `file`), `page`, `per_page` (1–100, default 15). Lihat §2.3.2. ✅ |
| GET | `/audits/{id}/dependencies` | Pemilik / Guest | Daftar dependency (paginated). Query: `scope`, `relation`, `version_status`, `page`, `per_page` (1–100, default 15). Lihat §2.3.1. ✅ |
| GET | `/audits/{id}/vulnerabilities` | Pemilik / Guest | Daftar kerentanan (paginated), **tanpa** `details`. Query: `severity`, `page`, `per_page`. Lihat §2.3.1. ✅ |
| GET | `/audits/{id}/vulnerabilities/{vulnerabilityId}` | Pemilik / Guest | Detail satu baris kerentanan (teks lengkap, vektor CVSS, referensi; tanpa versi perbaikan, A-47). `{vulnerabilityId}` = integer. Lihat §2.3.1. ✅ |

**POST `/audits` — ZIP** (`multipart/form-data`)
| Field | Aturan |
|---|---|
| `source_type` | wajib, `zip` |
| `file` | wajib, file, ekstensi `.zip` & magic bytes `PK\x03\x04` (atau `PK\x05\x06` untuk arsip kosong), ≤ `AUDIT_MAX_REPOSITORY_BYTES` (50 MB) |

**POST `/audits` — Git** (`application/json`)
| Field | Aturan |
|---|---|
| `source_type` | wajib, `git` |
| `repository_url` | wajib, `https://`, ≤ 2048 karakter, tanpa userinfo (`user:pass@`), tanpa port selain 443, tanpa query/fragment, host ada di allowlist `AUDIT_GIT_ALLOWED_HOSTS` (default `github.com`, `gitlab.com`, `bitbucket.org`), bukan IP literal, path ≥ 2 segmen aman, dan **seluruh IP hasil DNS publik** (anti-SSRF) |

Response `202 Accepted`:
```json
{ "data": { "audit": { "id": "01m976f0…", "status": "queued", "…": "…" }, "guest_token": "only-returned-once-for-guest" } }
```
`guest_token` hanya ada untuk guest dan hanya dikirim sekali.

Error saat request: `422 VALIDATION_FAILED` dengan `details.file` / `details.repository_url` berisi alasan (mis. "Berkas bukan arsip ZIP yang valid.", "Host evil.example.com tidak didukung..."), `413 PAYLOAD_TOO_LARGE` (termasuk berkas yang ditolak batas `upload_max_filesize`/`post_max_size` PHP), dan `429 RATE_LIMITED` (dibangun di TAHAP 8). Revisi 2026-11-15: kode `INVALID_ARCHIVE` / `INVALID_REPOSITORY_URL` di level request diganti `VALIDATION_FAILED` + `details` agar semua error input memakai satu format per field.

Status implementasi: endpoint aktif. Audit dibuat berstatus `queued`, lalu `ProcessAuditJob` (payload hanya ID audit) di-dispatch ke antrean Redis dan diproses worker. Tahap SAST (TAHAP 6) dan SCA (TAHAP 7) dijalankan engine asli; status dan pesan tiap tahap ada di `sast`/`sca` pada representasi audit.

#### 2.3.1 Hasil SCA: `dependencies` dan `vulnerabilities` (item 7.7)

**Akses.** Pemilik (`audit.user_id`) atau guest dengan `X-Guest-Token` (hanya header; token di query string tidak diterima). Semua penolakan → `404 NOT_FOUND`, dan dicek **sebelum** validasi query sehingga filter salah tidak membedakan audit yang ada dari yang tidak. Audit yang masih berjalan (`queued`/`ingesting`/`scanning`) dengan `sca.status` `pending`/`running` → `409 AUDIT_NOT_READY`. Audit yang sudah berakhir tetapi `sca.status` masih `pending`/`running` (job mati) → `200` dengan `meta.scan.message` "Pemeriksaan SCA tidak selesai…" dan `note` `null`. Semua respons (termasuk error) membawa `Cache-Control: private, no-store` dan `X-Content-Type-Options: nosniff`.

**Paginasi.** `page` ≥ 1, `per_page` 1–100 (default 15); halaman melewati akhir → `data: []`. Nilai filter di luar enum → `422 VALIDATION_FAILED`.

**`GET /audits/{id}/dependencies`** — urut `name`, lalu `id`:
```json
{ "data": [ { "id": 12, "name": "lodash", "version": "4.17.15", "declared_spec": "^4.17.0", "scope": "production", "relation": "direct",
              "manifest_path": "package-lock.json", "source_file_type": "package_lock_v3", "lock_path": "node_modules/lodash",
              "version_status": "exact", "unresolved_reason": null, "osv_status": "queried", "vulnerabilities_count": 3 } ],
  "meta": { "current_page": 1, "per_page": 15, "total": 1, "last_page": 1, "scan": { … } } }
```
`vulnerabilities_count` bernilai angka **hanya** bila `osv_status=queried`; selain itu `null` (tidak pernah `0`), agar dependensi yang tidak diperiksa tidak terbaca "tanpa kerentanan".

**`GET /audits/{id}/vulnerabilities`** — urut: `critical`, `high`, `unknown`, `medium`, `low`, lalu `osv_id`, `id`:
```json
{ "data": [ { "id": 45, "osv_id": "GHSA-35jh-r3h4-6jhm", "aliases": ["CVE-2021-23337"], "summary": "…", "severity": "high", "detail_available": true,
              "dependency": { "id": 12, "name": "lodash", "version": "4.17.15", "scope": "production", "relation": "direct" },
              "published_at": "2021-05-06T16:05:51Z", "modified_at": "2026-10-17T02:55:38Z" } ],
  "meta": { "current_page": 1, "per_page": 15, "total": 1, "last_page": 1, "scan": { … } } }
```
- **Satu baris = pasangan (dependency, advisori).** Advisori yang sama dapat muncul beberapa kali (satu per dependency yang terdampak); `id` adalah id baris, bukan id advisori.
- `severity`: `critical|high|medium|low|unknown`. `unknown` berarti severity tidak dapat diturunkan **atau** detail advisori tidak berhasil diambil (`detail_available: false`); tidak pernah ditampilkan sebagai `low`, dan diurutkan sebelum `medium`. Filter `severity=unknown` mencakup keduanya. Skor CVSS tidak dihitung (hanya vektor mentah di detail).
- Daftar **tidak** memuat `details`, `severity_vectors`, `affected_ranges`, versi perbaikan, maupun `reference_urls`. Untuk baris dengan `detail_available: false`, `summary` dan `aliases` bernilai `null`.

**`GET /audits/{id}/vulnerabilities/{vulnerabilityId}`** — semua field item daftar ditambah `details`, `severity_vectors`, `reference_urls` (hanya `http(s)`), dan `dependency` lengkap (`declared_spec`, `manifest_path`, `source_file_type`, `lock_path`, `version_status`, `unresolved_reason`, `osv_status`). Baris dicari dengan `audit_scan_id` audit pada URL; id milik audit lain, tidak ada, atau bukan angka → `404`.
- **Tanpa versi perbaikan (A-47, item 9.7):** `affected_ranges`, `affected_versions`, `osv_fixed_versions`, `fix_match`, dan `combined_fix` tidak dikirim kepada siapa pun (guest maupun pemilik). Kolomnya tetap tersimpan dan dipakai sebagai data acuan AI remediation (§2.4.1). Versi perbaikan hanya muncul lewat `POST /audits/{id}/remediations` (khusus user login).
- `details` dikirim apa adanya dari OSV dan kadang masih menyebut versi perbaikan (data publik, tidak disensor).


**`meta.scan`** (pada kedua daftar):
```json
"scan": { "status": "partial", "message": "…isi sca_error atau penjelasan…",
          "coverage": { "dependencies_total": 12, "checked": 9, "check_failed": 1, "not_checked": 2, "unresolved": 2,
                        "advisories": 4, "advisories_without_detail": 1 },
          "note": "…atau null" }
```
- `coverage` dihitung untuk **seluruh audit**, bukan halaman atau filter. `dependencies_total = checked + check_failed + not_checked`; `unresolved` adalah bagian dari `not_checked`.
- `note` disusun dari hitungan. Daftar kerentanan dengan 0 advisori: "Tidak ditemukan advisori pada OSV.dev untuk N dependensi yang diperiksa; ini bukan jaminan bebas kerentanan." (atau "Tidak ada dependensi yang diperiksa ke OSV.dev; …" bila N = 0). Bila ada advisori, `note` hanya menyebut cakupan tidak lengkap ("Cakupan pemeriksaan tidak lengkap: …"). Teks tidak pernah memakai kata "aman" atau "bersih".

**Keamanan klien.** `summary`, `details`, dan teks advisori lain berasal dari OSV dan **wajib di-escape** saat ditampilkan; API mengirimnya sebagai data JSON apa adanya. Teks advisori tidak boleh diperlakukan sebagai instruksi oleh AI. Matriks akses harus diuji ulang dengan login sungguhan setelah Tahap 8, dan rate limit guest (8.4) harus mencakup endpoint ini.

#### 2.3.2 Hasil SAST: `findings` dan `metrics` (item 6.7)

**Akses & kesiapan.** Sama dengan §2.3.1: pemilik atau guest dengan header `X-Guest-Token` (token di query string tidak diterima); semua penolakan → `404 NOT_FOUND`, dicek **sebelum** validasi query. Audit yang masih berjalan (`queued`/`ingesting`/`scanning`) dengan `sast.status` `pending`/`running` → `409 AUDIT_NOT_READY` (tahap SCA tidak memengaruhi). Audit yang sudah berakhir tetapi `sast.status` masih `pending`/`running` → `200` dengan `meta.scan.message` "Pemeriksaan SAST tidak selesai…" dan `note` `null`. Semua respons (termasuk error) membawa `Cache-Control: private, no-store` dan `X-Content-Type-Options: nosniff`.

**`GET /audits/{id}/findings`** — query `severity` (`critical|high|medium|low|info`), `tool` (`semgrep|eslint`), `category` (`security|quality|best_practice`), `page`, `per_page`; nilai di luar enum → `422 VALIDATION_FAILED`. Urut: severity (critical → info), `file_path`, `line_start`, `id`.
```json
{ "data": [ { "id": 7, "tool": "semgrep", "rule_id": "js-eval-injection", "category": "security", "severity": "high",
              "file_path": "src/a.js", "line_start": 4, "line_end": 4, "column_start": 3,
              "code_snippet": "eval(userInput);", "message": "…", "cwe": "CWE-95" } ],
  "meta": { "current_page": 1, "per_page": 15, "total": 1, "last_page": 1, "scan": { … } } }
```
`fingerprint`, `audit_scan_id`, dan timestamp internal tidak dikirim. `file_path` relatif terhadap root repositori.

**`GET /audits/{id}/metrics`** — query `scope` (`file|function`, default `file`), `page`, `per_page`. Urut `file`: `file_path`, `id`; `function`: `cyclomatic_complexity` turun, `file_path`, `line_start`, `id`. Item: `scope`, `language`, `file_path`, `function_name`, `line_start`, `loc`, `sloc`, `cyclomatic_complexity`, `halstead_volume`, `halstead_difficulty`, `halstead_effort`, `maintainability_index`. Nilai desimal Halstead dan MI dikirim sebagai **string dua desimal** (mis. `"850.25"`); MI `null` untuk file tanpa kode. Hanya fungsi dengan kompleksitas tertinggi (hingga batas penyimpanan, `AUDIT_METRICS_MAX_FUNCTION_ROWS`) yang tersimpan.

**`meta.scan`** (pada kedua daftar):
```json
"scan": { "status": "partial", "message": "…isi sast_error…", "health_score": 72, "health_category": "fair",
          "tools": [ { "tool": "eslint", "status": "failed", "files_scanned": null, "findings_count": null, "error_message": "…" },
                     { "tool": "semgrep", "status": "completed", "files_scanned": 14, "findings_count": 3, "error_message": null } ],
          "note": "Semgrep: 3 temuan. ESLint: tidak selesai. Pemeriksaan tidak lengkap; lihat message." }
```
- `health_score`/`health_category` sama dengan representasi audit; `null` bila tidak dihitung.
- `tools` urut nama tool. `files_scanned`/`findings_count` bernilai angka **hanya** untuk tool `completed`; selain itu `null` (tidak pernah `0`). **`tools` dapat kosong**: saat tahap `skipped` atau `failed` engine tidak menyimpan `scan_tool_runs`, dan run metrik tidak pernah tercatat di sana. Jangan menyimpulkan apa pun dari `tools` kosong; baca `status`, `message`, dan `note`.
- `note` disusun dari data tersimpan (status tahap, status/jumlah tool, jumlah baris seluruh audit — bukan hasil filter/halaman) dan tidak pernah memakai kata "aman" atau "bersih". `skipped`: "Tidak ada file JavaScript/TypeScript yang dianalisis; tidak ada hasil SAST." `failed`: "Analisis SAST gagal; … Ini bukan berarti kode bebas masalah. Lihat message." `completed`/`partial` pada `/findings`: jumlah temuan per tool, tool yang tidak `completed` atau tidak tercatat ditulis "tidak selesai", `partial` menambahkan "Pemeriksaan tidak lengkap; lihat message.", dan total 0 temuan menambahkan "bukan jaminan bebas kerentanan". `/metrics`: bila tidak ada satu pun baris metrik tersimpan → "Tidak ada metrik kode yang tersimpan; ini bukan indikasi kompleksitas rendah. Lihat message."; `scope=function` selalu menambahkan bahwa hanya fungsi berkompleksitas tertinggi yang disimpan.
- Detail ketidaklengkapan (file dilewati, temuan dipotong, metrik gagal) ada di `message` (`sast_error`), bukan di-parse ke `note`.

**Keamanan klien.** `message`, `code_snippet`, dan `rule_id` berasal dari tool atas repositori target (data tidak tepercaya): dikirim apa adanya sebagai JSON dan **wajib di-escape** saat ditampilkan; tidak boleh diperlakukan sebagai instruksi oleh AI (Tahap 9). Rate limit guest (8.4) harus mencakup kedua endpoint ini, dan matriks akses diuji ulang dengan login sungguhan di Tahap 8.

Kegagalan saat job (mis. ZIP Slip terdeteksi, repo tidak ditemukan, melebihi 50 MB setelah ekstraksi) **tidak** dikembalikan sebagai HTTP error; tercatat di `audit.status = failed` + `error.code`:
`ZIP_SLIP_DETECTED` (path traversal / path absolut / symlink), `ARCHIVE_TOO_LARGE` (ukuran, jumlah entri, rasio kompresi), `ARCHIVE_CORRUPT`, `ARCHIVE_ENCRYPTED`, `INVALID_REPOSITORY_URL` (URL tidak lolos validasi ulang saat job), `REPOSITORY_NOT_FOUND`, `REPOSITORY_TOO_LARGE`, `CLONE_TIMEOUT`, `INGESTION_FAILED`. Didefinisikan di `backend/app/Exceptions/IngestionException.php`. Kode level pemrosesan: `JOB_TIMEOUT`, `PROCESSING_FAILED` (`ProcessAuditJob::failed()`), dan `QUEUE_UNAVAILABLE` (job tidak dapat dikirim ke antrean).

### 2.4 AI Remediation (FR-08, FR-04)
| Method | Path | Auth | Keterangan |
|---|---|---|---|
| POST | `/audits/{id}/remediations` | User (pemilik) | Minta penjelasan & saran. Mengurangi kuota. Guest tidak boleh memakai AI (D-04) → `401 UNAUTHENTICATED`. ✅ |
| GET | `/audits/{id}/remediations` | User (pemilik) | Daftar remediation pada audit, terbaru dulu, paginated (`page` ≥1, `per_page` 1–100, default 15; `meta` tanpa `links`). Item sama dengan respons `POST`. ✅ |
| GET | `/audits/{id}/remediations/{remediationId}` | User (pemilik) | Detail (untuk Diff Viewer). `{remediationId}` = integer; milik audit lain / tidak ada → `404`. ✅ |

Akses (A-49): ketiga endpoint di balik login dan hanya untuk audit **milik akun** user. Audit user lain atau audit guest (walaupun `X-Guest-Token` dikirim) → `404 NOT_FOUND`, diperiksa sebelum validasi body. Semua respons `Cache-Control: no-store, private`.

Request:
```json
{ "finding_id": 123 }
```
atau
```json
{ "vulnerability_id": 45 }
```
(tepat salah satu; target harus milik audit yang sama). Body kosong, dua target sekaligus, ID bukan integer, atau target milik audit lain → `422 VALIDATION_FAILED` (+ `details`).

Response `201` (mode sinkron, D-11 disetujui):
```json
{
  "data": {
    "id": 9,
    "source": "llm",
    "status": "completed",
    "target": { "type": "finding", "id": 123 },
    "original_code": "…",
    "suggested_code": "…",
    "root_cause": "…",
    "impact": "…",
    "recommendation": "…",
    "rationale": "…",
    "advisory_notice": "Saran ini bersifat advisory dan wajib ditinjau developer sebelum diterapkan.",
    "provider": "configured-provider",
    "model": "configured-model",
    "created_at": "…"
  }
}
```
Jika LLM gagal dan template tersedia → `201` dengan `source: "static_template"`. Jika LLM gagal dan tidak ada template → `502 UPSTREAM_ERROR` / `504 UPSTREAM_TIMEOUT` (dicatat sebagai `failed_count`, kuota dikembalikan — D-03). Fallback `static_template` juga mengembalikan kuota (dicatat `fallback_count`); kuota hanya terpakai bila LLM berhasil.

| Keadaan | `source` / `status` tersimpan | HTTP |
|---|---|---|
| Jawaban LLM lolos validasi | `llm` / `completed` | `201` |
| LLM gagal (termasuk belum dikonfigurasi) atau jawaban ditolak validator, template ada | `static_template` / `completed` (`provider`, `model` = `null`; `suggested_code` = `null`) | `201` |
| LLM timeout, tanpa template | `llm` / `failed` | `504 UPSTREAM_TIMEOUT` |
| LLM gagal selain timeout, tanpa template | `llm` / `failed` | `502 UPSTREAM_ERROR` |
| Jawaban ditolak validator, tanpa template | `llm` / `rejected_validation` | `502 UPSTREAM_ERROR` |
| Kuota habis | – (tidak ada baris, LLM tidak dipanggil) | `429 AI_QUOTA_EXCEEDED` + `Retry-After` |

Template hanya tidak ada untuk temuan SAST dengan rule di luar konfigurasi platform; kerentanan SCA selalu punya template (A-48). Pesan error tidak memuat teks dari penyedia. Setiap `POST` membuat baris baru dan memakai kuota, termasuk untuk target yang sama. Untuk kerentanan, versi perbaikan yang dikirim ke AI sebagai acuan adalah `combined_fix` yang dihitung dari database (A-47c).

#### 2.4.0 Rekomendasi AI per audit (A-51, item 10.12)

Menggantikan rekomendasi per target di atas (`/remediations`): satu rekomendasi gabungan SAST + SCA untuk satu audit, **1 kuota** (D-03). Endpoint per target tetap ada sementara sampai frontend berpindah (10.13), lalu dihapus.

| Method | Path | Auth | Keterangan |
|---|---|---|---|
| POST | `/audits/{id}/ai-report` | User (pemilik) | Membuat rekomendasi. `201` baru (memakai kuota); `200` bila sudah ada (tanpa LLM dan tanpa kuota). |
| GET | `/audits/{id}/ai-report` | User (pemilik) | Hasil tersimpan; `404` bila belum ada atau belum berhasil. |

Akses sama dengan A-49: guest → `401`; audit user lain atau audit guest (walau token dikirim) → `404`. Respons `Cache-Control: no-store, private`. Tanpa body request.

Syarat: audit `completed` atau `partial`, selain itu `409 AUDIT_NOT_READY`. Tidak ada temuan SAST maupun advisori SCA → `422 VALIDATION_FAILED` (kuota tidak terpakai; hasil kosong bukan berarti aman). Laporan audit yang sama sedang diproses → `409 AI_REPORT_IN_PROGRESS`.

Isi prompt: sampai 50 temuan SAST teratas (dengan cuplikan kode) dan sampai 50 **advisori unik** (per `osv_id`) teratas, dengan paket terdampak dan `fix_version` per paket hanya bila `combined_fix` berstatus `fix_available` (A-37). Seluruhnya tetap dihitung di `coverage`. `details` dan `reference_urls` tidak dikirim. Bila ukuran melebihi batas, cuplikan dipotong lalu dibuang, lalu item terbawah dikurangi; `coverage` mengikuti yang benar-benar terkirim.

Response `201`/`200`:
```json
{
  "data": {
    "id": 3,
    "status": "completed",
    "source": "llm",
    "content": {
      "overview": "…",
      "sast": { "summary": "…", "priorities": [{ "title": "…", "reason": "…", "action": "…", "refs": [123] }] },
      "sca":  { "summary": "…", "priorities": [{ "title": "…", "reason": "…", "action": "…", "refs": ["GHSA-xxxx-xxxx-xxxx"] }] },
      "next_steps": ["…"]
    },
    "coverage": {
      "sast": { "findings_total": 42, "findings_included": 42 },
      "sca": { "advisories_total": 121, "advisories_included": 50, "vulnerability_rows_total": 134 }
    },
    "advisory_notice": "Saran ini bersifat advisory dan wajib ditinjau developer sebelum diterapkan.",
    "provider": "configured-provider",
    "model": "configured-model",
    "created_at": "…"
  }
}
```
- `content.sast` / `content.sca` bernilai `null` dan `coverage.sast` / `coverage.sca` bernilai `null` bila tahap itu tidak punya hasil (gagal, dilewati). Hasil tahap yang kosong tetap memiliki bagian dengan `findings_total: 0`; itu bukan klaim aman.
- `refs` pada `sast` berisi `id` temuan (integer), pada `sca` berisi `osv_id` (string); validator menolak referensi di luar yang dikirim ke prompt.
- Keluaran sengaja pendek (latensi model lambat ditentukan panjang jawaban): `overview` ≤ 800 karakter, tiap `summary` ≤ 600, **maksimal 5 `priorities`** per bagian (`title` ≤ 120, `reason` dan `action` masing-masing ≤ 500 karakter, `refs` ≤ 6), dan **1–3 `next_steps`** (≤ 300 karakter). Jawaban yang melebihi batas ditolak validator (`502`, kuota kembali). Batas ada di `config/audit.php` (`ai.project`).
- Semua teks di `content` adalah data tidak tepercaya: klien wajib meng-escape; tidak ada kode saran, tidak ada yang diterapkan otomatis.
- Tanpa template fallback: LLM gagal (termasuk belum dikonfigurasi) atau jawaban ditolak validator → `502 UPSTREAM_ERROR` / `504 UPSTREAM_TIMEOUT`, kuota dikembalikan, baris ditandai `failed`/`rejected_validation`, dan `POST` berikutnya boleh mencoba lagi. Hasil `completed` tidak dapat diminta ulang.
- `429 AI_QUOTA_EXCEEDED` + `Retry-After` bila kuota habis (LLM tidak dipanggil).

#### 2.4.1 Data acuan versi perbaikan (internal, tidak dikirim di API)

Dihitung backend dari `affected_ranges`, `affected_versions` (tiga keadaan, lihat `DATABASE.md` §3.7), dan versi dependency yang tersimpan. Satu-satunya pemakai: `RemediationService` (prompt AI, A-43d), `RemediationOutputValidator` (A-46d), dan `StaticRemediationTemplates` (A-48d). Versi yang boleh disebut AI/template hanya `combined_fix.fixed_version` bila `status = fix_available`.

**`fix_match`** (item 7.8; `FixedVersionMatcher::match()`) — pencocokan **versi terpasang** dengan range afektasi satu advisori. Sejak 9.7 tidak dipanggil kode aplikasi; dipertahankan dan diuji unit (`FixedVersionMatcherTest`). Status dan `reason`-nya juga dipakai `combined_fix`:

| `status` | Arti |
|---|---|
| `fix_available` | Versi terpasang berada di range yang terdampak dan ada nilai `fixed` yang valid. `fixed_version` terisi. |
| `no_fix_recorded` | Versi terpasang terdampak, tetapi OSV tidak mencatat nilai `fixed` yang dapat dipakai (mis. range hanya memakai `last_affected`). |
| `undetermined` | Tidak dapat dipastikan; lihat `reason`. |

| `reason` (hanya untuk `undetermined`) | Arti |
|---|---|
| `detail_unavailable` | Detail advisori tidak berhasil diambil (baris minimal). |
| `no_range_data` | Tidak ada range SEMVER/ECOSYSTEM **dan** tidak ada daftar `versions` eksplisit untuk paket ini (mis. hanya range GIT). Advisori yang hanya memakai `versions` tidak lagi masuk sini: versi terpasang yang tertulis di daftar → `no_fix_recorded`, yang tidak tertulis → `not_in_listed_ranges`. |
| `not_in_listed_ranges` | OSV mengembalikan advisori ini, tetapi range dan daftar `versions` yang tersimpan tidak memuat versi terpasang (di bawah `introduced`, pada atau di atas `fixed`, di celah antar range, atau tidak tertulis di `versions`). **Bukan berarti tidak terdampak.** |
| `unevaluable_range` | Ada range yang tidak dapat dievaluasi (event `limit`, versi bukan semver ketat, event tidak wajar, atau data melebihi batas), **atau daftar `versions` tidak diketahui (`affected_versions` NULL)**. Range yang tidak dapat dievaluasi tetap memblokir walau versi terpasang tertulis di `versions`. |
| `invalid_version` | Versi terpasang bukan semver ketat. |

- Tidak ada status "tidak terdampak": advisori yang dikembalikan OSV tidak boleh dinyatakan tidak berlaku berdasarkan hasil ini.
- `fixed_version` hanya terisi untuk `fix_available`, dan selalu nilai `fixed` yang **tertulis di OSV** (persis seperti ditulis), tidak pernah hasil perhitungan. Nilainya adalah `fixed` terkecil yang lebih besar dari versi terpasang dan sendiri tidak terdampak oleh range advisori ini; itu dapat berasal dari cabang lain, ditandai oleh `version_change`.
- `version_change` (`patch|minor|major|prerelease`, `null` bila bukan `fix_available`) hanya **petunjuk** besarnya lompatan dari versi terpasang ke `fixed_version`; `prerelease` berarti salah satu versinya prerelease. Ini bukan rekomendasi dan tidak boleh dipakai sebagai label seperti "aman diupgrade".
- Dihitung saat dibaca dari `affected_ranges`, `affected_versions`, dan versi dependency yang tersimpan.
- **Daftar `versions` eksplisit (A-38):** versi terpasang **terdampak** bila ada di range **atau** kuncinya ada di `affected_versions`; kunci = string versi dipotong di `+` pertama (metadata build diabaikan di kedua sisi), dan entri yang bukan semver ketat tidak pernah cocok. Nilai `fixed` kandidat dilewati bila jatuh di range **atau** tertulis di `versions`. Advisori tanpa range dengan versi terpasang di `versions` → `no_fix_recorded` (tidak ada nilai `fixed` untuk dipilih). Ketiadaan di `versions` tidak pernah membuktikan "tidak terdampak".

**`combined_fix`** (item 7.9; `CombinedFixResolver`) — satu hasil untuk **seluruh advisori dependency yang sama** pada audit ini:
- **Makna:** `fixed_version` = nilai `fixed` terkecil di atas versi terpasang yang tidak terdampak oleh advisori yang OSV kembalikan **untuk versi terpasang**. Versi kandidat **tidak ditanyakan ke OSV**: advisori yang hanya berlaku pada versi itu tidak ada di data ini. Bukan jaminan bebas kerentanan dan tidak boleh ditampilkan sebagai "aman".
- Status dan `reason` memakai nilai yang sama dengan `fix_match`. `fix_available`: ada nilai `fixed` yang lolos semua advisori. `no_fix_recorded`: semua advisori terevaluasi dan terdampak, tetapi tidak ada nilai `fixed` di luar gabungan range terdampak. `undetermined`: **satu advisori saja** yang tidak dapat dipastikan membuat seluruh hasil `undetermined`; advisori itu tidak diabaikan. Bila beberapa alasan berlaku, yang dipilih menurut prioritas: `detail_unavailable` > `invalid_version` > `unevaluable_range` > `no_range_data` > `not_in_listed_ranges`.
- `fixed_version` selalu nilai `fixed` yang tertulis di OSV, tidak pernah hasil perhitungan; `version_change` hanya petunjuk (lihat `fix_match`).
- **Batas (usulan, belum divalidasi pada data nyata):** maks 1000 versi distinct per paket per advisori (parser; melebihi → `affected_versions` `null`, bukan dipotong), 20.000 kunci `versions` distinct gabungan (melebihi → `unevaluable_range`), maks 200 advisori per dependency (lebih → `undetermined`/`unevaluable_range`) dan anggaran total 20.000 interval setelah digabung per advisori (lebih → `unevaluable_range`). `affected_ranges` tersimpan yang tidak dapat dibaca → `unevaluable_range`.
- Dihitung saat dibutuhkan (tanpa kolom baru) dalam satu query. `combined_fix` memakai gabungan interval **dan** gabungan `versions` semua advisori; satu advisori dengan `affected_versions: null` membuat seluruh hasil `undetermined`/`unevaluable_range`.

### 2.5 Reporting (FR-10)
| Method | Path | Auth | Keterangan |
|---|---|---|---|
| GET | `/audits/{id}/report.json` | User (pemilik) | Laporan JSON satu audit (item 10.9, A-52). ✅ |
| GET | `/audits/{id}/report.pdf` | User (pemilik) | Laporan PDF ringkas untuk dibaca manusia (item 10.10, A-53). ✅ |

Hanya untuk audit dengan status `completed` atau `partial`; selain itu `409 AUDIT_NOT_READY`. Tahap yang gagal/dilewati ditulis eksplisit di laporan (bukan dikosongkan).

**Akses (A-47e).** Di balik login: guest → `401 UNAUTHENTICATED` (walaupun `X-Guest-Token` dikirim). Audit user lain, audit guest, atau ID tidak valid → `404 NOT_FOUND`. Pemeriksaan pemilik sebelum pemeriksaan status (`409`). Semua respons, termasuk error, membawa `Cache-Control: private, no-store` dan `X-Content-Type-Options: nosniff`.

**`GET /audits/{id}/report.json`** → `200`, `Content-Type: application/json`, `Content-Disposition: attachment; filename=auditkode-{id}.json`. Body adalah dokumen JSON (bukan amplop `{data}`):
```json
{
  "report": { "format": "auditkode-audit-report", "version": 1, "generated_at": "2026-12-07T10:00:00Z",
              "notice": "Hasil kosong bukan jaminan bebas kerentanan. Rekomendasi AI bersifat advisory dan wajib ditinjau developer sebelum diterapkan." },
  "audit": { "…": "representasi Audit (§1), termasuk sast/sca.status dan summary" },
  "sast": { "status": "failed", "label": "gagal diperiksa", "message": "…", "health_score": null, "health_category": null,
            "tools": [], "note": "Analisis SAST gagal; …", "findings": null, "metrics": null },
  "sca":  { "status": "completed", "label": "diperiksa", "message": "…", "coverage": { "…": "sama dengan meta.scan.coverage §2.3.1" }, "note": "…",
            "dependencies": [ { "…": "item §2.3.1 /dependencies" } ],
            "vulnerabilities": [ { "…": "item detail §2.3.1 /vulnerabilities/{vid}: details, severity_vectors, reference_urls, dependency lengkap" } ] },
  "ai_recommendation": { "status": "not_available", "note": "Belum ada rekomendasi AI untuk audit ini." }
}
```
- `sast` / `sca` (tanpa daftar baris) = `meta.scan` endpoint hasil (§2.3.1, §2.3.2) ditambah `label`: `completed` → `diperiksa`, `partial` → `diperiksa sebagian`, `failed` → `gagal diperiksa`, `skipped` → `dilewati`, `pending`/`running` pada audit yang sudah berakhir → `tidak selesai diperiksa`.
- Daftar baris (`findings`, `metrics` file + fungsi, `dependencies`, `vulnerabilities`) hanya ditulis untuk tahap `completed`/`partial`; tahap lain bernilai **`null`**, bukan `[]` (baris yang mungkin tersimpan pada tahap `failed` tidak diekspor). Daftar kosong pada tahap yang diperiksa tetap bukan klaim aman (lihat `note`). Urutan sama dengan endpoint hasil; `metrics` urut `scope`, `file_path`, `line_start`.
- **Tanpa data versi perbaikan (A-47c/e):** `affected_ranges`, `affected_versions`, `fixed_versions`, `fix_match`, dan `combined_fix` tidak diekspor. Versi perbaikan hanya dapat muncul di teks `ai_recommendation.content`. Teks `details` OSV tetap apa adanya.
- `ai_recommendation`: bila rekomendasi per audit (§2.4.0) berstatus `completed`, isinya sama dengan respons `GET /audits/{id}/ai-report` (`status: "completed"`, `content`, `coverage`, `advisory_notice`, …); selain itu (belum diminta, sedang diproses, gagal) `{"status": "not_available", "note": "Belum ada rekomendasi AI untuk audit ini."}`. Endpoint ini **tidak pernah** memanggil LLM atau memakai kuota AI.
- Semua teks dari repositori, OSV, dan AI adalah data tidak tepercaya; di-encode sebagai string JSON (UTF-8 tidak valid diganti U+FFFD) dan wajib di-escape bila ditampilkan.
- Baris dibaca per 500 dan ditulis ke berkas sementara server (`php://temp`), sehingga ukuran laporan tidak dibatasi memori. Respons baru dikirim setelah laporan lengkap, dengan `Content-Length`; kegagalan apa pun → `500 INTERNAL_ERROR`, tidak pernah `200` dengan berkas terpotong. Konsekuensi: byte pertama baru datang setelah seluruh laporan disusun.

**`GET /audits/{id}/report.pdf`** → `200`, `Content-Type: application/pdf`, `Content-Disposition: attachment; filename=auditkode-{id}.pdf`. Akses, `409`, dan header privat sama dengan `report.json`; error tetap JSON seragam. Isi (A-53), ringkasan yang terbaca manusia dengan SAST dan SCA sebagai bagian terpisah:
- Identitas audit, status tiap tahap dengan `label` dan `message` yang sama dengan `report.json`, serta catatan bahwa hasil kosong bukan jaminan bebas kerentanan. Bila laporan memuat karakter di luar Latin/Yunani/Kiril dan tanda baca umum, catatan tambahan menyatakan sebagian karakter mungkin tidak tampil atau urutannya salah, dengan rujukan ke report.json.
- **SAST:** skor kesehatan (`null` ditulis "tidak dihitung", bukan 0), status tiap tool, temuan (keparahan, tool, rule/CWE, lokasi, pesan, cuplikan), dan ringkasan metrik: jumlah file, rata-rata Maintainability Index dan Cyclomatic Complexity per file (`null` → "tidak tersedia"), serta 20 fungsi dengan kompleksitas tertinggi.
- **SCA:** cakupan pemeriksaan (sama dengan `meta.scan.coverage`), dependensi yang punya advisori, dan baris advisori (ID, alias, keparahan, `paket@versi`, `summary`). `details` dan `reference_urls` tidak ikut; data versi perbaikan tidak pernah ada.
- **Rekomendasi AI** tersimpan ditulis lengkap (ringkasan, prioritas SAST/SCA, langkah lanjutan, cakupan, `advisory_notice`, model); bila belum ada: "Belum ada rekomendasi AI untuk audit ini." Tidak memanggil LLM dan tidak memakai kuota.
- **Batas:** setiap daftar (temuan, dependensi dengan advisori, baris advisori) maksimal **100 baris** menurut keparahan; bila lebih, PDF menulis "Ditampilkan 100 dari N … Daftar lengkap ada di report.json". Batas ini mengikuti memori render dompdf (±0,6 MB per baris) agar muat di `memory_limit` PHP 128M.
- Tahap tanpa hasil menulis "Tidak ada daftar … karena tahap … {label}", bukan tabel kosong.
- Teks dari repositori, OSV, dan AI di-escape; renderer tidak mengambil sumber jarak jauh, tidak menjalankan PHP/JavaScript, hanya mengizinkan `data://`, dan akses berkas lokal dibatasi ke folder template. PDF dibuat utuh sebelum dikirim; kegagalan render → `500 INTERNAL_ERROR`.

## 3. Rate Limit

| Subjek | Endpoint | Batas | Store |
|---|---|---|---|
| Guest (per IP) | `POST /audits` | 2 per hari, reset 00:00 `Asia/Jakarta` (D-02) ✅ | Redis |
| User | `POST /audits` | 10 per hari, reset 00:00 `Asia/Jakarta` (D-02) ✅ | Redis |
| User | `POST /audits/{id}/ai-report` (1 kuota per audit, A-51) dan `POST /audits/{id}/remediations` (per target, sementara) | 10 per hari, reset 00:00 `Asia/Jakarta`; panggilan gagal dan fallback template mengembalikan kuota (D-03). Ditegakkan `AiQuota` (8.5) di endpoint (9.5); habis → `429 AI_QUOTA_EXCEEDED` + `Retry-After` ✅ | MySQL (`ai_usage_logs`) |
| Guest (per IP) | Semua endpoint `/api/v1` kecuali `/health` | 120 per menit (D-02, angka awal) ✅ | Redis |
| User | Semua endpoint `/api/v1` kecuali `/health` | 300 per menit (D-02, angka awal) ✅ | Redis |

Header respons rate limit: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `Retry-After` (saat 429). Batas audit harian hanya mengirim header ini pada `429`; respons sukses `POST /audits` membawa header `X-RateLimit-*` milik batas umum per menit.

Aturan batas audit harian: request yang gagal validasi (`422`/`413`) tidak memakai jatah; jatah dikembalikan bila audit tidak terbentuk (mis. `QUEUE_UNAVAILABLE`). Guest dihitung per IP koneksi (tanpa `X-Forwarded-For` kecuali trusted proxy dikonfigurasi); IP tidak disimpan mentah (hanya HMAC). Batas audit dan batas umum berhitung terpisah.
