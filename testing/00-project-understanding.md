# 00 — Pemahaman Proyek (Hasil Fase 0)

Dibuat: 2026-12-09. Sumber: pembacaan dokumentasi, kode `backend/` dan `frontend/`, serta eksekusi baseline test. Tidak ada kode aplikasi yang diubah. Tidak ada rahasia (`.env`) yang dicatat di sini.

## 0. Catatan awal

- Berkas master prompt bernama `Prompt Testing Laporan 4.2.md` (bukan `TESTING_MASTER_PROMPT.md`). Isinya sama dengan yang dimaksud.
- Riwayat Git: 135 commit, terakhir `364f359 fix(exception): fix the exception handling`. Seluruh item `IMPLEMENTATION_ROADMAP.md` berstatus selesai (✅) sampai 11.7. Satu-satunya yang sengaja ditunda adalah 10.11 (pindahkan audit guest ke akun).
- Pemeriksaan database (aturan 10): `backend/.env` memakai `DB_DATABASE=audit_app_testing`, `REDIS_DB=5`, `REDIS_CACHE_DB=6` (bukan 0/1 milik dev). `phpunit.xml` memaksa `audit_app_testing` dan Redis 14/15. Redis DB 5, 6, 14, 15 kosong (0 key). Aman untuk tes yang menulis data. Database dev `audit_app` ada di MySQL yang sama, jadi jangan pernah diarahkan ke sana.

## 1. Peta fitur nyata (FR-01 s.d. FR-10)

| FR | Nama di prompt | Status | Kenyataan di kode | Bukti |
|---|---|---|---|---|
| FR-01 | Guest Mode & IP Rate Limiting (Redis) | **Lengkap** | Guest tanpa login; token `X-Guest-Token` (hash SHA-256 di DB). Batas audit 2/hari per IP (HMAC IP, tidak disimpan mentah) dan 120 request/menit. Counter lewat cache store (Redis di runtime). | `app/Services/Access/AuditSubmissionLimiter.php`, `app/Providers/AppServiceProvider.php` (limiter `api-general`), `app/Policies/AuditScanPolicy.php`, `tests/Feature/Api/V1/GuestModeTest.php`, `AuditRateLimitTest.php`, `GeneralRateLimitTest.php` |
| FR-02 | Autentikasi 1-Click (Google OAuth, JWT/Sanctum) | **Lengkap**, tapi **bukan JWT** | Google OAuth lewat Socialite + Sanctum mode SPA (session cookie + CSRF). Tidak ada JWT. Email Google wajib terverifikasi. | `app/Http/Controllers/Api/V1/AuthController.php`, `app/Services/Auth/GoogleUserResolver.php`, `tests/Feature/Auth/GoogleOAuthTest.php` |
| FR-03 | Manajemen Sesi & Logout (HttpOnly Cookie) | **Lengkap** | Session di Redis, cookie HttpOnly + SameSite=Lax. Logout menghapus session di store dan mengganti token CSRF. `/auth/me` memuat `ai_quota`. | `AuthController::me/logout`, `tests/Feature/Auth/SessionLogoutTest.php`, `RealLoginAccessTest.php` |
| FR-04 | Manajemen Kuota Harian AI (MySQL Cron) | **Lengkap**, tapi **tanpa cron** | Kuota 10/hari per user di tabel `ai_usage_logs` (satu baris per user per `usage_date`, zona `Asia/Jakarta`). Reset terjadi otomatis karena baris baru per tanggal, tidak ada job cron. Pengambilan jatah atomik (`UPDATE ... WHERE request_count < limit`); panggilan gagal mengembalikan jatah. | `app/Services/Access/AiQuota.php`, `tests/Feature/Access/AiQuotaTest.php`, `AiQuotaConcurrencyTest.php` |
| FR-05 | Ingesti Kode (.zip maks 50 MB / Git clone) | **Lengkap** | Validasi ZIP (ekstensi + magic bytes + 413), ekstraksi aman (zip slip, symlink, zip bomb, enkripsi), `git clone --depth 1` dengan allowlist host + anti-SSRF DNS, pembatasan ukuran saat clone, workspace per audit + cleanup di `finally`. | `app/Http/Requests/Api/V1/StoreAuditRequest.php`, `app/Services/Ingestion/*`, `tests/Feature/Ingestion/*`, `tests/Unit/Ingestion/*` |
| FR-06 | Pemindaian SAST (Semgrep/ESLint) | **Lengkap** | Semgrep (rule lokal `tooling/semgrep/js-ts-security.yml`) + ESLint (config platform) hanya untuk JS/TS; metrik CC/Halstead/MI; skor kesehatan; status per tool. | `app/Services/Sast/*`, `backend/tooling/*`, `tests/Feature/Sast/*`, `tests/Unit/Sast/*` |
| FR-07 | Pemindaian SCA (OSV.dev, npm) | **Lengkap** | Parser `package.json` + `package-lock.json` v2/v3, `querybatch` OSV + detail advisori, versi tanpa kepastian tidak dikirim. | `app/Services/Sca/*`, `tests/Feature/Sca/*`, `tests/Unit/Sca/*` |
| FR-08 | AI Tutor & Automated Refactoring (LLM) | **Sebagian (sesuai desain)** | Hanya **satu rekomendasi AI per audit** (SAST+SCA gabungan, advisory, 1 kuota). Tidak ada refactoring per temuan dan tidak ada kode saran: endpoint `/remediations` sudah dihapus (A-51, A-54). Tidak ada template fallback. Tidak diterapkan otomatis. | `AuditAiReportController`, `app/Services/Ai/Project/*`, `tests/Feature/Api/V1/AuditAiReportTest.php`, `tests/Unit/Ai/*` |
| FR-09 | Dashboard Rapor & Split-Screen Diff Viewer | **Sebagian (sesuai desain)** | Dashboard, hasil SAST, hasil SCA, riwayat, rekomendasi AI: ada. **Diff Viewer dihapus** (A-51, 10.13). | `frontend/src/app/audits/[id]`, `frontend/src/components/audit/*`, `PRD.md` baris FR-09 |
| FR-10 | Ekspor Laporan (PDF/JSON) | **Lengkap** | `report.json` (dibangun per 500 baris ke `php://temp`) dan `report.pdf` (dompdf, maks 100 baris per daftar). Khusus pemilik audit yang login. | `AuditReportController`, `app/Services/Reporting/*`, `resources/views/reports/audit.blade.php`, `tests/Feature/Api/V1/AuditJsonReportTest.php`, `AuditPdfReportTest.php` |

