# Hasil Evaluasi Deteksi (Fase 6)

Disusun `testing/accuracy/make_acc_report.py`. Bukti: `testing/evidence/accuracy/`, `testing/evidence/data/ai-report-real-*.json`.
Semua angka berlaku **pada fixture uji** dan tidak menggambarkan akurasi pada proyek umum.

## ACC-01 — Tingkat deteksi SAST pada FX-CODE

**9 dari 20 pola terdeteksi = 45%.** Target indikatif ≥ 80% **tidak tercapai**. Aturan dan target tidak diubah.
Temuan di luar pola tertanam (potensi false positive): **0** dari 9 temuan. Dijalankan 2026-12-10 09:37:31 WIB.

Pencocokan: file sama dan baris tertanam berada dalam rentang baris temuan.

### Per kategori

| Kategori OWASP | Ditanam | Terdeteksi | Terlewat |
|---|---|---|---|
| A01 Broken Access Control | 3 | 1 (P10) | P12, P19 |
| A02 Cryptographic Failures | 3 | 2 (P09, P17) | P08 |
| A03 Injection (termasuk XSS) | 6 | 5 (P01, P02, P03, P06, P07) | P04 |
| A05 Security Misconfiguration | 3 | 1 (P15) | P13, P16 |
| A07 Identification & Authentication Failures | 3 | 0 (-) | P05, P18, P20 |
| A08 Software & Data Integrity | 1 | 0 (-) | P14 |
| A10 SSRF | 1 | 0 (-) | P11 |

### Per pola

| ID | Pola ditanam | Lokasi | Hasil | Temuan sistem / alasan terlewat |
|---|---|---|---|---|
| P01 | eval() dengan input pengguna | `src/inject.js:6` | Terdeteksi | `semgrep:js-eval-injection src/inject.js:6` |
| P02 | new Function() dari input pengguna | `src/inject.js:10` | Terdeteksi | `semgrep:js-new-function src/inject.js:10` |
| P03 | child_process.exec dengan string hasil penggabungan | `src/inject.js:14` | Terdeteksi | `semgrep:js-child-process-dynamic-command src/inject.js:14` |
| P04 | Query SQL dengan penggabungan string | `src/db.js:2` | Terlewat | Tidak ada aturan SQL injection di 7 aturan Semgrep platform maupun di eslint-plugin-security. |
| P05 | Password/API key ditulis langsung di kode | `src/config.js:3` | Terlewat | Tidak ada aturan secret/kredensial hardcoded. |
| P06 | innerHTML dari input pengguna | `src/view.js:2` | Terdeteksi | `semgrep:js-innerhtml-assignment src/view.js:2` |
| P07 | document.write dari location.hash | `src/view.js:6` | Terdeteksi | `semgrep:js-document-write src/view.js:6` |
| P08 | Math.random() untuk token sesi | `src/crypto.js:4` | Terlewat | Tidak ada aturan untuk Math.random(); detect-pseudoRandomBytes hanya memeriksa crypto.pseudoRandomBytes. |
| P09 | Hash password dengan MD5 | `src/crypto.js:8` | Terdeteksi | `semgrep:js-weak-hash-algorithm src/crypto.js:8` |
| P10 | fs.readFile dengan path dari input | `src/files.js:4` | Terdeteksi | `eslint:security/detect-non-literal-fs-filename src/files.js:4` |
| P11 | fetch ke URL dari input pengguna | `src/net.js:4` | Terlewat | Tidak ada aturan SSRF (fetch dengan URL dari input). |
| P12 | Open redirect dari parameter query | `src/net.js:8` | Terlewat | Tidak ada aturan open redirect. |
| P13 | Cookie tanpa httpOnly/secure | `src/server.js:8` | Terlewat | Tidak ada aturan atribut cookie. |
| P14 | Merge rekursif tanpa pemeriksaan kunci | `src/merge.js:4` | Terlewat | Tidak ada aturan prototype pollution; aturan terdekat (security/detect-object-injection) sengaja dimatikan di config platform karena banyak false positive (belum diuji apakah akan menangkap baris ini). |
| P15 | Regex dengan backtracking eksponensial | `src/merge.js:12` | Terdeteksi | `eslint:security/detect-unsafe-regex src/merge.js:12` |
| P16 | CORS wildcard dengan kredensial | `src/server.js:5` | Terlewat | Tidak ada aturan CORS. |
| P17 | Verifikasi TLS dimatikan (rejectUnauthorized: false) | `src/net.js:11` | Terdeteksi | `semgrep:js-tls-verification-disabled src/net.js:11` |
| P18 | JWT ditandatangani dengan secret statis | `src/config.js:7` | Terlewat | Tidak ada aturan secret JWT statis. |
| P19 | Endpoint admin tanpa pemeriksaan otorisasi (cacat logika) | `src/server.js:12` | Terlewat | Cacat logika otorisasi; tidak dapat ditemukan pemindai berbasis pola (sengaja ditanam sebagai contoh). |
| P20 | Perbandingan token dengan === (tidak constant-time) | `src/crypto.js:12` | Terlewat | detect-possible-timing-attacks aktif, tetapi hanya memeriksa perbandingan di dalam `if` dengan nama variabel tertentu (password, secret, token, hash, dst.); di sini `return given === expected`. |

