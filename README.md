# AI Code Security Audit Platform

Platform web untuk audit kualitas dan keamanan kode repositori: **SAST** untuk JavaScript/TypeScript (Semgrep, ESLint), **SCA** untuk paket Node.js/npm (via OSV.dev), dan **rekomendasi AI per audit** (SAST dan SCA sekaligus) serta laporan PDF/JSON.

> **Status proyek:** backend (Laravel 13) sudah mencakup audit management, ingestion, background job, SAST, SCA, login Google + session, rate limit, kuota AI, dan rekomendasi AI per audit (endpoint sinkron). Frontend (Next.js, `frontend/`) terhubung ke backend lewat proxy same-origin (audit, hasil SAST/SCA, riwayat, login, rekomendasi AI per audit, ekspor laporan); data contoh (`frontend/src/lib/mock.ts`) hanya untuk audit contoh. Laporan PDF dan JSON diunduh pemilik audit atau tamu pemegang guest token (tanpa rekomendasi AI) lewat tombol Ekspor di halaman audit (`GET /audits/{id}/report.pdf`, `/report.json`). Urutan dan status per item ada di `IMPLEMENTATION_ROADMAP.md`.

## Tim
| Anggota | Tanggung jawab |
|---|---|
| Muhamad Raihan Fauzan | SAST Engine & Core Authentication |
| Muhamad Yuki | SCA Engine & Repository Ingestion |
| Annisa Fadilla Efendi Harahap | AI Remediation, AI Tutor, Reporting & Access Control |

## Struktur Repository
```text
ai-code-security-audit-platform/
├── backend/     # Laravel 13 REST API (/api/v1)
│   └── tooling/ # ESLint, Semgrep rules, metrik milik platform (tepercaya)
├── frontend/    # Next.js App Router + Tailwind (UI AuditKode, terhubung ke API lewat proxy)
├── .claude/skills/
└── *.md         # dokumentasi
```

## Fitur
| Fitur | Endpoint |
|---|---|
| Health check | `GET /api/v1/health` |
| Buat audit (ZIP / URL Git publik) | `POST /api/v1/audits` |
| Detail dan riwayat audit | `GET /api/v1/audits/{id}`, `GET /api/v1/audits` |
| Hasil SAST | `GET /api/v1/audits/{id}/findings`, `/metrics` |
| Hasil SCA | `GET /api/v1/audits/{id}/dependencies`, `/vulnerabilities`, `/vulnerabilities/{vulnerabilityId}` |
| Login Google, profil, logout | `GET /api/v1/auth/google/redirect`, `/callback`, `GET /auth/me`, `POST /auth/logout` |
| Rekomendasi AI per audit (khusus user login, pemilik audit; A-51) | `POST /api/v1/audits/{id}/ai-report`, `GET /audits/{id}/ai-report` |
| Laporan JSON / PDF satu audit (khusus pemilik audit; tanpa AI/kuota) | `GET /api/v1/audits/{id}/report.json`, `/report.pdf` |

Kontrak lengkap: `API_CONTRACT.md`. Alur dan penanganan error: `FLOWS.md`.

## Menjalankan dengan Docker (laptop/demo)
Cukup Docker Desktop. Tidak perlu memasang PHP, MySQL, Redis, atau Semgrep. **Bukan untuk production.**

```bash
cp backend/.env.docker.example backend/.env.docker
docker compose run --rm --no-deps --build backend php artisan key:generate --show   # salin hasilnya ke APP_KEY
docker compose up --build                                                            # buka http://localhost:3000
```
- Login Google dan rekomendasi AI butuh `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, dan `AI_API_KEY` di `backend/.env.docker` (tidak di-commit).
- Matikan dulu `php artisan serve` dan `npm run dev` karena port 3000/8000 sama. Port lain: `DOCKER_FRONTEND_PORT`, `DOCKER_BACKEND_PORT`.
- Per bagian: `docker compose up --build` di `backend/` (backend, worker, MySQL, Redis) atau di `frontend/` (backend harus sudah jalan). Peringatan "orphan containers" wajar; **jangan** pakai `--remove-orphans`.
- Berhenti: `docker compose down`. Data tetap tersimpan; `down -v` **menghapus** database.
- Database Docker terpisah dari MySQL di laptop.
- Selalu pakai `--build` setelah mengubah kode. Build pertama bisa lama karena mengunduh sekitar beberapa GB.
- Login gagal dengan `InvalidStateException` di log: buka `http://localhost:3000` (bukan `127.0.0.1`), atau coba di jendela Incognito.
- Error `error getting credentials`: login ulang di Docker Desktop atau jalankan `docker logout`, lalu coba lagi.