Dampak untuk laporan: FR-04 (bukan cron), FR-02 (bukan JWT), FR-08 dan FR-09 (tanpa refactoring per temuan dan Diff Viewer) harus ditulis sesuai kenyataan, bukan sesuai nama di prompt.

## 2. Endpoint API (dari `php artisan route:list` dan kode)

Semua di bawah prefix `/api/v1`, kecuali dinyatakan lain. Semua (kecuali `/health`) kena limiter `api-general` (guest 120/menit per IP, user 300/menit). Format error seragam `{error:{code,message,details}}` lewat `ApiExceptionRenderer`.

| # | Method | Path | Auth | Validasi | Respons utama |
|---|---|---|---|---|---|
| 1 | GET | `/health` | – | – | 200 `{status:ok,checks:{database,redis},time}`; 503 `degraded` bila DB/Redis mati |
| 2 | GET | `/auth/google/redirect` | – | – | 302 ke Google |
| 3 | GET | `/auth/google/callback` | – | `state`, email terverifikasi | 302 ke `FRONTEND_URL` (sukses) atau `/login?error=oauth_failed|oauth_cancelled` |
| 4 | GET | `/auth/me` | User (session) | – | 200 profil + `ai_quota`; 401 |
| 5 | POST | `/auth/logout` | User | CSRF dari origin frontend | 204; 401; 419 |
| 6 | POST | `/audits` | Guest/User | `source_type` (zip/git); ZIP: `file`, `.zip`, magic bytes, ≤ 50 MB; Git: `repository_url` https, allowlist host, anti-SSRF | 202 `{audit, guest_token?}`; 413; 422; 429; 419; 500 `QUEUE_UNAVAILABLE` |
| 7 | GET | `/audits` | User | `page`≥1, `per_page` 1–100 | 200 paginasi; 401; 422 |
| 8 | GET | `/audits/{id}` | Pemilik/Guest token | ULID | 200; 404 (akses ditolak atau ID tidak valid) |
| 9 | GET | `/audits/{id}/findings` | Pemilik/Guest | `severity`,`tool`,`category`,`page`,`per_page` | 200 + `meta.scan`; 404; 409; 422 |
| 10 | GET | `/audits/{id}/metrics` | Pemilik/Guest | `scope`,`page`,`per_page` | 200 + `meta.scan`; 404; 409; 422 |
| 11 | GET | `/audits/{id}/dependencies` | Pemilik/Guest | `scope`,`relation`,`version_status`,paginasi | 200 + `meta.scan`; 404; 409; 422 |
| 12 | GET | `/audits/{id}/vulnerabilities` | Pemilik/Guest | `severity`, paginasi | 200 + `meta.scan`; 404; 409; 422 |
| 13 | GET | `/audits/{id}/vulnerabilities/{vid}` | Pemilik/Guest | `vid` integer | 200 detail; 404; 409 |
| 14 | POST | `/audits/{id}/ai-report` | User pemilik | audit `completed`/`partial`; ada temuan/advisori | 201 baru; 200 sudah ada; 401; 404; 409 `AUDIT_NOT_READY` / `AI_REPORT_IN_PROGRESS`; 422; 429 `AI_QUOTA_EXCEEDED`; 502/504 |
| 15 | GET | `/audits/{id}/ai-report` | User pemilik | – | 200; 404 bila belum ada/belum berhasil |
| 16 | GET | `/audits/{id}/report.json` | User pemilik | audit `completed`/`partial` | 200 attachment JSON; 401; 404; 409 |
| 17 | GET | `/audits/{id}/report.pdf` | User pemilik | sama | 200 attachment PDF; 401; 404; 409 |
| 18 | GET | `/sanctum/csrf-cookie` (di luar `/api/v1`) | – | – | 204 + cookie XSRF |
| – | GET | `/up` (bawaan Laravel) dan `/` (view welcome) | – | – | tidak ada di kontrak |

