# Rekap Pengujian (Fase 7, run bersih sesudah perbaikan BUG-01 dan BUG-02)

Disusun `testing/make_summary.py`. Tanggal run: 2026-12-10. Bukti sebelum perbaikan: `testing/arsip-sebelum-perbaikan/`.

## Per jenis pengujian

| Jenis | Total rencana | PASS | FAIL | Target tidak tercapai | Dilaporkan (tanpa ambang) | Instrumen saja | Tidak dijalankan |
|---|---|---|---|---|---|---|---|
| REG | 2 | 2 | 0 | 0 | 0 | 0 | 0 |
| FUN | 72 | 54 | 0 | 0 | 0 | 0 | 18 |
| API | 19 | 15 | 0 | 0 | 0 | 0 | 4 |
| INT | 14 | 11 | 0 | 0 | 0 | 0 | 3 |
| LOAD | 7 | 5 | 0 | 0 | 2 | 0 | 0 |
| UI | 11 | 5 | 0 | 0 | 0 | 0 | 6 |
| ACC | 4 | 2 | 0 | 1 | 1 | 0 | 0 |
| UAT | 1 | 0 | 0 | 0 | 0 | 1 | 0 |
| **Jumlah** | **130** | **94** | **0** | **1** | **3** | **1** | **31** |

Tidak diulang pada run bersih karena memanggil LLM nyata (memakai bukti tersimpan): FUN-49, FUN-60, FUN-61, FUN-69, INT-09, INT-11; ACC-03 memakai 5 bukti tersimpan. Bagian kuota INT-03 juga memakai bukti tersimpan.

Suite bawaan (bukan test case baru): `php artisan test` 1218 tes, 1217 lulus, 1 dilewati (termasuk 1 tes baru untuk BUG-01); `npm test` 58 lulus.

## Traceability (FR/NFR -> test case -> status)

| Kebutuhan | Test case lulus | Gagal / target tidak tercapai | Dilaporkan | Tidak dijalankan |
|---|---|---|---|---|
| FR-01 Guest Mode & IP rate limit | FUN-40, FUN-41, FUN-43, FUN-44, API-02, INT-03, LOAD-07 | - | - | FUN-42, FUN-45, FUN-46, FUN-47, FUN-48, UI-10 |
| FR-02 Google OAuth | FUN-50 | - | - | FUN-51, UI-06 |
| FR-03 Sesi & logout | FUN-52, FUN-53, FUN-55, FUN-56, FUN-57, FUN-58 | - | - | FUN-54, API-03, INT-04 |
| FR-04 Kuota AI harian | FUN-49, FUN-66, FUN-61, INT-03 | - | - | - |
| FR-05 Ingesti ZIP/Git | FUN-01, FUN-02, FUN-04, FUN-06, FUN-07, FUN-08, FUN-09, FUN-10, FUN-11, FUN-12, FUN-13, FUN-15, FUN-16, INT-12, INT-13, LOAD-04, UI-02, UI-03 | - | - | FUN-03, FUN-05, FUN-14, API-05, UI-04 |
| FR-06 SAST | FUN-20, FUN-21, FUN-22, FUN-23, FUN-25, FUN-26, API-07, INT-05, UI-05 | ACC-01 | - | FUN-24, API-08, INT-06 |
| FR-07 SCA | FUN-30, FUN-31, FUN-32, FUN-33, FUN-35, FUN-37, API-09, API-10, API-11, INT-07, INT-08, ACC-02 | - | - | FUN-34, FUN-36, FUN-38 |
| FR-08 AI (per audit) | FUN-60, FUN-61, FUN-63, FUN-64, FUN-65, FUN-66, FUN-67, FUN-69, API-12, INT-09, INT-11 | - | ACC-03 | FUN-62, FUN-68, INT-10 |
| FR-09 Dashboard/hasil | FUN-80, FUN-81, FUN-83, FUN-84, API-04, API-06, UI-01, UI-02, UI-03, UI-05, UI-08 | - | - | FUN-82, UI-04, UI-06, UI-07, UI-09 |
| FR-10 Ekspor PDF/JSON | FUN-70, FUN-71, FUN-72, FUN-74, API-13, API-14, UI-08 | - | - | FUN-73 |
| NFR-01 (keamanan ingesti) | FUN-06, FUN-07, FUN-08, FUN-09, FUN-12, FUN-13, FUN-23 | - | - | - |
| NFR-03 (SAST ⟂ SCA) | FUN-25, FUN-35, FUN-37 | - | - | - |
| NFR-04 (timeout/error eksternal) | FUN-25, FUN-37, FUN-63, FUN-64, FUN-65, INT-08 | - | - | INT-10 |
| NFR-05 (background) | FUN-80, INT-02, LOAD-04 | - | - | - |
| NFR-06 (50 MB) | FUN-02, FUN-03a | - | - | API-05 |
| NFR-07 (cleanup) | FUN-15, INT-12 | - | - | - |
| NFR-08 (kejujuran hasil) | FUN-21, FUN-33 | - | - | FUN-34, FUN-73 |
| NFR-09 (IP tidak mentah) | INT-03 | - | - | - |
| Regresi suite bawaan | REG-01 | - | - | - |
| UAT | - | - | UAT-01 | - |
