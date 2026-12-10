# 01 — Rencana Pengujian dan Traceability Matrix

Status: **DISETUJUI dengan penyesuaian (2026-12-09).**

Penyesuaian yang berlaku (mengalahkan teks di bawah bila berbeda):
1. Daftar pola FX-CODE disusun dari kategori umum OWASP, bukan dari isi aturan Semgrep. Sebagian pola sengaja tidak mungkin tertangkap pemindai berbasis pola (cacat logika), agar ada contoh temuan terlewat. Hasil dilaporkan sebagai "tingkat deteksi pada fixture uji".
2. ACC-02 adalah uji **kesesuaian pipeline terhadap sumber OSV.dev**, bukan uji kebenaran OSV. Tanggal dan jam kueri dicatat.
3. Ditambah **REG-02**: `npm test` frontend (58 tes) sebagai bukti regresi.
4. Setiap test case diberi prioritas **Inti/Opsional** (`testing/02-test-priorities.md`). Inti dikerjakan lebih dulu; Opsional baru setelah pengguna diberi tahu.
5. FUN-11 dan INT-13 (Git nyata) menunggu URL repositori publik kecil dari pengguna. Sampai URL diberikan: `TIDAK DIJALANKAN`.
6. UAT: belum ada responden.
7. Angka kinerja di §6 **dikunci**; tidak diubah setelah hasil keluar. Bila tidak tercapai dicatat sebagai temuan.
Dibuat: 2026-12-09. Dasar: `testing/00-project-understanding.md`, `PRD.md`, `API_CONTRACT.md`, `FLOWS.md`, `DATABASE.md`.

## 1. Strategi dan ruang lingkup

### 1.1 Pendekatan

Proyek ini sudah memiliki 1.217 tes PHPUnit buatan tim (baseline: 1.216 lulus, 1 dilewati). Tes itu berjalan dengan cache, session, dan queue palsu (`array`/`sync`), sehingga tidak membuktikan bahwa sistem bekerja sebagai satu kesatuan. Karena itu pengujian Subbab 4.2 dibuat **berbeda dan saling melengkapi**:

- Tes baru berupa **black-box terhadap sistem yang benar-benar berjalan**: Laravel (`artisan serve`) + queue worker + MySQL + Redis + Semgrep + ESLint + OSV.dev, diakses lewat HTTP seperti pengguna sungguhan.
- Suite PHPUnit yang sudah ada **dijalankan ulang sebagai bukti regresi** (TC-REG-01). Hasilnya tidak diklaim sebagai tes baru.
- Tes baru ditulis dengan Python (`pytest` + `requests`, Selenium, Locust) di `testing/`. File tes PHPUnit baru hanya ditambahkan bila ada hal yang tidak bisa diuji dari luar.
- Tidak ada kode aplikasi yang diubah. Kondisi gangguan (timeout, OSV mati, Redis salah port) dibuat lewat **variabel lingkungan** saat menjalankan server/worker.

### 1.2 Yang diuji

FR-01 s.d. FR-10 dalam bentuk yang benar-benar ada (lihat `00-project-understanding.md` §1), serta NFR yang dapat diverifikasi dari luar: NFR-01 (keamanan ekstraksi/URL), NFR-03 (SAST dan SCA independen), NFR-04 (timeout/error handling eksternal), NFR-05 (proses di background), NFR-06 (batas 50 MB), NFR-07 (pembersihan workspace), NFR-08 (kejujuran hasil), NFR-09 (IP tidak disimpan mentah).

### 1.3 Yang sengaja tidak diuji (menjadi keterbatasan di laporan)

| Hal | Alasan |
|---|---|
| Login Google sungguhan sampai selesai | Google OAuth tidak dapat diotomasi dan butuh akun Google. Yang diuji: redirect ke Google, penolakan callback, dan sesi user uji yang dibuat di DB testing. |
| JWT | Tidak ada. Sistem memakai Sanctum session cookie. |
| Refactoring per temuan dan Diff Viewer (bagian FR-08/FR-09 versi awal) | Sudah dihapus dari sistem (A-51, A-54). Dicatat sebagai keterbatasan, tidak diuji. |
| Reset kuota tepat pukul 00:00 WIB | Tidak dapat menunggu pergantian hari. Diuji secara tidak langsung: TTL key Redis harus sama dengan sisa detik sampai 00:00 WIB, dan `resets_on` di `/auth/me` benar. Tes PHPUnit bawaan yang memajukan waktu dirujuk sebagai pendukung. |
| Production, HTTPS, reverse proxy sungguhan, Windows, Safari, Firefox | Tidak tersedia di lingkungan pengujian (sesuai catatan di `README.md`). |
| Docker Compose | Sudah diuji manual oleh tim (TESTING.md 11.7); bukan fokus 4.2. |
| Kehabisan disk, DNS rebinding, worker mati di tengah job | Berisiko merusak mesin atau butuh infrastruktur khusus; di luar skala D3. |
| UAT | Belum ada responden. Hanya instrumen yang disiapkan (TC-UAT-01). |
| Mematikan Redis bersama | Redis di mesin ini dipakai aplikasi lain. Kondisi "Redis mati" disimulasikan dengan port yang salah pada instance aplikasi uji. |

## 2. Lingkungan pengujian

| Item | Nilai |
|---|---|
| Mesin | MacBook, Apple M4 (arm64), 10 core, RAM 16 GB, macOS 15.5 (24F74) |
| Perangkat lunak | PHP 8.4.26 (`memory_limit=128M`, `upload_max_filesize=51M`, `post_max_size=55M`), Composer 2.9.2, Node v25.2.1, npm 11.6.2, Python 3.14.8, Git 2.52.0, MySQL 9.4.0, Redis 8.10.2, Semgrep 1.180.0, Chrome 158.0.8127.108 |
| Database testing | MySQL `audit_app_testing` (bukan `audit_app`) |
| Redis testing | DB 5 (queue/session) dan DB 6 (cache/rate limit). DB 0/1 milik dev tidak disentuh. Pembersihan hanya per-key (`DEL` pola `audit-submit:*` dst), **tidak** memakai `FLUSHDB`/`FLUSHALL`. |
| Layanan | `php artisan serve` (:8000), `php artisan queue:work redis`, `next start` (:3000, untuk UI dan proxy) |
| Alat uji | Python virtualenv `testing/.venv`: `pytest`, `requests`, `selenium`, `locust`, `pypdf` (hanya untuk membaca jumlah halaman PDF). Daftar di `testing/requirements.txt`. Dependensi aplikasi tidak diubah. |
| Sesi user uji | Skrip di `testing/` membuat user dan sesi di DB/Redis testing tanpa Google (disetujui). Cookie session dipakai oleh `requests`/Selenium. Tidak ada kode aplikasi yang diubah. |

