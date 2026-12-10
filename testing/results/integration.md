# Hasil Pengujian Integrasi dan Konektivitas (Fase 4, prioritas Inti + INT-13)

Disusun otomatis dari hasil eksekusi nyata (`make_report.py`) pada 2026-12-10 09:40:27 WIB. Bukti mentah per ID: `testing/evidence/data/int/`, log: `testing/evidence/integration/`.

Mesin: Apple M4 (10 core), RAM 16 GB, macOS 15.5. Backend: PHP 8.4.26 via `php -S` + router Laravel (lihat `05-catatan-lingkungan.md`), MySQL 9.4 `audit_app_testing`, Redis 8.10 DB 5/6, Semgrep 1.180.0, Node v25.2.1. Profil server dicantumkan pada tiap tabel (P1 batas bawaan, P2 longgar, P3 stub, P4 gangguan).

**Ringkasan:** 11 test case ID; PASS 11, FAIL 0, TIDAK DIJALANKAN 0.

## Panggilan LLM nyata

Total terpakai (Fase 3, 4, dan 6): **5** dari maksimal 5.

| Bukti (`evidence/data/`) | Dipakai oleh | Status | Latensi |
|---|---|---|---|
| ai-report-real-1.json | FUN-60 (Fase 3) | HTTP 201 | 142.7 dtk |
| ai-report-real-2.json | INT-09 | HTTP 201 | 151.3 dtk |
| ai-report-real-3.json | INT-11 | HTTP 201 | 94.2 dtk |
| ai-report-real-4.json | ACC-03 | HTTP 201 | 82.5 dtk |
| ai-report-real-5.json | ACC-03 | HTTP 502 | 44.0 dtk |

INT-10 (Opsional) tidak dijalankan.

## Hasil

Tanggal dan jam kueri OSV.dev ada pada tanda `[audit beserta kueri OSV.dev selesai ...]` di kolom hasil.

