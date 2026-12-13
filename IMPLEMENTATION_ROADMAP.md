# IMPLEMENTATION ROADMAP

> Roadmap ini adalah **urutan kerja, bukan izin** untuk mengerjakan semuanya.
> Satu perintah **LANJUT** = merencanakan **satu** item berikutnya. Setiap item: PLAN → persetujuan → IMPLEMENTASI → test → laporan → BERHENTI.

Legenda status: ⬜ belum · 📝 plan diajukan · 🔨 dikerjakan · 👀 menunggu review · ✅ disetujui

## TAHAP 0 — Project Preparation
| ID | Pekerjaan | Status |
|---|---|---|
| 0.1 | Inspeksi repository & inisialisasi Git di root | ✅ |
| 0.2 | Dokumentasi (PRD, ARCHITECTURE, DATABASE, API_CONTRACT, FLOWS, TESTING, CLAUDE, README, DECISIONS, ROADMAP) | ✅ |
| 0.3 | Custom AI skills di `.claude/skills/` | ✅ |

## TAHAP 1 — Backend Foundation
| ID | Pekerjaan | Keputusan terkait | Status |
|---|---|---|---|
| 1.1 | Inisialisasi Laravel langsung di `backend/` | A-10, A-11 | ✅ |
| 1.2 | Konfigurasi environment (`.env.example`, `APP_TIMEZONE`, `FRONTEND_URL`) | A-13 | ✅ |
| 1.3 | Koneksi MySQL (database dev & testing) | A-16 | ✅ |
| 1.4 | Health check API `GET /api/v1/health` + format error seragam | D-30 | ✅ |
| 1.5 | Koneksi Redis (cache, session) + check `redis` di health endpoint | A-19 | ✅ |
| 1.6 | Konfigurasi Laravel Queue (Redis) | A-20 | ✅ |

## TAHAP 2 — Database Foundation
| ID | Pekerjaan | Status |
|---|---|---|
| 2.1 | Finalisasi skema `DATABASE.md` (persetujuan wajib) | ✅ |
| 2.2 | Migration `users` (modifikasi default Laravel; migration skeleton `cache` & `jobs` dihapus) | ✅ |
| 2.3 | Migration `audit_scans` (+ CHECK pemilik) | ✅ |
| 2.4 | Migration `scan_tool_runs`, `scan_findings`, `code_metrics` | ✅ |
| 2.5 | Migration `dependencies`, `vulnerabilities` | ✅ |
| 2.6 | Migration `ai_refactorings` (+ CHECK satu target), `ai_usage_logs` | ✅ |
| 2.6b | Migration `failed_jobs` (dibuat dengan `php artisan make:queue-failed-table`, driver `database-uuids`) — lihat A-20 | ✅ |
| 2.7 | 19 PHP Enum, 8 model + relasi + cast, factory | ✅ |
| 2.8 | Pengujian migration, constraint, cascade & relasi | ✅ |

## TAHAP 3 — Audit Management
| ID | Pekerjaan | Status |
|---|---|---|
| 3.1 | Membuat sesi audit — service `AuditScanCreator` (record + guest token); endpoint `POST /audits` dibangun di 4.1/4.4 | ✅ |
| 3.2 | `GET /api/v1/audits/{id}` + `AuditScanPolicy` (pemilik / `X-Guest-Token`) | ✅ |
| 3.3 | `AuditStatusManager` (state machine + row lock) | ✅ |
| 3.4 | `GET /api/v1/audits` (riwayat user, paginated, tanpa N+1) | ✅ |

## TAHAP 4 — Repository Ingestion (Yuki)
| ID | Pekerjaan | Keputusan | Status |
|---|---|---|---|
| 4.1 | `POST /api/v1/audits` (ZIP & Git) + `StoreAuditRequest` (ekstensi, magic bytes, 413) + `config/audit.php` | A-23 | ✅ |
| 4.2 | Validasi isi ZIP sebelum ekstraksi (path, symlink, enkripsi, jumlah entri, ukuran, rasio kompresi) | A-23 | ✅ |
| 4.3 | `SafeZipExtractor` (hitung byte saat menulis, `node_modules`/`vendor`/`.git` dilewati) | D-25 | ✅ |
| 4.4 | `GitUrlValidator` (https, allowlist, anti-SSRF DNS) | A-23 | ✅ |
| 4.5 | `GitRepositoryCloner` (depth 1, hooks/symlink/submodule/redirect off, timeout, env terisolasi) | A-23 | ✅ |
| 4.6 | `AuditWorkspace` (0700 per audit, cleanup aman symlink) + route `storage/{path}` dinonaktifkan | – | ✅ |
| 4.7 | `RepositoryFileWalker` (tanpa ikut symlink, abaikan `node_modules`/`vendor`/`.git`) + `RepositoryIngestor` | – | ✅ |