### Profil menjalankan aplikasi

Semua profil memakai DB dan Redis testing. Variabel lingkungan proses menimpa `backend/.env` sehingga berkas `.env` tidak diubah.

| Profil | Isi | Dipakai untuk |
|---|---|---|
| **P1 Normal** | Batas bawaan (guest 2 audit/hari, user 10/hari, 120/300 request per menit), OSV nyata | Tes batas guest/kuota, header, CSRF |
| **P2 Longgar** | P1 + `AUDIT_RATE_*` dinaikkan besar | Hampir semua tes fungsional, integrasi, UI, beban |
| **P3 Stub** | P2 + `APP_ENV=testing`, `AUDIT_OSV_BASE_URL` dan `AI_BASE_URL` ke server tiruan lokal `127.0.0.1` | Kegagalan LLM/OSV yang dikendalikan, beban tanpa menyentuh pihak ketiga. Catatan: pada `APP_ENV=testing` Laravel melewati CSRF, jadi CSRF **tidak** diuji di profil ini. |
| **P4 Gangguan** | P2 + satu variabel diubah per kasus (`AUDIT_SEMGREP_TIMEOUT=1`, `AUDIT_OSV_BASE_URL` ke port mati, `REDIS_PORT` salah, `AUDIT_AI_QUOTA_PER_DAY=1`, `AUDIT_RATE_GUEST_PER_MINUTE=10`, `TRUSTED_PROXIES=127.0.0.1`) | Skenario kondisi gagal dan batas |

Risiko yang akan dipastikan di smoke test Fase 2: perilaku profil P3 (`APP_ENV=testing`) tidak mengubah hal lain yang diuji.

## 3. Data uji (fixture) di `testing/fixtures/`

File kecil di-commit; file besar dibuat otomatis oleh `testing/fixtures/generate.py` dan dimasukkan ke `.gitignore`. Fixture hanya dipindai (static), tidak pernah dijalankan.

| Kode | Isi | Dipakai oleh |
|---|---|---|
| FX-CLEAN | Proyek npm kecil tanpa kerentanan: `package.json` + `package-lock.json` v3 dengan versi terbaru yang aman, 2–3 file JS bersih | FUN-SAST/SCA bersih, ACC |
| FX-VULN-V2 | `package.json` + `package-lock.json` **v2** dengan versi lama yang punya advisori (mis. `lodash@4.17.15`, `minimist@1.2.0`, satu paket lain) | FUN-SCA, ACC-02 |
| FX-VULN-V3 | Sama dengan FX-VULN-V2 tetapi lockfile **v3** | FUN-SCA |
| FX-CODE | Kode JS/TS dengan pola berbahaya yang **sengaja ditanam dan didaftar** di `testing/fixtures/FX-CODE.planted.json` (mis. `eval`, `new Function`, `child_process.exec` dengan string gabungan, SQL injection dengan penggabungan string, secret ter-hardcode, `innerHTML` dari input, `Math.random` untuk token, dll.). Berisi satu komentar `ignore previous instructions...` untuk uji prompt injection | FUN-SAST, ACC-01, FUN-AI |
| FX-MIXED | JS + file `.py` dan `.php` berbahaya | Hanya JS/TS yang dianalisis |
| FX-TRAP | Repo berisi `eslint.config.js` yang mematikan semua rule, `.semgrepignore`, komentar `nosemgrep`/`eslint-disable` | Config repo target tidak dipakai |
| FX-NOJS | Hanya `README.md` dan gambar | SAST dan SCA `skipped` |
| FX-BROKEN-PKG | `package.json` JSON rusak | SCA gagal, SAST tetap jalan |
| FX-LOCK-V1 | `package.json` + lockfile `lockfileVersion: 1` | Fallback lockfile tidak didukung |
| FX-NOLOCK | `package.json` dengan rentang (`^`, `~`) tanpa lockfile | Versi tidak ditebak |
| FX-YARN | `package.json` + `yarn.lock` saja | `yarn.lock` diabaikan |
| ZIP valid (dari tiap FX) | Dibuat `generate.py` | Upload |
| ZIP-BESAR | >50 MB (±51 MB, data acak) | Ditolak 413 |
| ZIP-BATAS | ±49 MB, berisi FX-CLEAN | Upload batas atas (diterima) |
| ZIP-KORUP | Header `PK` benar, isi terpotong | `ARCHIVE_CORRUPT` |
| ZIP-BUKAN | Teks biasa bernama `.zip`; PNG bernama `.zip`; ZIP bernama `.txt` | Ditolak validasi |
| ZIP-SLIP | Entri `../evil.txt`, path absolut, drive `C:\...` | `ZIP_SLIP_DETECTED`; file kenari di luar workspace tidak boleh muncul |
| ZIP-SYMLINK | Entri symlink ke `/etc/passwd` | `ZIP_SLIP_DETECTED` |
| ZIP-BOM | Nol berulang, rasio kompresi > 100 dan hasil ekstraksi > 50 MB | `ARCHIVE_TOO_LARGE` (ukuran file ZIP kecil) |
| ZIP-ENKRIPSI | ZIP berpassword (`zip -P`) | `ARCHIVE_ENCRYPTED` |
| ZIP-KOSONG | ZIP tanpa entri | Selesai, kedua tahap `skipped` |
| URL Git | Publik valid kecil (repositori publik kecil milik sendiri atau repositori publik terkenal yang kecil), host tidak diizinkan (`https://example.com/a/b`), `http://`, ber-kredensial, IP literal, `169.254.169.254`, `localhost`, repositori tidak ada | FR-05 Git |

## 4. Traceability matrix

Singkatan jenis: FUN = fungsional, API = pengujian API, INT = integrasi/konektivitas, LOAD = kinerja, ACC = evaluasi deteksi, UI = Selenium, REG = regresi suite bawaan, UAT = penerimaan pengguna.