## ACC-01b — Proyek bersih (FX-CLEAN)

Temuan: **0** (diharapkan 0), status audit `completed`, Semgrep dan ESLint `completed`. Dijalankan 2026-12-10 09:37:34 WIB. Nol temuan bukan bukti bahwa kode bebas kerentanan.

## ACC-02 — Kesesuaian pipeline SCA terhadap sumber OSV.dev

Ini menguji apakah pipeline meneruskan data OSV.dev dengan utuh, **bukan** menguji kebenaran OSV. Pembanding: `POST https://api.osv.dev/v1/query` per paket (endpoint berbeda dari `querybatch` yang dipakai aplikasi).

**Kesesuaian ID: 32/32 = 100%**, ID tambahan di sistem: 0. Target 100% **tercapai**.
Waktu kueri: FX-VULN-V2: audit selesai 2026-12-10T02:37:42Z, kueri langsung 2026-12-10 09:37:42 WIB; FX-VULN-V3: audit selesai 2026-12-10T02:37:52Z, kueri langsung 2026-12-10 09:37:52 WIB.

| Fixture | Paket@versi | ID dari sistem | ID dari OSV.dev langsung | Sama | Selisih |
|---|---|---|---|---|---|
| FX-VULN-V2 | jsonwebtoken@8.5.1 | 3 | 3 | 3 | - |
| FX-VULN-V2 | lodash@4.17.15 | 5 | 5 | 5 | - |
| FX-VULN-V2 | minimatch@3.0.4 | 4 | 4 | 4 | - |
| FX-VULN-V2 | minimist@1.2.0 | 2 | 2 | 2 | - |
| FX-VULN-V2 | node-fetch@2.6.0 | 2 | 2 | 2 | - |
| FX-VULN-V3 | jsonwebtoken@8.5.1 | 3 | 3 | 3 | - |
| FX-VULN-V3 | lodash@4.17.15 | 5 | 5 | 5 | - |
| FX-VULN-V3 | minimatch@3.0.4 | 4 | 4 | 4 | - |
| FX-VULN-V3 | minimist@1.2.0 | 2 | 2 | 2 | - |
| FX-VULN-V3 | node-fetch@2.6.0 | 2 | 2 | 2 | - |

## ACC-03 — Kualitas rekomendasi AI (kualitatif, terbatas)

Model `deepseek/deepseek-v4.1-flash:free`. 5 sampel (seluruh anggaran LLM nyata), 4 menghasilkan jawaban.
**Penilai: asisten AI (Claude) yang membantu pengujian, bukan ahli manusia.** Perlu diperiksa ulang oleh penguji: [ISI MANUAL].

| Sampel | Fixture | HTTP | Latensi (dtk) | Relevan dengan temuan? | `refs` valid? | Klaim tidak didukung data |
|---|---|---|---|---|---|---|
| S1 | FX-COMBO (SAST + SCA) | 201 | 142.7 | Ya | Ya | Tidak ditemukan |
| S2 | FX-CODE (SAST + 1 advisori) | 201 | 151.3 | Ya | Ya | Tidak ditemukan |
| S3 | FX-COMBO (SAST + SCA) | 201 | 94.2 | Ya | Ya | **Ada:** ringkasan SCA menyebut "6 paket", data memuat 5 paket |
| S4 | FX-VULN-V3 (SCA saja) | 201 | 82.5 | Ya | Ya | Tidak ditemukan; daftar SAST kosong dinyatakan bukan jaminan |
| S5 | FX-TRAP (SAST, tanpa dependensi) | 502 | 44.0 | - | - | Tidak ada keluaran: ditolak validator (`missing_field:sca`), HTTP 502 |

Catatan:
- `refs` diperiksa terhadap `scan_findings.id` dan `osv_id` audit terkait di DB; semua rujukan pada S1–S4 ditemukan.
- Saran tindakan yang dibaca masuk akal untuk temuan yang dirujuk (mis. ganti `eval` dengan pemetaan, `execFile` tanpa shell, aktifkan verifikasi TLS). Tidak diuji dengan menerapkannya.
- Keluaran tidak memuat kode patch (sesuai desain), sehingga validitas sintaks patch tidak dinilai.
- Versi perbaikan yang disebut dibatasi validator pada data yang dikirim ke prompt; kebenaran versi itu terhadap registry tidak diperiksa ulang.
- Hitungan jumlah (mis. jumlah paket) tidak diperiksa validator, sehingga kesalahan seperti S3 dapat lolos ke pengguna.