## TAHAP 5 — Background Processing
| ID | Pekerjaan | Status |
|---|---|---|
| 5.1 | `ProcessAuditJob` orkestrator + `StageRunner` / `AuditStageRunners` (sementara `UnavailableStageRunner`) | A-24 | ✅ |
| 5.2 | Dispatch dari `POST /audits` + pembaruan status per tahap + metadata (`commit_sha`, ukuran) | A-24 | ✅ |
| 5.3 | Timeout & retry policy (`tries=1`, timeout 600 s, `retry_after` 660 s) | A-24 | ✅ |
| 5.4 | `failed()` (`JOB_TIMEOUT` / `PROCESSING_FAILED`) + cleanup + `failed_jobs` + `QUEUE_UNAVAILABLE` | A-24 | ✅ |

## TAHAP 6 — SAST Engine JavaScript/TypeScript (Raihan)

> Engine diimplementasikan sebagai `StageRunner` untuk `AuditStage::Sast` dan didaftarkan di `AppServiceProvider` menggantikan `UnavailableStageRunner`.
| ID | Pekerjaan | Keputusan | Status |
|---|---|---|---|
| 6.1 | Seleksi file JS/TS (`.js .jsx .mjs .cjs .ts .tsx .mts .cts`), ekstensi didaftarkan di `config/audit.php` | – | ✅ |
| 6.2 | Runner Semgrep (JS/TS) + parser JSON | D-22, D-31 | ✅ |
| 6.3 | Runner ESLint (config platform, parser TS) + parser | D-20, D-21 | ✅ |
| 6.4 | Normalisasi & penyimpanan findings | – | ✅ |
| 6.5 | Metrik CC, Halstead, LOC, MI (JS/TS) | D-09 | ✅ |
| 6.6 | Skor kesehatan + kategori | D-10 | ✅ |
| 6.7 | Endpoint hasil SAST: `GET /audits/{id}/findings` & `/metrics` (+ `meta.scan` berisi status tool) | A-36 | ✅ |

## TAHAP 7 — SCA Engine Node.js/npm (Yuki)

> Engine diimplementasikan sebagai `StageRunner` untuk `AuditStage::Sca` dan didaftarkan di `AppServiceProvider` menggantikan `UnavailableStageRunner`.
| ID | Pekerjaan | Status |
|---|---|---|
| 7.1 | Pencarian manifest & lockfile | ✅ |
| 7.2 | Parser `package.json` (versi pasti vs rentang vs non-registry) | ✅ |
| 7.3 | Parser `package-lock.json` v2/v3 (direct/transitive, dev) | ✅ |
| 7.4 | Penyimpanan dependencies | ✅ |
| 7.5 | OSV client `querybatch` (timeout, retry, validasi, pagination) | ✅ |
| 7.6 | Pengambilan detail advisori + penyimpanan vulnerabilities + runner SCA | ✅ |
| 7.7 | Endpoint `GET /audits/{id}/dependencies` & `GET /audits/{id}/vulnerabilities` (+ detail per advisori) | ✅ |
| 7.8 | Pencocokan range versi perbaikan (prasyarat AI Remediation, Tahap 9) | ✅ |
| 7.9 | Versi perbaikan gabungan per dependency (memenuhi semua advisori yang tersimpan) | ✅ |
| 7.10 | Simpan daftar `versions` eksplisit OSV (agar advisori tanpa range tidak `undetermined`) | ✅ |

## TAHAP 8 — Authentication & Access Control
| ID | Pekerjaan | Keputusan | Status |
|---|---|---|---|
| 8.1 | Google OAuth (Raihan) | D-06, D-15, D-19 | ✅ |
| 8.2 | Session management & logout (Raihan) | D-07 | ✅ |
| 8.3 | Guest Mode (Annisa) — fungsi sudah ada sejak 3.1/3.2/4.1; 8.3 mengunci perilakunya dengan `GuestModeTest`. Larangan AI untuk guest (D-04) ditegakkan di 9.5 | D-04 | ✅ |
| 8.4 | IP rate limiting (Annisa): batas audit harian + batas umum API per menit | D-02 | ✅ |
| 8.5 | Kuota AI harian atomik (Annisa) | D-03, D-12 | ✅ |

## TAHAP 9 — AI Remediation (Annisa)
| ID | Pekerjaan | Keputusan | Status |
|---|---|---|---|
| 9.1 | Prompt builder (data vs instruksi terpisah) | – | ✅ |
| 9.2 | LLM client yang dapat dikonfigurasi | D-05 | ✅ |
| 9.3 | Structured output + validator | – | ✅ |
| 9.4 | Static rule template fallback | A-48 | ✅ |
| 9.5 | Endpoint & penyimpanan remediation (guest → `401`; `combined_fix` dihitung dari database sebagai data acuan prompt) | D-04, D-11, A-47, A-49 | ✅ |
| 9.6 | Perketat skill `ai-remediation-guardrail`: versi perbaikan yang boleh disebut hanya `combined_fix.fixed_version` bila `combined_fix.status` = `fix_available` (bukan `fix_match.fixed_version` per advisori dan bukan semua `fixed_versions`) | A-34, A-37 | ✅ |
| 9.7 | Pisahkan deteksi dari rekomendasi: hapus `fix_match`, `combined_fix`, `osv_fixed_versions`, `affected_ranges`, `affected_versions` dari respons `GET /audits/{id}/vulnerabilities/{vid}` (data di database dan perhitungan tetap); ubah pesan rule Semgrep lokal menjadi deskriptif; periksa pesan rule ESLint | A-47 | ✅ |