## Prasyarat (tanpa Docker)
| Perangkat | Kegunaan |
|---|---|
| PHP 8.4 + Composer | Backend Laravel |
| Node.js (`^20.19`, `^22.13`, atau `>=24`) + npm | ESLint dan metrik di `backend/tooling`, frontend (`npm run dev` di `frontend/`) |
| MySQL | Database |
| Redis | Queue, cache, session |
| Git | Clone repositori publik |
| Semgrep | SAST JavaScript/TypeScript |

## Instalasi & Menjalankan
### Database MySQL (sekali per mesin)
Jalankan sebagai root MySQL (`mysql -u root -p`), ganti `<password>` dengan password pilihan Anda:
```sql
CREATE DATABASE audit_app         CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE audit_app_testing CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'audit_app'@'127.0.0.1' IDENTIFIED BY '<password>';
GRANT ALL PRIVILEGES ON audit_app.*         TO 'audit_app'@'127.0.0.1';
GRANT ALL PRIVILEGES ON audit_app_testing.* TO 'audit_app'@'127.0.0.1';
```
Lalu isi `DB_PASSWORD=<password>` di `backend/.env` (jangan di `.env.example`). Test memakai `audit_app_testing` (diatur di `phpunit.xml`) dengan kredensial yang sama dari `.env`.

| Error | Penyebab | Solusi |
|---|---|---|
| `Access denied for user 'audit_app'` | Password di `.env` salah / user belum dibuat | Periksa `DB_PASSWORD`, jalankan ulang SQL di atas |
| `Unknown database 'audit_app'` | Database belum dibuat | Jalankan `CREATE DATABASE` di atas |
| `Connection refused` (port 3306) | MySQL mati | `brew services start mysql` |
| `Connection refused` (port 6379) / error session | Redis mati | `brew services start redis` |

### Backend (setelah clone repository)
```bash
cd backend
composer install
(cd tooling && npm ci --ignore-scripts)   # ESLint & metrik milik platform
cp .env.example .env
php artisan key:generate
php artisan migrate
php artisan test
php artisan serve         # http://localhost:8000
```
Redis wajib berjalan karena session, cache, dan queue disimpan di Redis.

### Queue worker
Pemindaian audit hanya diproses jika worker berjalan di terminal terpisah:
```bash
cd backend
php artisan queue:work redis
```
Setiap `POST /api/v1/audits` mengirim satu `ProcessAuditJob`. Job yang di-dispatch saat worker mati tetap tersimpan di Redis dan diproses ketika worker dinyalakan. Setelah mengubah kode, jalankan `php artisan queue:restart` karena worker menyimpan kode lama di memori.

| Perintah | Kegunaan |
|---|---|
| `php artisan queue:work redis --stop-when-empty` | Proses semua job lalu berhenti |
| `php artisan queue:failed` | Daftar job yang gagal (tabel `failed_jobs`) |
| `php artisan queue:forget <uuid>` / `queue:flush` | Hapus satu / semua catatan job gagal |

Job **tidak** di-retry otomatis (`tries = 1`) agar repositori tidak dipindai ganda; audit yang gagal ditandai `failed` beserta kode errornya.

