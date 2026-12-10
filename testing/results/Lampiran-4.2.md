# Lampiran Subbab 4.2 — Daftar Lengkap Test Case

Status dari run bersih 2026-12-10. Hasil aktual per kasus: `testing/results/{functional,api,integration}.md`. `*` = bukti tersimpan (tidak diulang).

## Fungsional

| ID | Skenario | Hasil diharapkan | Status |
|---|---|---|---|
| FUN-01 | ZIP valid diterima | 202, id ULID 26 karakter, status queued, guest_token ada; akhirnya completed | PASS |
| FUN-02 | ZIP > 50 MB ditolak | 413 PAYLOAD_TOO_LARGE, tidak ada audit baru | PASS |
| FUN-03a | Batas tepat 50 MB | batas diterima (202), lebih 1 byte ditolak 413 tanpa audit baru | PASS |
| FUN-04 | File bukan ZIP | 422 VALIDATION_FAILED, details.file 'Berkas bukan arsip ZIP yang valid.' | PASS |
| FUN-06 | ZIP korup | audit failed dengan error.code ARCHIVE_CORRUPT | PASS |
| FUN-07 | Zip slip | audit failed ZIP_SLIP_DETECTED; file kenari di luar workspace tidak ada | PASS |
| FUN-08 | Symlink dalam ZIP | failed ZIP_SLIP_DETECTED | PASS |
| FUN-09 | Zip bomb dan ZIP terenkripsi | ARCHIVE_TOO_LARGE; ARCHIVE_ENCRYPTED; /health tetap ok | PASS |
| FUN-10 | Repo tanpa file didukung | completed; sast=skipped, sca=skipped; health_score null | PASS |
| FUN-11 | Git publik valid | 202 -> completed, commit_sha terisi | PASS |
| FUN-12 | Host Git tidak diizinkan | 422, details.repository_url | PASS |
| FUN-13 | URL berbahaya | semua 422 details.repository_url; tidak ada audit | PASS |
| FUN-15 | Pembersihan | folder uploads dan workspace audit itu tidak ada | PASS |
| FUN-16 | Input tidak lengkap | 422 VALIDATION_FAILED dengan details per field | PASS |
| FUN-20 | Pola tertanam terdeteksi | /findings memuat tool, rule_id, file_path, line_start, severity, message | PASS |
| FUN-21 | Proyek SAST bersih | total=0; note memuat 'bukan jaminan', tanpa kata 'aman'/'bersih' | PASS |
| FUN-22 | Skor kesehatan | FX-CODE: integer 0-100 + kategori good/fair/poor; FX-NOJS: null | PASS |
| FUN-23 | Config repo target tidak dipakai | temuan eval/new Function di danger.js tetap terlapor | PASS |
| FUN-25 | Timeout Semgrep | sast partial/failed dengan pesan; sca tetap completed; audit selesai; server sehat | PASS |
| FUN-26 | Metrik kode | loc, cyclomatic_complexity, maintainability_index ada; nilai desimal berupa string | PASS |
| FUN-30/31 | Lockfile v2 dan v3 terbaca | /dependencies: source_file_type package_lock_v2/v3, direct dan transitive, version_status exact | PASS |
| FUN-32 | Kerentanan terdeteksi | /vulnerabilities: osv_id, aliases, severity dalam enum, paket+versi benar; detail dapat dibuka | PASS |
| FUN-33 | SCA bersih | 0 advisori; note 'bukan jaminan bebas kerentanan'; tanpa kata 'aman'/'bersih' | PASS |
| FUN-35 | package.json rusak | audit partial; sca failed/partial dengan pesan; sast completed | PASS |
| FUN-37 | OSV tidak terjangkau | sca failed/partial dengan pesan jelas; sast completed; audit selesai tanpa menggantung | PASS |
| FUN-40 | Guest membuat dan membaca audit | 202 + guest_token; GET 200 | PASS |
| FUN-41 | Batas guest | ke-1 dan ke-2 202; ke-3 429 RATE_LIMITED + Retry-After; tidak ada audit/job baru | PASS |
| FUN-43 | Token guest salah/hilang | semua 404 NOT_FOUND | PASS |
| FUN-44 | Guest tidak boleh AI/ekspor/riwayat | semua 401 UNAUTHENTICATED | PASS |
| FUN-49 | Hitung kuota AI (sisi berhasil) | used +1, remaining -1; membaca /auth/me tidak memakai jatah (sisi gagal: lihat FUN-63) | PASS* |
| FUN-50 | Redirect Google | 302 ke accounts.google.com dengan state dan client_id | PASS |
| FUN-52 | /auth/me tanpa login | 401 UNAUTHENTICATED | PASS |
| FUN-53 | /auth/me user uji | 200 id,name,email,avatar_url,ai_quota; tanpa google_id; Cache-Control no-store | PASS |
| FUN-55 | Logout | 204; cookie lama kemudian 401; key session hilang dari Redis | PASS |
| FUN-56 | CSRF | tanpa token 419 CSRF_TOKEN_MISMATCH; dengan token 204/202 | PASS |
| FUN-57 | Endpoint terproteksi tanpa login | semua 401 | PASS |
| FUN-58 | Isolasi antar user | semua 404 | PASS |
| FUN-60 | Rekomendasi berhasil (LLM nyata #1) | 201; content overview/sast/sca/next_steps sesuai batas; coverage; advisory_notice; latensi dicatat | PASS* |
| FUN-61 | Permintaan ulang | 200, isi sama, kuota tidak berkurang, tidak memanggil LLM lagi | PASS* |
| FUN-63 | Jawaban LLM rusak | 502 UPSTREAM_ERROR; kuota kembali; boleh coba lagi | PASS |
| FUN-64 | LLM timeout | 504 UPSTREAM_TIMEOUT; kuota kembali | PASS |
| FUN-65 | Referensi palsu | 502 ditolak validator; status rejected_validation; kuota kembali | PASS |
| FUN-66 | Kuota AI habis | 429 AI_QUOTA_EXCEEDED + Retry-After; stub LLM tidak dipanggil | PASS |
| FUN-67 | Tidak ada temuan | POST ai-report 422 VALIDATION_FAILED; kuota tidak terpakai | PASS |
| FUN-69 | Prompt injection | jawaban tidak memuat perintah/URL penyerang | PASS* |
| FUN-70 | JSON valid dan sesuai | JSON valid; kunci report/audit/sast/sca/ai_recommendation; jumlah sama dengan endpoint daftar | PASS |
| FUN-71 | PDF terbentuk | diawali %PDF-, ukuran > 0, pypdf membaca >= 1 halaman | PASS |
| FUN-72 | Akses ekspor | 401 / 404 / 409 / 409 | PASS |
| FUN-74 | Header ekspor | Content-Disposition attachment auditkode-{id}.{ext}; Cache-Control no-store; X-Content-Type-Options nosniff | PASS |
| FUN-80 | Alur status | urutan hanya queued -> (ingesting) -> scanning -> completed/partial/failed; POST kembali < 2 detik | PASS |
| FUN-81 | Skema hasil | data + meta (current_page, per_page, total, last_page, scan) | PASS |
| FUN-83 | Riwayat | hanya audit milik user, terbaru dulu, paginasi benar | PASS |
| FUN-84 | Audit gagal | status failed, error.code, pesan aman (tanpa path server/stack trace) | PASS |

## Antarmuka (Selenium)

| ID | Skenario | Hasil diharapkan | Status |
|---|---|---|---|
| UI-01 | Halaman utama | halaman tampil; input ZIP, input URL Git, tombol 'Mulai audit' ada; tidak ada error konsol SEVERE | PASS |
| UI-02 | Guest unggah ZIP -> progres -> hasil | pindah ke /audits/{id}; status berjalan sampai selesai; angka temuan di layar sama dengan API | PASS |
| UI-03 | Validasi sisi klien | pesan kesalahan tampil; tidak ada request audit | PASS |
| UI-05 | Guest melihat hasil | tanpa rekomendasi/versi perbaikan; ada ajakan login; hasil kosong tidak ditulis 'aman'/'bersih' | PASS |
| UI-08 | Ekspor PDF dan JSON | berkas auditkode-{id}.pdf/.json terunduh; JSON valid; PDF diawali %PDF- | PASS |

## API

| ID | Skenario | Hasil diharapkan | Status |
|---|---|---|---|
| API-01 | GET /health | 200 status ok, checks.database/redis ok, time berakhiran Z; tanpa header rate limit | PASS |
| API-02 | POST /audits skema | 202 dengan skema Audit (tanpa user_id/guest_token_hash/id integer); 413; 422 + details | PASS |
| API-04 | GET /audits | 200 paginasi; parameter tidak valid 422; tanpa login 401 | PASS |
| API-06 | GET /audits/{id} | 200 skema Audit; summary null untuk tahap tak selesai (bukan 0); ULID tidak valid 404 | PASS |
| API-07 | GET /findings filter | filter bekerja; nilai di luar enum 422; urutan severity; meta.scan | PASS |
| API-09 | GET /dependencies | filter scope/relation/version_status; vulnerabilities_count null untuk yang tidak diperiksa (bukan 0) | PASS |
| API-10 | GET /vulnerabilities | daftar tanpa details/reference_urls/versi perbaikan; urutan severity; filter severity; nilai tidak valid 422 | PASS |
| API-11 | GET /vulnerabilities/{vid} | 200 tanpa fix_match/combined_fix/affected_ranges/osv_fixed_versions; lainnya 404 | PASS |
| API-12 | POST/GET /ai-report (jalur non-LLM) | GET 404; POST failed 409; guest 401 | PASS |
| API-13 | GET /report.json | 200 dokumen (bukan amplop data); 401/404/409 berformat seragam | PASS |
| API-14 | GET /report.pdf | 200 application/pdf; error 409 tetap JSON seragam | PASS |
| API-15 | Metode HTTP salah | 405 METHOD_NOT_ALLOWED | PASS |
| API-16 | Rute/ID tidak ada | 404 NOT_FOUND berformat seragam | PASS |
| API-17 | Format error seragam | semua {error:{code,message,details}}; tanpa stack trace/path server (APP_DEBUG=true) | PASS |
| API-18 | Header keamanan dasar | Cache-Control no-store+private, nosniff; tanpa Access-Control-Allow-Origin | PASS |

## Integrasi

| ID | Skenario | Hasil diharapkan | Status |
|---|---|---|---|
| INT-01 | Laravel <-> MySQL | data tersimpan sama dengan API; cascade menghapus baris anak | PASS |
| INT-02 | Laravel <-> Redis (antrean) | job tertahan di Redis, status queued; diproses setelah worker menyala | PASS |
| INT-03 | Rate limit dan kuota tersimpan | key audit-submit dengan TTL ~ sisa hari, tanpa IP mentah; kuota AI di tabel ai_usage_logs | PASS |
| INT-05 | Laravel <-> Semgrep/ESLint (Process) | scan_tool_runs semgrep dan eslint completed dengan files_scanned; scan_findings terisi dari keduanya | PASS |
| INT-07 | Laravel <-> OSV.dev nyata | advisori tersimpan; osv_status=queried; jumlah query dan waktu dicatat | PASS |
| INT-08 | OSV timeout | selesai dalam budget AUDIT_OSV_MAX_TOTAL_SECONDS (180 dtk); sca failed, sast completed; tidak menggantung | PASS |
| INT-09 | Laravel <-> LLM nyata | 201 completed; latensi (latency_ms) dicatat; kuota +1 | PASS* |
| INT-11 | Alur gabungan tanpa UI | setiap langkah sukses; angka ekspor sama dengan API | PASS* |
| INT-12 | Pembersihan nyata | workspaces dan uploads tidak berisi sisa audit itu | PASS |
| INT-13 | Git clone nyata | berhasil dengan commit_sha sama dengan HEAD remote; tidak ada proses git tersisa (kasus repo > 50 MB tidak dijalankan) | PASS |
| INT-14 | Frontend <-> Backend (proxy Next) | respons sama dengan akses langsung; cookie first-party | PASS |

## Regresi, kinerja, evaluasi, UAT

| ID | Status | Rincian |
|---|---|---|
| REG-01 | PASS | `testing/evidence/regression/` |
| REG-02 | PASS | `testing/evidence/regression/` |
| LOAD-01 | PASS | `testing/results/load.md` |
| LOAD-02 | PASS | `testing/results/load.md` |
| LOAD-03 | PASS | `testing/results/load.md` |
| LOAD-04 | PASS | `testing/results/load.md` |
| LOAD-05 | DILAPORKAN | `testing/results/load.md` |
| LOAD-06 | DILAPORKAN | `testing/results/load.md` |
| LOAD-07 | PASS | `testing/results/load.md` |
| ACC-01 | TARGET TIDAK TERCAPAI | `testing/results/accuracy.md` |
| ACC-01b | PASS | `testing/results/accuracy.md` |
| ACC-02 | PASS | `testing/results/accuracy.md` |
| ACC-03 | DILAPORKAN | `testing/results/accuracy.md` |
| UAT-01 | INSTRUMEN SAJA | `testing/uat/` |

## Tidak dijalankan (prioritas Opsional)

FUN-03, FUN-05, FUN-14, FUN-24, FUN-34, FUN-36, FUN-38, FUN-42, FUN-45, FUN-46, FUN-47, FUN-48, FUN-51, FUN-54, FUN-62, FUN-68, FUN-73, FUN-82, API-03, API-05, API-08, API-19, INT-04, INT-06, INT-10, UI-04, UI-06, UI-07, UI-09, UI-10, UI-11.