**Selisih dengan `API_CONTRACT.md`:**
1. Seluruh 17 endpoint di kontrak ada di kode dan sebaliknya; tidak ada endpoint tambahan kecuali `/up` dan `/` (bawaan skeleton, tidak tercatat di kontrak).
2. Teks lama di kontrak: "Dibangun di TAHAP 4/8" pada beberapa baris (bahasa proses, bukan perilaku); "matriks akses harus diuji ulang dengan login sungguhan setelah Tahap 8" sudah dipenuhi `RealLoginAccessTest`, tetapi `TESTING.md` masih menulis "Belum diuji: login sungguhan" pada bagian SAST/SCA.
3. Kontrak §3 menyebut rate limit guest "Redis", tetapi store diambil dari `CACHE_STORE`. Di suite test otomatis store-nya `array` (lihat §6), jadi perilaku Redis nyata hanya terbukti manual/di Fase 4.
4. Roadmap 9.4 "Static rule template fallback" bertanda ✅, tetapi A-54 dan kontrak menyatakan tanpa template fallback (enum `static_template` dan tabel `ai_refactorings` masih ada, tidak dipakai).

## 3. Alur utama menurut kode vs `FLOWS.md`

Alur kode (terverifikasi dari `AuditController::store`, `ProcessAuditJob`, `AppServiceProvider`):

1. `POST /audits` → `StoreAuditRequest` (validasi) → `AuditSubmissionLimiter::hit` → `AuditScanCreator` (status `queued`) + simpan ZIP ke `uploads/` → `dispatch(ProcessAuditJob(auditId))` → 202. Bila dispatch gagal: audit `failed` (`QUEUE_UNAVAILABLE`), jatah dikembalikan, 500.
2. Worker (`queue:work redis`): klaim `queued → ingesting` → `RepositoryIngestor` → `scanning` → tahap `Sast` lalu `Sca` (masing-masing `StageRunner`, exception satu tahap tidak menghentikan tahap lain) → `finalize` (completed/partial/failed) → cleanup workspace di `finally`.
3. Polling `GET /audits/{id}`; hasil lewat endpoint findings/metrics/dependencies/vulnerabilities.
4. `POST /ai-report` sinkron (menunggu LLM, `set_time_limit` diperpanjang) → simpan di `audit_ai_reports`.
5. Ekspor JSON/PDF membaca data tersimpan saja.

**Selisih dengan `FLOWS.md`:** tidak ditemukan selisih yang mengubah perilaku. Catatan: `FLOWS.md` §4 menulis "Timeout per tool SAST: ditentukan saat TAHAP 6" (sisa teks lama; nilai sebenarnya di `config/audit.php`: Semgrep 180 dtk, ESLint 180 dtk, metrik 120 dtk).