## TAHAP 10 — Frontend, Dashboard & Reporting

> Catatan (diperbarui 2026-12-08): UI semua halaman ada (spesifikasi di `frontend/docs/`). Item ✅ di bawah sudah memanggil API lewat proxy same-origin; data contoh `frontend/src/lib/mock.ts` hanya untuk audit contoh berlabel "contoh". Tombol ekspor dihubungkan ke `report.pdf`/`report.json` di 10.14. D-17 belum diputuskan.
| ID | Pekerjaan | Keputusan | Status |
|---|---|---|---|
| 10.1 | Inisialisasi Next.js langsung di `frontend/` | D-01, D-23 | ✅ |
| 10.2 | API client + auth state (proxy Next same-origin, `GET /auth/me`, login Google, logout + CSRF) | D-06 | ✅ |
| 10.3 | Halaman input repo + polling status (`POST /audits`, token guest di `sessionStorage`, polling `GET /audits/{id}`) | D-06 | ✅ |
| 10.4 | Dashboard audit (ringkasan, skor; temuan teratas via `GET /findings`, ringkasan + cakupan SCA via `GET /vulnerabilities`) | – | ✅ |
| 10.5 | Halaman hasil SAST (tanpa rekomendasi; ajakan "Login untuk rekomendasi perbaikan"; temuan + metrik via `GET /findings` dan `/metrics`) | A-47 | ✅ |
| 10.6 | Halaman hasil SCA (tanpa versi perbaikan dan tanpa badge; ajakan yang sama; dependensi + advisori + detail via `GET /dependencies` dan `/vulnerabilities`) | A-47 | ✅ |
| 10.7 | Rekomendasi AI per temuan + Diff Viewer (user login; `POST/GET /remediations`; audit guest tidak didukung sampai 10.11). **Selesai lalu digantikan** desain A-51 (10.12, 10.13): rekomendasi per temuan dan Diff Viewer dihapus dari frontend di 10.13; endpoint `/remediations` dihapus dari backend (A-54) | D-23, A-49, A-51 | ✅ |
| 10.8 | Riwayat audit (`GET /audits` berpaginasi, khusus user login; audit tamu tidak masuk riwayat sampai 10.11) | A-49 | ✅ |
| 10.9 | Ekspor JSON (backend; khusus user login; satu laporan project: SAST, SCA, satu rekomendasi gabungan, sesuai A-47e dan A-51; `GET /audits/{id}/report.json`, A-52) | A-47, A-51, A-52 | ✅ |
| 10.10 | Ekspor PDF (backend; khusus user login; bagian SAST dan SCA terpisah di satu laporan, satu rekomendasi gabungan, sesuai A-47e dan A-51; `GET /audits/{id}/report.pdf`, dompdf, A-53) | D-18, A-47, A-51, A-53 | ✅ |
| 10.11 | **Ditunda:** pindahkan audit guest ke akun setelah login (klaim dengan `guest_token`) | A-47 | ⬜ |
| 10.12 | Backend: rekomendasi AI per audit (SAST + SCA gabungan, 1 kuota per audit, hasil tersimpan dipakai ulang; endpoint, prompt, validator, penyimpanan; mengganti `POST/GET /remediations` per target) | A-51, D-03, D-11 | ✅ |
| 10.13 | Frontend: satu tombol rekomendasi project di Ringkasan + tampilan teks (tanpa Diff Viewer per temuan); hapus batch, tombol "Lihat rekomendasi" per baris, dan Diff Viewer (kode per target dihapus dari frontend) | A-51 | ✅ |
| 10.14 | Frontend: hubungkan tombol ekspor ke `GET /audits/{id}/report.pdf` dan `/report.json` (fetch + blob, audit `completed`/`partial`; tanpa perubahan backend). Awalnya khusus pemilik yang login; sejak 10.16 juga pemegang guest token | A-47, A-52, A-53, A-62 | ✅ |
| 10.15 | Semgrep di Windows: nama variabel env yang dipertahankan tidak peka huruf besar-kecil | A-60 | 👀 |
| 10.16 | Ekspor JSON/PDF untuk tamu pemegang guest token tanpa rekomendasi AI, tanpa `details`/`reference_urls`; limiter `report-export` khusus tamu | A-62 | 👀 |
| 10.17 | Clone git di Windows: env git mempertahankan `Path` dan `SystemRoot` tanpa peka huruf besar-kecil | A-61 | 👀 |

## TAHAP 11 — End-to-End Integration
| ID | Pekerjaan | Status |
|---|---|---|
| 11.1 | Integrasi seluruh subsistem | ✅ |
| 11.2 | Pengujian end-to-end | ✅ |
| 11.3 | Security testing | ✅ |
| 11.4 | Performance testing | ✅ |
| 11.5 | Bug fixing | ✅ |
| 11.6 | Dokumentasi final | ✅ |
| 11.7 | Docker Compose untuk laptop/demo (bukan production) | ✅ |