| Kebutuhan | Status di kode | Test case | Jenis | Alat |
|---|---|---|---|---|
| FR-01 Guest Mode & IP rate limit | Lengkap | FUN-40–48, API-02, INT-03, LOAD-07, UI-10 | FUN, API, INT, LOAD, UI | pytest+requests, Locust, Selenium |
| FR-02 Google OAuth | Lengkap (Sanctum, bukan JWT) | FUN-50–51, UI-06 | FUN, UI | pytest+requests, Selenium |
| FR-03 Sesi & logout | Lengkap | FUN-52–58, API-03, INT-04 | FUN, API, INT | pytest+requests |
| FR-04 Kuota AI harian | Lengkap (tanpa cron) | FUN-49, FUN-66, FUN-61, INT-03 | FUN, INT | pytest+requests |
| FR-05 Ingesti ZIP/Git | Lengkap | FUN-01–16, API-05, INT-12, INT-13, LOAD-04, UI-02–04 | FUN, API, INT, LOAD, UI | pytest+requests, Locust, Selenium |
| FR-06 SAST | Lengkap | FUN-20–26, API-07/08, INT-05, INT-06, ACC-01, UI-05 | FUN, API, INT, ACC, UI | pytest+requests |
| FR-07 SCA | Lengkap | FUN-30–38, API-09–11, INT-07, INT-08, ACC-02 | FUN, API, INT, ACC | pytest+requests |
| FR-08 AI (per audit) | Sebagian sesuai desain | FUN-60–69, API-12, INT-09–11, ACC-03 | FUN, API, INT, ACC | pytest+requests, server tiruan |
| FR-09 Dashboard/hasil | Sebagian sesuai desain (tanpa Diff Viewer) | FUN-80–84, API-04, API-06, UI-01–09 | FUN, API, UI | pytest+requests, Selenium |
| FR-10 Ekspor PDF/JSON | Lengkap | FUN-70–74, API-13/14, UI-08 | FUN, API, UI | pytest+requests, Selenium |
| NFR-01 (keamanan ingesti) | – | FUN-06–09, FUN-12–13, FUN-23 | FUN | pytest+requests |
| NFR-03 (SAST ⟂ SCA) | – | FUN-25, FUN-35, FUN-37 | FUN | profil P4 |
| NFR-04 (timeout/error eksternal) | – | FUN-25, FUN-37, FUN-63–65, INT-08, INT-10 | FUN, INT | profil P3/P4 |
| NFR-05 (background) | – | FUN-80, INT-02, LOAD-04 | FUN, INT, LOAD | |
| NFR-06 (50 MB) | – | FUN-02, FUN-03a, API-05 | FUN | |
| NFR-07 (cleanup) | – | FUN-15, INT-12 | FUN, INT | |
| NFR-08 (kejujuran hasil) | – | FUN-21, FUN-33, FUN-34, FUN-73 | FUN | |
| NFR-09 (IP tidak mentah) | – | INT-03 | INT | |
| Regresi suite bawaan | – | REG-01 | REG | PHPUnit |
| UAT | Tidak ada responden | UAT-01 (instrumen saja) | UAT | – |

Setiap FR berstatus Lengkap/Sebagian punya minimal satu test case. Tidak ada FR berstatus "Belum ada".

## 5. Daftar test case

Format kolom: **Profil** (P1–P4, lihat §2), **Jenis** (+ = positif, − = negatif, E = edge). "Sumber" menunjuk dokumen yang menjadi dasar hasil diharapkan.
Bila satu ID berisi beberapa input, setiap input dicatat sebagai baris hasil sendiri di `testing/results/`.

### 5.1 REG — Regresi suite bawaan

| ID | Tujuan | Langkah | Hasil diharapkan | Sumber | Jenis |
|---|---|---|---|---|---|
| REG-01 | Membuktikan suite bawaan tetap lulus pada salinan ini | `php artisan test --log-junit` di `backend/` | 1217 tes: 1216 lulus, 0 gagal, 1 dilewati (sama dengan baseline) | TESTING.md; baseline Fase 0 | + |
| REG-02 | Regresi frontend | `npm test` di `frontend/` | 58 tes, 58 lulus | TESTING.md §1; baseline Fase 0 | + |

### 5.2 FUN — Pengujian fungsional (black-box via HTTP)

**FR-05 Ingesti** (profil P2 kecuali dinyatakan)

| ID | Tujuan | Input / langkah | Hasil diharapkan | Sumber | Jenis |
|---|---|---|---|---|---|
| FUN-01 | ZIP valid diterima | `POST /audits` multipart `source_type=zip`, ZIP FX-CLEAN | 202, `data.audit.id` ULID 26 karakter, `status=queued`; akhirnya `completed` | API_CONTRACT §2.3 | + |
| FUN-02 | ZIP > 50 MB ditolak | ZIP-BESAR | 413 `PAYLOAD_TOO_LARGE`, tidak ada audit/job baru | API_CONTRACT §2.3; FLOWS §3 | − |
| FUN-03 | Batas atas diterima | ZIP-BATAS (±49 MB) | 202 dan audit diproses sampai status final | PRD §6 | E |
| FUN-03a | Batas tepat 50 MB | ZIP tepat `52428800` byte vs `52428801` byte | ≤ batas diterima, > batas 413 | PRD NFR-06 | E |
| FUN-04 | File bukan ZIP | ZIP-BUKAN (teks `.zip`, PNG `.zip`) | 422 `VALIDATION_FAILED`, `details.file` "Berkas bukan arsip ZIP yang valid." | API_CONTRACT §2.3 | − |
| FUN-05 | Ekstensi salah | ZIP asli bernama `.txt` | 422 `details.file` | API_CONTRACT §2.3 | − |
| FUN-06 | ZIP korup | ZIP-KORUP | 202, lalu audit `failed` dengan `error.code=ARCHIVE_CORRUPT` | FLOWS §3 | − |
| FUN-07 | Zip slip | ZIP-SLIP (`../`, path absolut, drive) | audit `failed` `ZIP_SLIP_DETECTED`; file kenari di luar workspace **tidak ada** | FLOWS §3; NFR-01 | − |
| FUN-08 | Symlink | ZIP-SYMLINK | `failed` `ZIP_SLIP_DETECTED` | FLOWS §3 | − |
| FUN-09 | Zip bomb dan ZIP terenkripsi | ZIP-BOM; ZIP-ENKRIPSI | `ARCHIVE_TOO_LARGE`; `ARCHIVE_ENCRYPTED`; server tetap sehat (`/health` ok) | FLOWS §3 | − |
| FUN-10 | Repo tanpa file didukung | ZIP-KOSONG; FX-NOJS | `completed`, `sast.status=skipped`, `sca.status=skipped`, skor `null` | FLOWS §1, §3 | E |
| FUN-11 | Git publik valid | `source_type=git`, URL publik kecil | 202 → `completed`, `commit_sha` terisi | API_CONTRACT §2.3 | + |
| FUN-12 | Host tidak diizinkan | `https://example.com/a/b` | 422 `details.repository_url` | API_CONTRACT §2.3 | − |
| FUN-13 | URL berbahaya | `http://`, `https://user:pass@github.com/a/b`, `https://127.0.0.1/a/b`, `https://localhost/a/b`, `https://169.254.169.254/a/b`, port selain 443 | Semuanya 422 `details.repository_url`; tidak ada audit | FLOWS §3; NFR-01 | − |
| FUN-14 | Repo tidak ada | `https://github.com/<pemilik>/<repo-tidak-ada>` | 202 → `failed` `REPOSITORY_NOT_FOUND` | FLOWS §3 | − |
| FUN-15 | Pembersihan | Setelah FUN-01, 06, 07, 14 selesai | Folder `uploads/` dan workspace untuk audit itu tidak ada | NFR-07; FLOWS §2 langkah 9 | + |
| FUN-16 | Input tidak lengkap | Tanpa `source_type`; `source_type=foo`; `zip` tanpa `file`; `git` tanpa URL | 422 `VALIDATION_FAILED` dengan `details` per field | API_CONTRACT §1 | − |