### Windows (diuji terbatas)
Diuji di Windows 11 (PHP 8.4, Semgrep 1.189.0 native, worker dijalankan dari PowerShell): audit dari upload ZIP selesai dengan Semgrep, ESLint, dan metrik `completed` (A-60). Hal lain belum diuji di Windows.
- Semgrep dipasang lewat `pip install semgrep`. Folder `Scripts` Python (berisi `semgrep.exe` dan `pysemgrep`) harus ada di `Path`; cek dengan `semgrep --version` di terminal baru.
- Environment worker dibekukan saat worker start. Setelah memasang Semgrep atau mengubah `Path`, hentikan worker lalu jalankan lagi dari terminal baru.
- Bila Semgrep benar-benar tidak terpasang, Windows memberi kode keluar 1, bukan 127, sehingga pesan "binary tidak ditemukan" tidak muncul.
- Jangan menyalin `backend/.env` dari mesin macOS/Linux. Hapus baris `AUDIT_WORKSPACES_PATH` dan `AUDIT_UPLOADS_PATH` (jangan hanya dikosongkan) agar memakai folder bawaan `storage/app/private`, lalu jalankan ulang worker; worker membaca `.env` hanya saat start.
- Audit dari URL Git: clone berhasil di Windows sejak A-61, tetapi berkas `.git` hasil clone bersifat read-only sehingga workspace audit **tidak terhapus** dan isi repositori tertinggal di `storage/app/private/workspaces` (belum diperbaiki). Untuk sekarang, utamakan upload ZIP atau hapus folder itu secara manual.

### Frontend
Di terminal terpisah:
```bash
cd frontend
npm ci
cp .env.example .env.local   # BACKEND_URL, default http://localhost:8000
npm run dev                  # http://localhost:3000
```
Aplikasi dibuka di `http://localhost:3000`. Jadi tiga proses harus berjalan: `php artisan serve`, `php artisan queue:work redis`, dan `npm run dev`.

### Login Google
1. Buat OAuth client di Google Cloud Console; redirect URI = nilai `GOOGLE_REDIRECT_URI`.
2. Isi `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` di `backend/.env`.
3. Autentikasi memakai Laravel Sanctum mode SPA (cookie session + CSRF). Dari origin frontend, panggil `GET /sanctum/csrf-cookie` lebih dulu, lalu kirim `X-XSRF-TOKEN` pada request mutasi (termasuk guest `POST /audits`).
4. `GET /auth/me` dan `POST /auth/logout` hanya mengenali session untuk request dari origin frontend; membuka URL-nya langsung di address bar menghasilkan `401`. CORS tidak diperlukan karena frontend memakai proxy same-origin.

## Konfigurasi Environment
Frontend memanggil backend lewat proxy Next (`frontend/next.config.ts`, rewrite `/api/v1/*` dan `/sanctum/csrf-cookie`); atur `BACKEND_URL` di `frontend/.env.local` (lihat `frontend/.env.example`). `FRONTEND_URL` di backend harus sama dengan origin frontend.

Semua secret disimpan di `backend/.env` / `frontend/.env.local` dan **tidak** di-commit. Template ada di `backend/.env.example`. Kode membaca nilai lewat `config()`, bukan `env()` langsung.