| ID | Skenario | Input | Hasil diharapkan | Hasil aktual | Status |
|---|---|---|---|---|---|
| INT-01 | Laravel <-> MySQL | 12 tabel; audit FX-COMBO lewat API lalu dibaca di DB; hapus baris audit uji | data tersimpan sama dengan API; cascade menghapus baris anak | 12 tabel (sesuai DATABASE.md=True); audit 01m9evj9bf8ey1z29tn25ph9zd completed; DB={'scan_tool_runs': 2, 'scan_findings': 9, 'code_metrics': 29, 'dependencies': 5, 'vulnerabilities': 16}; API temuan/dependensi/kerentanan=9/5/16; sesudah delete audit_scans baris anak=0, GET=404 [audit beserta kueri OSV.dev selesai 2026-12-10 09:12:33 WIB] | **PASS** |
| INT-02 | Laravel <-> Redis (antrean) | worker dimatikan, POST /audits, cek antrean Redis DB 5, worker dinyalakan | job tertahan di Redis, status queued; diproses setelah worker menyala | worker mati: antrean 0->1 (key ['ai-code-security-audit-platform-database-queues:default:notify', 'ai-code-security-audit-platform-database-queues:default']), status=queued setelah 3 dtk; worker menyala: status=completed, antrean=0, selesai 2026-12-10 09:12:41 WIB | **PASS** |
| INT-03 | Rate limit dan kuota tersimpan | P1: satu audit guest, lalu periksa Redis DB 6 dan ai_usage_logs | key audit-submit dengan TTL ~ sisa hari, tanpa IP mentah; kuota AI di tabel ai_usage_logs | key DB6=['ai-code-security-audit-platform-database-ai-code-security-audit-platform-cache-audit-submit:guest:3d62949f36ee9baff12ba03e046ca17847274e07dd1a4931f3160b4f81a9f472:2026-12-10', 'ai-code-security-audit-platform-database-ai-code-security-audit-platform-cache-audit-submit:guest:3d62949f36ee9baff12ba03e046ca17847274e07dd1a4931f3160b4f81a9f472:2026-12-10:timer']; TTL=[53151, 53151] dtk, sisa hari WIB=53150 dtk; nilai hitungan=['1']; key memuat IP mentah=tidak ada; ai_usage_logs user INT-09 (tanggal,request,success,failed)='2026-12-10\t1\t1\t0' [bagian kuota: bukti tersimpan Fase 4, tidak diulang] | **PASS** |
| INT-05 | Laravel <-> Semgrep/ESLint (Process) | scan FX-CODE | scan_tool_runs semgrep dan eslint completed dengan files_scanned; scan_findings terisi dari keduanya | audit 01m9evjsggz704wbdfte42mf7n; scan_tool_runs=[['eslint', 'completed', '10', '2', '201'], ['semgrep', 'completed', '10', '7', '879']]; scan_findings per tool={'eslint': '2', 'semgrep': '7'} | **PASS** |
| INT-07 | Laravel <-> OSV.dev nyata | scan FX-VULN-V3 | advisori tersimpan; osv_status=queried; jumlah query dan waktu dicatat | dependensi per osv_status={'queried': '5'}; 16 baris kerentanan, 16 osv_id unik; query diturunkan dari data (tidak dihitung di jaringan): 1 querybatch berisi 5 paket + 16 GET detail; unggah->final 8.0 dtk [audit beserta kueri OSV.dev selesai 2026-12-10 09:12:52 WIB] | **PASS** |
| INT-08 | OSV timeout | P4 OSV https://10.255.255.1 (tidak menjawab), FX-VULN-V3 | selesai dalam budget AUDIT_OSV_MAX_TOTAL_SECONDS (180 dtk); sca failed, sast completed; tidak menggantung | audit=partial sast=completed sca=failed pesan='Pemeriksaan ke OSV gagal untuk semua dependensi (OSV tidak merespons dalam batas waktu.)'; 19.2 dtk (selesai 2026-12-10 09:14:41 WIB); osv_status dependensi='failed\t5'; /health=200; log: [2026-12-10 02:14:30] local.WARNING: OsvClient: percobaan gagal, akan dicoba ulang. {"reason":"timeout","status":null,"attempt":1,"batch":0,"round":1}  | **PASS** |
| INT-09 | Laravel <-> LLM nyata | user uji, audit FX-CODE, POST /ai-report | 201 completed; latensi (latency_ms) dicatat; kuota +1 | [Tidak diulang pada run bersih (LLM nyata); bukti tersimpan 2026-12-10] LLM nyata #2: HTTP 201 dalam 151.3 dtk (2026-12-10 08:00:23 WIB); baris audit_ai_reports=['completed', 'chat_completions', 'deepseek/deepseek-v4.1-flash:free', '151272']; ai_usage_logs(request,success,failed)=['1', '1', '0'] | **PASS** |
| INT-11 | Alur gabungan tanpa UI | upload FX-COMBO -> polling -> SAST+SCA -> AI -> ekspor JSON/PDF | setiap langkah sukses; angka ekspor sama dengan API | [Tidak diulang pada run bersih (LLM nyata); bukti tersimpan 2026-12-10] audit 01m9eqedsfz9z810ak3k1q8mp1 completed sast=completed sca=completed; LLM nyata #3 HTTP 201 94.2 dtk; report.json 200 (ekspor/API {'findings': (9, 9), 'dependencies': (5, 5), 'vulnerabilities': (16, 16)}, ai=completed); report.pdf 200 4 halaman [audit beserta kueri OSV.dev selesai 2026-12-10 08:00:31 WIB] | **PASS** |
| INT-12 | Pembersihan nyata | audit sukses (FX-COMBO) dan gagal (ZIP-SLIP, ZIP-KORUP) dengan worker nyata | workspaces dan uploads tidak berisi sisa audit itu | audit=['completed', 'failed', 'failed']; sisa milik audit itu=tidak ada; isi folder workspaces=0, uploads=5 entri | **PASS** |
| INT-13 | Git clone nyata | repo publik kecil pihak lain (baca-saja) | berhasil dengan commit_sha sama dengan HEAD remote; tidak ada proses git tersisa (kasus repo > 50 MB tidak dijalankan) | https://github.com/gothinkster/node-express-realworld-example-app (diuji 2026-12-10 09:13:50 WIB): status=completed sast=completed sca=completed; commit_sha=30b68e1e881462b2f4164ea09ab4c4f5699c7b0b = HEAD remote: True; 34.6 dtk; proses git sisa=tidak ada; workspace tersisa=False [audit beserta kueri OSV.dev selesai 2026-12-10 09:13:49 WIB] | **PASS** |
| INT-14 | Frontend <-> Backend (proxy Next) | health, csrf-cookie, POST audit dan GET status lewat localhost:3000 | respons sama dengan akses langsung; cookie first-party | health proxy=langsung: True ({'status': 'ok', 'checks': {'database': 'ok', 'redis': 'ok'}}); csrf-cookie=204, cookie={'XSRF-TOKEN': 'localhost.local', 'ai-code-security-audit-platform-session': 'localhost.local'}; POST lewat proxy=202; GET proxy = GET langsung: True (status=completed) | **PASS** |