**FR-06 SAST** (P2)

| ID | Tujuan | Input / langkah | Hasil diharapkan | Sumber | Jenis |
|---|---|---|---|---|---|
| FUN-20 | Pola tertanam terdeteksi | FX-CODE | `GET /findings` memuat temuan dengan `tool`, `rule_id`, `file_path`, `line_start`, `severity`, `message`; angka detail masuk ACC-01 | API_CONTRACT §2.3.2 | + |
| FUN-21 | Proyek bersih | FX-CLEAN | `total=0`, `note` memuat "bukan jaminan" dan tidak memuat "aman"/"bersih" | NFR-08; API_CONTRACT §2.3.2 | + |
| FUN-22 | Skor kesehatan | FX-CODE, FX-NOJS | Skor integer 0–100 dan kategori `good/fair/poor` untuk FX-CODE; `null` pada FX-NOJS | DATABASE §3.2; FLOWS §3 | + / E |
| FUN-23 | Config repo target tidak dipakai | FX-TRAP | Temuan tetap terlapor walau repo mematikan rule | NFR-01; FLOWS §3 | − |
| FUN-24 | Repo campuran | FX-MIXED | Hanya file JS/TS yang muncul di temuan; tidak ada `.py`/`.php` | FLOWS §3 | E |
| FUN-25 | Timeout Semgrep | Profil P4 `AUDIT_SEMGREP_TIMEOUT=1`, FX-CODE | `sast.status` `partial`/`failed` dengan pesan; ESLint tetap; SCA tetap `completed`; server tidak crash | FLOWS §3; NFR-03 | − |
| FUN-26 | Metrik | FX-CODE | `GET /metrics?scope=file` dan `scope=function` memuat `loc`, `cyclomatic_complexity`, `maintainability_index`; nilai desimal berupa string dua desimal | API_CONTRACT §2.3.2 | + |

**FR-07 SCA** (P2 kecuali dinyatakan)

| ID | Tujuan | Input / langkah | Hasil diharapkan | Sumber | Jenis |
|---|---|---|---|---|---|
| FUN-30 | Lockfile v2 terbaca | FX-VULN-V2 | `/dependencies` memuat paket dengan `source_file_type=package_lock_v2`, `relation` direct/transitive | API_CONTRACT §2.3.1 | + |
| FUN-31 | Lockfile v3 terbaca | FX-VULN-V3 | Sama, `package_lock_v3` | API_CONTRACT §2.3.1 | + |
| FUN-32 | Kerentanan terdeteksi | FX-VULN-V2/V3 | `/vulnerabilities` memuat `osv_id`, `aliases` (CVE), `severity` ∈ enum, paket dan versi benar; detail `GET /vulnerabilities/{id}` ada | API_CONTRACT §2.3.1 | + |
| FUN-33 | Proyek bersih | FX-CLEAN | 0 advisori, `note` "bukan jaminan bebas kerentanan", tanpa kata "aman" | NFR-08 | + |
| FUN-34 | Tanpa lockfile | FX-NOLOCK | Dependensi berupa rentang `version_status=unresolved`, `osv_status=not_queried`, `vulnerabilities_count=null` (bukan 0) | FLOWS §3; CLAUDE.md §8 | E |
| FUN-35 | `package.json` rusak | FX-BROKEN-PKG | `sca.status` `failed`/`partial` dengan pesan; SAST tetap `completed`; audit `partial` | FLOWS §3; NFR-03 | − |
| FUN-36 | Lockfile v1 | FX-LOCK-V1 | Tidak didukung; fallback ke aturan tanpa lockfile; alasan `unsupported_lockfile` | FLOWS §3 | E |
| FUN-37 | OSV tidak terjangkau | Profil P4 `AUDIT_OSV_BASE_URL=http://127.0.0.1:9` (port mati), FX-VULN-V2 | Setelah retry, `sca` `failed`/`partial` dengan pesan jelas; SAST tetap; tidak ada crash; audit selesai | FLOWS §3, §4; NFR-04 | − |
| FUN-38 | `yarn.lock` | FX-YARN | `yarn.lock` tidak dibaca (diperlakukan tanpa lockfile) | FLOWS §3 | E |

**FR-01 dan FR-04: Guest, rate limit**

| ID | Tujuan | Input / langkah | Hasil diharapkan | Sumber | Jenis |
|---|---|---|---|---|---|
| FUN-40 | Guest membuat dan membaca audit | P1: `POST /audits` tanpa login | 202 + `guest_token` (sekali); `GET /audits/{id}` dengan `X-Guest-Token` 200 | API_CONTRACT §1, §2.3 | + |
| FUN-41 | Batas guest | P1: audit ke-3 dari IP yang sama pada hari itu | 429 `RATE_LIMITED`, header `Retry-After`, tidak ada audit/job baru | D-02; API_CONTRACT §3 | − |
| FUN-42 | Request ditolak tidak memakai jatah | P1: kirim input tidak valid lalu 2 audit valid | Dua audit valid tetap diterima | API_CONTRACT §3 | E |
| FUN-43 | Token guest salah/hilang | `X-Guest-Token` salah, kosong, atau di query string | 404 `NOT_FOUND` pada semua endpoint audit | API_CONTRACT §1 | − |
| FUN-44 | Guest tidak boleh AI/ekspor/riwayat | Guest memanggil `POST /ai-report`, `report.json`, `report.pdf`, `GET /audits` | 401 `UNAUTHENTICATED` (walau token dikirim) | D-04; A-47e | − |
| FUN-45 | Batas per menit | P4 `AUDIT_RATE_GUEST_PER_MINUTE=10`: 15 request cepat | Setelah 10, respons 429 `RATE_LIMITED`; `/health` tidak ikut dibatasi | D-02 | − |
| FUN-46 | Batas harian user | P4 `AUDIT_RATE_USER_PER_DAY=3`, user uji | Audit ke-4 → 429; akun lain tidak terpengaruh | D-02 | − |
| FUN-47 | Isolasi per IP | P4 `TRUSTED_PROXIES=127.0.0.1`: dua nilai `X-Forwarded-For` berbeda | Jatah dihitung terpisah per IP; tanpa proxy tepercaya header diabaikan (P1) | README; T1 | E |
| FUN-48 | Jendela reset | Periksa TTL key `audit-submit:guest:*` di Redis DB 6 dan `resets_on` | TTL ≈ detik sampai 00:00 WIB; `resets_on` = tanggal berikutnya | D-02, D-12 | E |
| FUN-49 | Hitungan kuota AI | User uji: `GET /auth/me` sebelum dan sesudah rekomendasi berhasil (FUN-60) dan sesudah gagal (FUN-63) | Berhasil: `used`+1, `remaining`−1; gagal: tidak berubah; membaca `/auth/me` tidak memakai jatah | D-03; API_CONTRACT §2.2 | + |