## 4. Inventaris tes yang ada dan baseline

- Berkas tes backend: 84 file (`tests/Feature`: 58, `tests/Unit`: 26). Fixture: `tests/Fixtures/sast/*.json` (2 file), `tests/Fixtures/Sca/*` (8 file: lockfile v2/v3/nyata, respons OSV nyata dan tulisan tangan). **Tidak ada fixture proyek rentan** (kode JS berbahaya dan lockfile rentan) untuk dipindai end-to-end; harus dibuat di Fase 2.
- Grup `live` (dikecualikan dari run default): `tests/Feature/Ai/AiLiveTest.php` (LLM nyata, butuh `RUN_LIVE_AI_TESTS=1`), `tests/Feature/Sca/OsvLiveTest.php` (OSV nyata, `RUN_LIVE_OSV_TESTS=1`).
- Frontend: hanya unit test logika murni `node --test` (`frontend/src/lib/*.test.ts`). Tidak ada test komponen/E2E (D-17 belum diputuskan).

**Baseline (dijalankan 2026-12-09, DB `audit_app_testing`):**

```
cd backend && php artisan test
{"tool":"phpunit","result":"passed","tests":1217,"passed":1216,"assertions":1113176,"duration_ms":23182,"skipped":1}
EXIT=0   (waktu dinding ±24 detik)
```

```
cd frontend && npm test
ℹ tests 58 | pass 58 | fail 0 | cancelled 0 | skipped 0   (270 ms)
```

Satu tes dilewati kemungkinan besar tes `live`/lingkungan; penyebab pasti belum diperiksa. Angka sama dengan yang tertulis di `TESTING.md` (1216 lulus, 1 dilewati).
Keluaran mentah backend: scratchpad sesi (belum disalin ke `testing/evidence/`; akan disalin di Fase 2 bila disetujui).

## 5. Prasyarat lingkungan yang terdeteksi

| Komponen | Hasil |
|---|---|
| OS / mesin | macOS 15.5 (24F74), Apple M4 (arm64), 10 core, RAM 16 GB (17.179.869.184 byte) |
| PHP / Composer | PHP 8.4.26 (`memory_limit=128M`, `upload_max_filesize=51M`, `post_max_size=55M`) / Composer 2.9.2 |
| Node / npm | v25.2.1 / 11.6.2 (README minta `^20.19`, `^22.13`, atau `>=24`: terpenuhi) |
| Python | 3.14.8 + pip 26.2.1; **`locust` dan `selenium` belum terpasang** |
| Git | 2.52.0 |
| MySQL | 9.4.0, port 3306 hidup; `audit_app` dan `audit_app_testing` (masing-masing 12 tabel) ada. Server juga memuat database proyek lain, jangan disentuh |
| Redis | 8.10.2, port 6379 hidup (PING = PONG) |
| Semgrep | 1.180.0 (`~/.local/bin/semgrep`) |
| ESLint / metrik | `backend/tooling/node_modules` sudah ada |
| Chrome | Google Chrome 158.0.8127.108 terpasang (Selenium Manager dapat mengurus driver) |
| Docker | 28.5.1 (opsional) |
| Java | tidak ada (tidak dibutuhkan) |
| Port 8000 / 3000 | bebas (server belum jalan) |
| `testing/` | belum ada sebelum fase ini |

**Konfigurasi `backend/.env` (hanya status, tanpa nilai rahasia):** `APP_ENV=local`, `APP_DEBUG=true`, DB `audit_app_testing` user `root` tanpa password, Redis DB 5/6, `QUEUE_CONNECTION/SESSION_DRIVER/CACHE_STORE=redis`, `AI_BASE_URL`+`AI_MODEL` terisi, `AI_TIMEOUT_SECONDS=250`, `AUDIT_WORKSPACES_PATH` diarahkan ke folder temp macOS. Terisi: `AI_API_KEY`, `GOOGLE_CLIENT_ID/SECRET`, `REDIS_PASSWORD`, `APP_KEY`.
**Yang kurang:** `locust`, `selenium`, `pytest`, `requests` di virtualenv; proyek fixture; env khusus load test (batas rate limit perlu dinaikkan); sesi login untuk UI (lihat pertanyaan).

## 6. Ketidakkonsistenan dan risiko