| Variabel | Kegunaan | Default |
|---|---|---|
| `APP_KEY` | Kunci enkripsi (`php artisan key:generate`) | kosong |
| `APP_DEBUG` | **Wajib `false` di production** | `true` |
| `APP_URL` / `FRONTEND_URL` | URL backend / frontend (redirect OAuth) | `http://localhost:8000` / `http://localhost:3000` |
| `APP_TIMEZONE` | Timezone aplikasi | `UTC` |
| `DB_*` | Koneksi MySQL; `DB_PASSWORD` hanya di `.env` lokal | `mysql`, `127.0.0.1:3306` |
| `SESSION_DRIVER` / `CACHE_STORE` / `QUEUE_CONNECTION` | Semua di Redis | `redis` |
| `SESSION_LIFETIME` | Masa aktif session tanpa aktivitas (menit) | `120` |
| `SANCTUM_STATEFUL_DOMAINS` | Origin frontend yang memakai session cookie | `localhost:3000` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_REDIRECT_URI` | Google OAuth | kosong / kosong / `…/api/v1/auth/google/callback` |
| `REDIS_HOST` / `REDIS_PORT` / `REDIS_PASSWORD` | Koneksi Redis; password **wajib** di server | `127.0.0.1` / `6379` / kosong |
| `REDIS_DB` / `REDIS_CACHE_DB` / `REDIS_TIMEOUT` | DB session, DB cache (test: 14/15), timeout detik | `0` / `1` / `2` |
| `AUDIT_JOB_TIMEOUT` / `REDIS_QUEUE_RETRY_AFTER` | Timeout job / `retry_after` (harus lebih besar) | `600` / `660` |
| `AUDIT_RATE_GUEST_PER_DAY` / `AUDIT_RATE_USER_PER_DAY` | Batas pembuatan audit per hari (guest per IP / user per akun) | `2` / `10` |
| `AUDIT_RATE_GUEST_PER_MINUTE` / `AUDIT_RATE_USER_PER_MINUTE` | Batas umum request API per menit (kecuali `/health`) | `120` / `300` |
| `AUDIT_AI_QUOTA_PER_DAY` | Kuota AI per user per hari (D-03) | `10` |
| `AUDIT_AI_PROMPT_MAX_MESSAGE_CHARS` / `_SUMMARY_CHARS` | Batas karakter pesan temuan dan ringkasan advisori yang dikirim ke LLM | `1000` / `1000` |
| `AI_PROVIDER` / `AI_API_KEY` / `AI_MODEL` | Driver LLM (`chat_completions`), kunci API (**hanya** `backend/.env`), model | `chat_completions` / kosong / kosong |
| `AI_BASE_URL` | Alamat dasar API (wajib https), mis. `https://api.sandbase.ai/v1` | kosong |
| `AI_JSON_MODE` | Minta JSON valid (`response_format`); `false` bila penyedia menolak | `true` |
| `AI_TIMEOUT_SECONDS` / `AI_CONNECT_TIMEOUT_SECONDS` / `AI_MAX_OUTPUT_TOKENS` | Batas waktu dan batas token jawaban | `60` / `5` / `4000` |
| `AUDIT_RATE_TIMEZONE` | Zona waktu reset batas harian (00:00) | `Asia/Jakarta` |
| `AUDIT_AI_PROJECT_MAX_FINDINGS` / `_MAX_ADVISORIES` / `_MAX_TOTAL_CHARS` | Batas isi yang dikirim ke LLM per rekomendasi | `50` / `50` / `60000` |

Variabel audit (ingestion, SAST, SCA/OSV):

| Variabel | Kegunaan | Default |
|---|---|---|
| `AUDIT_MAX_REPOSITORY_BYTES` | Batas ukuran ZIP, hasil ekstraksi, dan hasil clone | `52428800` (50 MB) |
| `AUDIT_WORKSPACES_PATH` | Folder kerja audit (path absolut). Isi bila project berada di folder tersinkron (mis. iCloud Desktop), lalu restart queue worker | `storage/app/private/workspaces` |
| `TRUSTED_PROXIES` | IP reverse proxy tepercaya (koma; wildcard diabaikan). Lihat "Di belakang reverse proxy" | kosong |
| `AUDIT_GIT_ALLOWED_HOSTS` | Allowlist host Git | `github.com,gitlab.com,bitbucket.org` |
| `AUDIT_GIT_CLONE_TIMEOUT` | Batas waktu `git clone` (detik) | `120` |
| `AUDIT_ZIP_MAX_ENTRIES` / `AUDIT_ZIP_MAX_COMPRESSION_RATIO` | Pengaman zip bomb | `20000` / `100` |
| `AUDIT_SAST_MAX_FILES` / `AUDIT_SAST_MAX_FILE_BYTES` | Batas file yang dipindai SAST | `2000` / `1048576` |
| `AUDIT_METRICS_MAX_FILES_PER_CHUNK` / `AUDIT_METRICS_MAX_OUTPUT_BYTES` | Batch metrik; menjaga memori worker (`memory_limit` 128M) | `50` / `6291456` |
| `AUDIT_SEMGREP_BINARY` / `AUDIT_SEMGREP_TIMEOUT` | Semgrep | `semgrep` / `180` |
| `AUDIT_NODE_BINARY` / `AUDIT_ESLINT_TIMEOUT` | Node untuk ESLint dan metrik | `node` / `180` |
| `AUDIT_SCA_MAX_MANIFEST_BYTES` / `AUDIT_SCA_MAX_LOCKFILE_BYTES` | Batas ukuran `package.json` / lockfile | `5242880` |
| `AUDIT_SCA_JOB_MARGIN_SECONDS` | Margin waktu job untuk SCA | `30` |
| `AUDIT_OSV_*` | Base URL (wajib https), timeout, retry, batch, anggaran waktu OSV.dev | lihat `.env.example` |