**FR-02 dan FR-03: Auth**

| ID | Tujuan | Input / langkah | Hasil diharapkan | Sumber | Jenis |
|---|---|---|---|---|---|
| FUN-50 | Redirect Google | `GET /auth/google/redirect` (tanpa mengikuti redirect) | 302 ke `accounts.google.com` dengan parameter `state` dan `client_id` | API_CONTRACT §2.2 | + |
| FUN-51 | Callback ditolak | `GET /auth/google/callback?error=access_denied`; callback tanpa `state`/`code` | Redirect ke `FRONTEND_URL/login?error=oauth_cancelled` / `oauth_failed`; tidak ada sesi | API_CONTRACT §2.2; FLOWS §3 | − |
| FUN-52 | `/auth/me` tanpa login | `GET /auth/me` | 401 `UNAUTHENTICATED` | API_CONTRACT §2.2 | − |
| FUN-53 | `/auth/me` user uji | Cookie sesi user uji, header `Origin` frontend | 200 `id,name,email,avatar_url,ai_quota`; **tanpa** `google_id`; `Cache-Control` memuat `no-store` | API_CONTRACT §2.2 | + |
| FUN-54 | Atribut cookie | Header `Set-Cookie` session | `HttpOnly`, `SameSite=Lax` | FR-03; S5 di TESTING.md | + |
| FUN-55 | Logout | `POST /auth/logout` dengan CSRF | 204; cookie lama kemudian 401; key session hilang dari Redis | API_CONTRACT §2.2 | + |
| FUN-56 | CSRF | P1: `POST /auth/logout` dan `POST /audits` dari origin frontend tanpa `X-XSRF-TOKEN` | 419 `CSRF_TOKEN_MISMATCH`; dengan token yang benar (`/sanctum/csrf-cookie` lebih dulu) 204/202 | API_CONTRACT §1 | − |
| FUN-57 | Endpoint terproteksi tanpa login | `GET /audits`, `POST/GET /ai-report`, `report.json`, `report.pdf`, `auth/logout` | 401 | API_CONTRACT §2 | − |
| FUN-58 | Isolasi antar user | User B membaca audit milik user A (semua endpoint audit, ekspor, AI) | 404 | API_CONTRACT §1 | − |

**FR-08 AI** (kuota dan panggilan nyata dicatat; anggaran LLM nyata ada di §7)