1. **Test default tidak memakai Redis untuk rate limit/queue/session.** `phpunit.xml` memaksa `CACHE_STORE=array`, `SESSION_DRIVER=array`, `QUEUE_CONNECTION=sync`. Perilaku Redis (rate limit, antrean, kuota) harus dibuktikan di Fase 4 dengan server + worker nyata, bukan dari suite default.
2. **Rate limit akan mengganggu load test.** Guest hanya 2 audit/hari per IP dan user 10/hari. Locust dari satu IP akan hampir seluruhnya 429. Perlu env khusus load test (mis. `AUDIT_RATE_*` dinaikkan) atau akun uji, dan 429 harus dipisahkan dari kegagalan (sesuai Fase 5). Tidak mengubah kode, cukup env sementara.
3. **Login Google tidak bisa diotomasi.** Selenium tidak dapat melewati Google OAuth. Pengujian UI/API yang butuh user login perlu sesi yang dibuat langsung di DB testing (seperti uji 10.14) atau helper `LogsInViaGoogle` untuk PHPUnit. Perlu persetujuan.
4. **Pemakaian LLM nyata** (`AI_API_KEY` terisi): model gratis bisa 229 dtk per panggilan; batas aturan 3–5 panggilan nyata. Kuota AI user tetap 10/hari.
5. **Duplikat dan sisa kunci di `backend/.env`:** `AUDIT_WORKSPACES_PATH` muncul dua kali (kosong lalu terisi; hasil akhir terbaca benar: folder temp), plus kunci lama `AUDIT_AI_PROMPT_MAX_SNIPPET_CHARS` dan `_DETAILS_CHARS` yang tidak ada di `.env.example`. Tidak berbahaya, hanya dicatat.
6. **Isu terdokumentasi yang masih terbuka:** workspace kosong tertinggal bila project berada di folder iCloud/Desktop (E10); mitigasi lewat `AUDIT_WORKSPACES_PATH` di luar Desktop (sudah dipakai). Audit tetap `queued` bila job hilang dari Redis (tanpa pemulihan). Teks CJK/Arab/Ibrani tidak tampil benar di PDF. Batas 100 baris per daftar di PDF. Belum diuji: production/HTTPS/reverse proxy sungguhan, Windows, Safari/Firefox, uji visual PDF.
7. **Klaim "tanpa batas waktu" retensi data:** data audit tidak pernah dihapus dan tidak ada tombol hapus; berpengaruh pada pembersihan antar putaran tes (bersihkan hanya data DB testing).
8. **Sinkronisasi dokumen:** teks lama pada `TESTING.md` ("belum diuji login sungguhan"), `FLOWS.md` ("TAHAP 6"), roadmap 9.4 (lihat §2 poin 4). Tidak memengaruhi fungsi.
9. **Tidak ada target angka kinerja di PRD** (NFR-05 hanya "berjalan di background"). Kriteria p95 di Fase 1 harus berupa usulan yang Anda setujui.
10. **Semgrep memberi pesan "new version available"** pada keluaran; tidak memengaruhi hasil (cek bahwa tidak mencemari parsing JSON sudah tercakup tes nyata di dokumentasi 11.x).

## 7. Pertanyaan sebelum Fase 1

1. **UAT:** apakah ada calon pengguna nyata (teman/dosen/mahasiswa) yang bisa mengisi kuesioner SUS? Bila tidak, UAT dicatat sebagai keterbatasan.
2. **Pengujian UI (Selenium):** apakah frontend boleh dijalankan lokal (`npm run dev`/`next start` + `artisan serve` + worker) dan apakah boleh membuat sesi user uji langsung di DB `audit_app_testing` (tanpa Google) untuk skenario login?
3. **LLM nyata:** apakah `AI_API_KEY` di `.env` boleh dipakai untuk maksimal 3–5 panggilan nyata, dan model tetap yang tertulis di `.env`?
4. **Batas kinerja:** apakah Anda menyetujui usulan angka di Fase 1 (mis. p95 endpoint baca < 500 ms, `POST /audits` < 2 dtk, ZIP kecil selesai < 60 dtk), karena PRD tidak menetapkan angka?
5. **Spesifikasi untuk laporan:** terdeteksi macOS 15.5, Apple M4, 10 core, RAM 16 GB. Apakah itu mesin yang sama dengan yang dipakai untuk laporan, dan boleh `testing/.venv` serta `testing/requirements.txt` dibuat di Fase 2?