Batas teknis lain (ukuran output dan argumen tool, cuplikan, jumlah temuan) ada di `backend/config/audit.php`. `git` dan `semgrep` wajib terpasang di server.

> **Catatan upload:** PHP default membatasi `upload_max_filesize=2M` dan `post_max_size=8M`; ZIP di atas 2 MB akan dijawab `413`. Agar ZIP sampai 50 MB dapat diunggah, ubah `php.ini` (lokasi: `php --ini`):
> ```ini
> upload_max_filesize = 50M
> post_max_size = 55M
> ```
> lalu restart `php artisan serve`.

## Pengujian
Lihat `TESTING.md`.
```bash
cd backend && php artisan test
cd backend && ./vendor/bin/pint --test
cd frontend && npm test && npm run lint && npm run build
```
Test yang memanggil OSV.dev nyata dikecualikan dari run default: `RUN_LIVE_OSV_TESTS=1 php artisan test --group=live`. Test yang memanggil LLM nyata (berbayar kecil, butuh `AI_API_KEY`): `RUN_LIVE_AI_TESTS=1 php artisan test --group=live --filter=AiLiveTest`.

## Batasan yang Perlu Diketahui
- Repositori diproses di direktori sementara per audit lalu dihapus. Ini **bukan** sandbox/isolasi penuh.
- Kode dan skrip repositori target tidak pernah dijalankan; dependency tidak dipasang; config ESLint/Semgrep repo target tidak dimuat.
- Hanya JavaScript/TypeScript (SAST) dan npm dengan `package.json` / `package-lock.json` v2–v3 (SCA).
- Hasil kosong (SAST maupun SCA) **tidak** berarti bebas kerentanan.
- Rekomendasi AI bersifat advisory dan wajib ditinjau developer; tidak pernah diterapkan atau dijalankan otomatis.

## Keterbatasan yang Diketahui
- Rekomendasi AI dengan model gratis yang diuji bisa memakan 229 detik. `AI_TIMEOUT_SECONDS` bawaan hanya `60`; naikkan ke `250` untuk model itu. Frontend menunggu paling lama 300 detik.
- Bila job hilang dari Redis, audit tetap berstatus `queued`. Tidak ada pemulihan otomatis; buat audit baru.
- Huruf Mandarin, Jepang, dan Korea tidak tampil benar di PDF (laporan memberi catatan). Gunakan ekspor JSON.
- Audit tamu belum dapat dipindahkan ke akun setelah login (ditunda).
- Data audit tidak pernah dihapus otomatis, dan belum ada tombol hapus.
- Belum diuji di server production maupun di balik HTTPS atau reverse proxy sungguhan. Di Windows hanya diuji terbatas (lihat bagian Windows).

## Sebelum Dipublikasikan
- `APP_DEBUG=false`, HTTPS, `SESSION_SECURE_COOKIE=true`, `REDIS_PASSWORD`, user MySQL dengan hak terbatas.
- HSTS diatur di reverse proxy; `expose_php=Off` di `php.ini`.
- Queue worker dijalankan oleh pengawas proses (mis. Supervisor) agar menyala lagi bila mati.
- `BACKEND_URL` dibaca saat `npm run build`, jadi isi sebelum build.
- **Di belakang reverse proxy (wajib):** tanpa konfigurasi, semua tamu terlihat berasal dari IP proxy Next dan berbagi satu jatah. Proxy Next **tidak** menambahkan IP klien dan meneruskan `X-Forwarded-For` kiriman klien apa adanya, jadi:
  1. Pasang reverse proxy (mis. nginx) di depan Next yang **menimpa** header, bukan menambahkan: `proxy_set_header X-Forwarded-For $remote_addr;`.
  2. Pastikan port Next dan Laravel tidak dapat diakses langsung dari luar.
  3. Isi `TRUSTED_PROXIES` dengan IP yang menyambung ke Laravel (Next di mesin yang sama: `127.0.0.1`).

## Dokumentasi
`PRD.md` · `ARCHITECTURE.md` · `DATABASE.md` · `API_CONTRACT.md` · `FLOWS.md` · `TESTING.md` · `DECISIONS.md` · `IMPLEMENTATION_ROADMAP.md` · `CLAUDE.md`