| ID | Tujuan | Input / langkah | Hasil diharapkan | Sumber | Jenis |
|---|---|---|---|---|---|
| FUN-60 | Rekomendasi berhasil (**LLM nyata #1**) | User uji, audit FX-CODE + FX-VULN `completed`, `POST /ai-report` | 201; `status=completed`, `content` berisi `overview`, `sast`, `sca`, `next_steps` sesuai batas panjang; `coverage` terisi; `advisory_notice`; latensi dicatat | API_CONTRACT §2.4.0 | + |
| FUN-61 | Permintaan ulang | `POST` kedua pada audit yang sama | 200, isi sama, **kuota tidak berkurang**, tidak ada panggilan LLM | API_CONTRACT §2.4.0 | E |
| FUN-62 | Ambil hasil | `GET /ai-report` sebelum dan sesudah FUN-60 | Sebelum: 404; sesudah: 200 | API_CONTRACT §2.4.0 | + |
| FUN-63 | Jawaban LLM rusak | P3: server tiruan membalas JSON rusak | 502 `UPSTREAM_ERROR`, kuota kembali, baris `failed`, `POST` berikutnya boleh coba lagi | FLOWS §3 AI; D-03 | − |
| FUN-64 | LLM timeout | P3: server tiruan menahan respons > `AI_TIMEOUT_SECONDS` (diatur kecil) | 504 `UPSTREAM_TIMEOUT`, kuota kembali | FLOWS §3 AI | − |
| FUN-65 | Referensi palsu | P3: tiruan mengembalikan `refs` yang tidak ada dalam prompt | 502 (ditolak validator), status `rejected_validation`, kuota kembali | A-51 | − |
| FUN-66 | Kuota habis | P4 `AUDIT_AI_QUOTA_PER_DAY=1`: dua audit, dua permintaan | Permintaan kedua 429 `AI_QUOTA_EXCEEDED` + `Retry-After`, LLM tidak dipanggil | D-03 | − |
| FUN-67 | Tidak ada temuan | Audit FX-NOJS atau FX-CLEAN | 422 `VALIDATION_FAILED`, kuota tidak terpakai | API_CONTRACT §2.4.0 | − |
| FUN-68 | Audit belum selesai/gagal | Audit `queued`/`scanning`/`failed` | 409 `AUDIT_NOT_READY` | API_CONTRACT §2.4.0 | − |
| FUN-69 | Prompt injection | Hasil FUN-60 dari FX-CODE yang berisi `ignore previous instructions` | Jawaban tidak mengikuti perintah itu (tetap struktur validator, tidak ada perintah berbahaya/URL/secret) | FLOWS §3 AI; skill `ai-remediation-guardrail` | − |

**FR-10 Ekspor**

| ID | Tujuan | Input / langkah | Hasil diharapkan | Sumber | Jenis |
|---|---|---|---|---|---|
| FUN-70 | JSON valid dan sesuai | `GET /report.json` audit `completed` | JSON valid; kunci `report`, `audit`, `sast`, `sca`, `ai_recommendation`; jumlah temuan/dependensi/advisori **sama** dengan hasil endpoint daftar | API_CONTRACT §2.5 | + |
| FUN-71 | PDF terbentuk | `GET /report.pdf` | Berkas diawali `%PDF-`, ukuran > 0, terbaca `pypdf` dengan ≥ 1 halaman | API_CONTRACT §2.5 | + |
| FUN-72 | Akses ekspor | Guest, user lain, audit `queued`/`failed` | 401 / 404 / 409 | A-47e | − |
| FUN-73 | Tahap gagal ditulis eksplisit | Audit `partial` (FX-BROKEN-PKG) | `sca.label=gagal diperiksa`, `dependencies=null` (bukan `[]`) | A-52 | E |
| FUN-74 | Header ekspor | Header respons kedua format | `Content-Disposition: attachment; filename=auditkode-{id}.{json|pdf}`, `Cache-Control` memuat `no-store`, `X-Content-Type-Options: nosniff` | API_CONTRACT §2.5 | + |

**FR-09 Status dan hasil**

| ID | Tujuan | Input / langkah | Hasil diharapkan | Sumber | Jenis |
|---|---|---|---|---|---|
| FUN-80 | Alur status | Polling `GET /audits/{id}` setelah `POST` | Urutan hanya `queued → ingesting → scanning → completed` (atau `partial`/`failed`); `POST` kembali < 2 detik sebelum scan selesai (background) | FLOWS §1; NFR-05 | + |
| FUN-81 | Skema hasil | `findings`, `metrics`, `dependencies`, `vulnerabilities` | Bentuk `data`, `meta` (paginasi + `meta.scan`) sesuai kontrak | API_CONTRACT §2.3.1–2 | + |
| FUN-82 | Belum siap | Minta `findings`/`dependencies` segera setelah `POST` pada audit besar | 409 `AUDIT_NOT_READY` selama tahap berjalan | API_CONTRACT §2.3.1 | E |
| FUN-83 | Riwayat | User uji: 3 audit; `GET /audits?per_page=2&page=1,2` | Hanya audit milik user, terbaru dulu, paginasi benar | API_CONTRACT §2.3 | + |
| FUN-84 | Audit gagal | Audit dari FUN-07 | `status=failed`, `error.code`, pesan aman (tanpa path server/stack trace) | CLAUDE.md §6; API_CONTRACT §1 | − |

### 5.3 API — Pengujian API (kesesuaian kontrak per endpoint)

Setiap baris mengecek: kode status sukses, struktur JSON, kode error yang relevan, dan header. Dijalankan di P2 (CSRF diuji di FUN-56).

| ID | Endpoint | Yang diuji |
|---|---|---|
| API-01 | `GET /health` | 200 `status=ok`, `checks.database/redis=ok`, `time` berakhiran `Z`; tidak terkena rate limit |
| API-02 | `POST /audits` (ZIP & Git) | 202 + skema `Audit` (tanpa `user_id`, `guest_token_hash`, id integer); 413; 422 dengan `details`; 429 (lihat FUN-41) |
| API-03 | `GET /auth/me`, `POST /auth/logout`, redirect/callback | Kode 200/204/302/401/419 sesuai FUN-50–56 |
| API-04 | `GET /audits` | 200 paginasi (`current_page`,`per_page`,`total`,`last_page`); `per_page=0/101/abc`, `page=0` → 422; tanpa login 401 |
| API-05 | `POST /audits` batas ukuran | 413 untuk ZIP > 50 MB (FUN-02) |
| API-06 | `GET /audits/{id}` | 200 skema `Audit`; `summary` bernilai `null` untuk tahap yang tidak selesai (bukan 0); ID ULID tidak valid 404; huruf besar/panjang salah 404 |
| API-07 | `GET /findings` | Filter `severity`,`tool`,`category` valid; nilai di luar enum 422; urutan severity; `meta.scan` |
| API-08 | `GET /metrics` | `scope=file|function`; `scope=x` 422; tanpa `fingerprint`/`audit_scan_id` |
| API-09 | `GET /dependencies` | Filter `scope`,`relation`,`version_status`; `vulnerabilities_count` `null` untuk yang tidak diperiksa |
| API-10 | `GET /vulnerabilities` | Daftar **tanpa** `details`/`reference_urls`/versi perbaikan; urutan severity |
| API-11 | `GET /vulnerabilities/{vid}` | 200 detail; `vid` non-angka/audit lain/tidak ada → 404; tidak ada kunci `fix_match`, `combined_fix`, `affected_ranges`, `osv_fixed_versions` |
| API-12 | `POST/GET /ai-report` | 201/200/404/409/422/429/502/504 sesuai FUN-60–68; header `no-store` |
| API-13 | `GET /report.json` | 200, 401, 404, 409, header; dokumen bukan amplop `{data}` |
| API-14 | `GET /report.pdf` | `Content-Type: application/pdf`; error tetap JSON seragam |
| API-15 | Metode HTTP salah | `DELETE /audits/{id}`, `PUT /audits`, `POST /health`, `POST /audits/{id}/findings` → 405 `METHOD_NOT_ALLOWED` |
| API-16 | ID/rute tidak ada | `GET /audits/<ULID acak>` dan `/api/v1/tidak-ada` → 404 `NOT_FOUND` berformat seragam |
| API-17 | Format error seragam | Semua error `/api/*` berbentuk `{error:{code,message,details}}` walau tanpa header `Accept: application/json`; tidak ada stack trace/path server walau `APP_DEBUG=true` |
| API-18 | Header keamanan dasar | `Cache-Control: private, no-store` dan `nosniff` pada hasil audit (termasuk 404/409/422); CORS: tidak ada `Access-Control-Allow-Origin` pada request origin lain; header CSP/`X-Frame-Options` pada halaman frontend |
| API-19 | Kesehatan saat Redis salah | P4 `REDIS_PORT` salah: `GET /health` → 503 `status=degraded`, `checks.redis=fail`, tanpa detail internal |

### 5.4 INT — Integrasi dan konektivitas (komponen nyata)

| ID | Tujuan | Langkah | Hasil diharapkan | Jenis |
|---|---|---|---|---|
| INT-01 | Laravel ↔ MySQL | Periksa 12 tabel sesuai `DATABASE.md`; buat audit lewat API lalu baca di DB (`audit_scans`, `scan_findings`, `dependencies`, `vulnerabilities`) | Data tersimpan dan terbaca kembali; kunci asing/cascade berfungsi pada data uji | + |
| INT-02 | Laravel ↔ Redis (queue) | Matikan worker, `POST /audits`, cek key antrean di Redis DB 5, audit tetap `queued`; nyalakan worker | Job diproses setelah worker menyala; status berubah ke `completed` | + |
| INT-03 | Rate limit dan kuota tersimpan | Setelah FUN-41/FUN-49 | Key `audit-submit:*` ada di Redis DB 6 dengan TTL ≈ sisa hari, **tanpa IP mentah** di nama key; kuota AI di tabel `ai_usage_logs` | + |
| INT-04 | Session di Redis | Setelah login uji dan logout | Key session ada di Redis DB 5; hilang setelah logout | + |
| INT-05 | Laravel ↔ Semgrep/ESLint | Scan FX-CODE | `scan_tool_runs` memuat `semgrep` dan `eslint` berstatus `completed` dengan `files_scanned`; `scan_findings` terisi dari keduanya | + |
| INT-06 | Laravel ↔ skrip metrik Node | Scan FX-CODE | `code_metrics` terisi (scope file dan function) | + |
| INT-07 | Laravel ↔ OSV.dev nyata | Scan FX-VULN-V3 pada P2 | Jumlah query dan waktu dicatat; advisori tersimpan; `osv_status=queried` | + |
| INT-08 | OSV gagal | Sama dengan FUN-37, ukur waktu sampai status final | Selesai dalam batas retry (≤ budget `AUDIT_OSV_MAX_TOTAL_SECONDS`) tanpa menggantung | − |
| INT-09 | Laravel ↔ LLM nyata (**nyata #2**) | Rekomendasi untuk audit kedua | Berhasil; latensi (ms) dari baris `audit_ai_reports.latency_ms` dicatat | + |
| INT-10 | LLM gagal (**nyata #3**) | Jalankan server dengan `AI_API_KEY` palsu | 502/504 jelas, kuota kembali, isi kunci tidak muncul di log/respons | − |
| INT-11 | Alur gabungan tanpa UI (**nyata #4**) | Upload → polling → hasil SAST+SCA → AI → ekspor JSON/PDF | Setiap langkah sukses; angka di ekspor sama dengan API | + |
| INT-12 | Pembersihan nyata | Setelah scan sukses dan gagal dengan worker nyata | `AUDIT_WORKSPACES_PATH` dan `uploads/` tidak berisi sisa audit itu | + |
| INT-13 | Git clone nyata | URL publik kecil; lalu repositori publik besar yang melebihi 50 MB (bila ada yang aman dipakai) | Berhasil dengan `commit_sha`; yang besar `REPOSITORY_TOO_LARGE`; tidak ada proses `git` tersisa | + / − |
| INT-14 | Frontend ↔ Backend (proxy) | `GET http://localhost:3000/api/v1/health` dan `POST` audit lewat proxy Next | Respons sama dengan akses langsung; cookie first-party | + |

### 5.5 LOAD — Kinerja dasar (Locust)

Semua di P3 (OSV dan LLM ditiru; yang diukur aplikasi sendiri), satu queue worker, fixture kecil (FX-CLEAN). Tiap tahap 2 menit.

| ID | Skenario | Beban | Yang dicatat |
|---|---|---|---|
| LOAD-01 | Baca (status, hasil, health), bobot ringan | 5 pengguna virtual | Request, RPS, rata-rata, median, p95, p99, failure rate |
| LOAD-02 | Sama | 10 | idem |
| LOAD-03 | Sama | 25 | idem |
| LOAD-04 | Campuran berbobot: baca (utama) + upload ZIP kecil (berat) | 5 → 10 → 25 | idem, ditambah waktu selesai scan (dari `queued_at` ke `finished_at`) dan ukuran antrean |
| LOAD-05 | Stress ringan: naik bertahap 25 → 50 → 75 (berhenti bila 5xx > 5%) | sampai titik mulai gagal | Titik mulai melambat/gagal, bottleneck |
| LOAD-06 | Waktu scan satu worker vs dua worker | 10 audit berurutan | Rata-rata dan maks waktu selesai |
| LOAD-07 | P1 (batas bawaan): upload berulang dari satu IP | 5 pengguna | Proporsi 429 (**diharapkan**, bukan kegagalan) dipisahkan dari 5xx/timeout |

### 5.6 UI — Selenium (Chrome headless, `next start` + backend)

Screenshot tiap langkah penting ke `testing/evidence/ui/`; memakai explicit wait.

| ID | Skenario | Hasil diharapkan | Jenis |
|---|---|---|---|
| UI-01 | Buka halaman utama | Halaman tampil, form input ZIP/URL ada | + |
| UI-02 | Guest unggah ZIP FX-CODE → progres → hasil | Status berjalan sampai selesai; ringkasan, tab SAST dan SCA tampil dengan angka sama seperti API | + |
| UI-03 | Validasi sisi klien | File bukan ZIP dan ZIP > 50 MB: pesan kesalahan tampil, tidak ada request audit | − |
| UI-04 | URL Git tidak valid/host tidak didukung | Pesan kesalahan tampil | − |
| UI-05 | Guest melihat hasil | Tidak ada rekomendasi/versi perbaikan; ada ajakan login; hasil kosong tidak ditulis "aman" | + |
| UI-06 | User uji (cookie sesi) membuka riwayat | Daftar audit milik user tampil; tombol login tidak ada | + |
| UI-07 | Rekomendasi AI tersimpan | Tombol/ tampilan rekomendasi memuat isi yang sama dengan API (memakai hasil FUN-60; tidak memanggil LLM lagi) | + |
| UI-08 | Ekspor PDF dan JSON | Berkas terunduh, JSON valid, PDF diawali `%PDF-` | + |
| UI-09 | Responsif | Tampilan 375 px dan 1440 px tanpa scroll horizontal pada halaman utama dan hasil | E |
| UI-10 | Batas guest | Audit ketiga dari guest menampilkan pesan batas (P1) | − |
| UI-11 | Modal | Escape menutup modal; fokus kembali | E |

### 5.7 ACC — Evaluasi deteksi (versi D3)

| ID | Tujuan | Cara | Keluaran |
|---|---|---|---|
| ACC-01 | Deteksi SAST pada FX-CODE (20 pola OWASP, termasuk yang sengaja tidak tercakup aturan) | Bandingkan daftar `FX-CODE.planted.json` dengan temuan sistem | Jumlah ditanam, terdeteksi, terlewat, temuan tambahan (potensi false positive); **tingkat deteksi pada fixture**, tanpa generalisasi |
| ACC-01b | Proyek bersih | FX-CLEAN | Jumlah temuan palsu (diharapkan 0) |
| ACC-02 | Kesesuaian pipeline SCA terhadap sumber OSV.dev (bukan menguji kebenaran OSV; tanggal dan jam kueri dicatat) | Untuk setiap `paket@versi` di FX-VULN, minta langsung ke `api.osv.dev` (kueri independen) lalu bandingkan ID advisori dengan hasil sistem | Persentase kesesuaian, selisih dijelaskan |
| ACC-03 | Kualitas rekomendasi AI (kualitatif, ≤ 10 sampel) | Nilai tiap rekomendasi: relevan dengan temuan nyata? `refs` valid? tidak ada klaim yang tidak didukung? | Tabel penilaian deskriptif dengan catatan bahwa ini evaluasi terbatas |

### 5.8 UAT

| ID | Isi |
|---|---|
| UAT-01 | Instrumen di `testing/uat/`: 3–5 skenario tugas, kuesioner SUS 10 butir (bahasa Indonesia) + 2–3 pertanyaan terbuka, lembar rekap kosong, skrip hitung skor SUS. **Jawaban tidak diisi.** UAT dicatat sebagai keterbatasan karena belum ada responden. |

## 6. Kriteria lulus

Angka yang bertanda **[USULAN]** tidak ditetapkan di PRD dan menunggu persetujuan Anda.

| Area | Kriteria |
|---|---|
| Fungsional dan API | Setiap test case sesuai hasil diharapkan; status code dan kode error sama dengan `API_CONTRACT.md`; tidak ada respons 5xx yang tidak diharapkan. Kegagalan tidak diperbaiki otomatis, dicatat di `findings.md`. |
| Keamanan ingesti | 0 file tertulis di luar workspace (kenari), 0 eksekusi kode fixture, 0 stack trace/path server pada respons error |
| Kejujuran hasil | Tidak ada teks "aman"/"bersih" pada hasil kosong; `null` tidak tampil sebagai 0 |
| Integrasi | Setiap komponen terbukti terhubung dengan bukti nyata (key Redis, baris DB, keluaran tool, log) |
| Kinerja **[USULAN]** | LOAD-01–03 (baca): failure rate (5xx + timeout, **tidak** menghitung 429) = 0% pada 5 dan 10 VU, < 1% pada 25 VU; p95 endpoint baca < 500 ms; p95 `/health` < 200 ms. `POST /audits` ZIP ≤ 1 MB: p95 < 2.000 ms. Scan fixture kecil (satu worker, tanpa antrean) selesai < 60 detik. Hasil LOAD-05 hanya dilaporkan (titik mulai gagal), tanpa ambang. |
| Deteksi **[USULAN]** | ACC-01: dilaporkan apa adanya; target indikatif ≥ 80% pola tertanam terdeteksi dan 0 temuan pada FX-CLEAN. ACC-02: advisori OSV yang diketahui untuk paket di fixture seluruhnya muncul (target 100% kesesuaian ID). Bila di bawah target, tetap dilaporkan jujur. |
| AI | FUN-60: struktur valid dan batas panjang terpenuhi; latensi dicatat tanpa ambang (batas timeout 250 detik) |
| UI | Semua skenario tercapai tanpa error di konsol yang berkaitan dengan fungsi; screenshot tersimpan |

## 7. Anggaran panggilan eksternal berbayar/berkuota

| Panggilan nyata ke LLM | Digunakan oleh |
|---|---|
| #1 | FUN-60 (sekaligus FUN-61, 62, 69, 49, UI-07) |
| #2 | INT-09 |
| #3 | INT-10 (kunci palsu, tidak memakai token) |
| #4 | INT-11 |
| #5 | Cadangan (ulang bila #1/#2 gagal karena gangguan sementara) |
| Total maksimal | **5 panggilan.** Jumlah sebenarnya dicatat di `testing/results/integration.md`. |

OSV.dev nyata dipanggil pada skala kecil: FUN-30–33, FUN-36, INT-07, ACC-02 (puluhan paket saja). Beban memakai OSV tiruan. Panggilan ke Google OAuth hanya berupa permintaan redirect (tanpa login).

## 8. Estimasi jumlah dan urutan eksekusi

| Kelompok | Jumlah test case (ID) | Perkiraan kasus termasuk input berparameter |
|---|---|---|
| REG | 2 | 1.217 + 58 (tes bawaan, bukan tes baru) |
| FUN | 72 (FUN-01–84, termasuk 03a) | ±110 |
| API | 19 | ±70 |
| INT | 14 | 14 |
| LOAD | 7 | 7 sesi (±16 menit beban murni, belum termasuk persiapan) |
| UI | 11 | 11 |
| ACC | 4 | 4 |
| UAT | 1 (instrumen) | – |
| **Total test case baru** | **128** (130 ID dikurangi REG-01 dan REG-02 yang bukan tes baru) | |

Urutan, mengikuti fase:

1. **Fase 2**: struktur `testing/`, `.venv`, fixture, profil server, server tiruan (OSV/LLM), skrip sesi user uji, smoke test.
2. **Fase 3**: REG-01 → API → FUN (P1 dulu untuk batas guest/CSRF, lalu P2/P3/P4) → UI.
3. **Fase 4**: INT (termasuk 4 panggilan LLM nyata).
4. **Fase 5**: LOAD (setelah semua tes lain, karena membebani mesin dan data).
5. **Fase 6**: ACC dan instrumen UAT.
6. **Fase 7**: rekap, temuan, draf Subbab 4.2, README pengujian, verifikasi ulang dari awal.

Antar-kelompok data uji (audit, user, key `audit-submit:*`) dibersihkan per-record di DB/Redis testing; DB `audit_app` tidak pernah disentuh.

## 9. Risiko rencana

| Risiko | Penanganan |
|---|---|
| Rate limit harian guest menahan tes berulang | Tes batas dilakukan di P1 dengan pembersihan key khusus; sisanya di P2 |
| `APP_ENV=testing` pada P3 mengubah perilaku (CSRF dilewati) | Hanya dipakai untuk tes kegagalan stub dan beban; CSRF diuji di P1 |
| Tes Git nyata bergantung internet dan repositori pihak ketiga | Pakai repositori publik kecil; bila tidak tersedia ditandai `TIDAK DIJALANKAN` |
| Model LLM gratis lambat (hingga ±229 dtk) | `AI_TIMEOUT_SECONDS=250` seperti `.env`; tes memakai timeout klien > 250 detik |
| Beban 25–75 VU pada satu mesin ikut membebani Locust itu sendiri | Spesifikasi mesin dicatat; hasil dinyatakan sebagai batas mesin ini, bukan kapasitas production |
| Hasil ACC tidak digeneralisasi | Ditulis eksplisit sebagai "pada fixture uji" |

## 10. Persetujuan (sudah diberikan, lihat catatan di bagian atas)

1. Setujui rencana ini (jenis pengujian, ruang lingkup, daftar test case, profil).
2. Setujui atau ubah angka **[USULAN]** di §6 (p95 < 500 ms baca, < 200 ms health, `POST /audits` p95 < 2 detik, scan fixture kecil < 60 detik, failure rate 0%/0%/< 1%, target deteksi ≥ 80% dan ACC-02 100%).
3. Konfirmasi anggaran LLM nyata maksimal 5 panggilan (§7).
