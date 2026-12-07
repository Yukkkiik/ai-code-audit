# TESTING — Strategi Pengujian

> Status dokumen: **Disetujui; diperbarui seiring implementasi.** Reporting: ekspor JSON sudah diimplementasikan (10.9); PDF belum (D-18).

## 1. Tingkatan Pengujian

| Tingkat | Alat | Cakupan |
|---|---|---|
| Unit | PHPUnit 12 (bawaan skeleton Laravel — A-11/D-16) | Parser, normalizer, kalkulator metrik/skor, validator URL, validator output AI. |
| Feature | Laravel HTTP tests (`RefreshDatabase`) | Endpoint API, validasi, otorisasi, kode error, status audit. |
| Integration | Laravel tests + `Http::fake()` / fixture | Job pipeline, OSV client, LLM client, eksekusi tool SAST nyata pada fixture kecil. |
| Security | Feature/unit test khusus | ZIP Slip, symlink, zip bomb, SSRF, akses audit milik orang lain, prompt injection. |
| Frontend | Lint + type-check (`tsc --noEmit`) + unit test logika murni (`node --test`, `frontend/src/lib/lib.test.ts`: validasi ZIP/URL, `audit.test.ts` (termasuk `getAuditHistory`: query berhalaman tanpa token guest, halaman dipaksa bilangan bulat ≥ 1, `401`/`5xx` dilempar); `aiReport.test.ts`: `POST/GET /ai-report` tanpa token guest, batas waktu klien > timeout LLM backend, `404` = belum ada, ID tidak valid tanpa request, pemetaan kode error ke pesan, teks cakupan (tahap tanpa hasil bukan 0; 0 temuan bukan aman); `api.test.ts`: API client, CSRF, error envelope, `timeoutMs` per request; `audit.test.ts`: buat/muat audit, ULID, token guest; `guest.test.ts`; `poll.test.ts`: interval, backoff, status final, timeout; `results.test.ts`: findings/meta.scan, teks ringkasan SCA per keparahan, cakupan SCA, metrik, filter temuan, `describeTool`, dependensi, advisori, detail, `describeDependencyCheck`, `httpUrls`); test komponen menunggu D-17 | Halaman dan komponen. |
| End-to-End | Manual terstruktur (TAHAP 11); otomatisasi menunggu keputusan | Alur penuh dari input hingga laporan. |

Database pengujian: MySQL terpisah `audit_app_testing` (diatur di `backend/phpunit.xml`) agar perilaku CHECK/JSON/unique sama dengan produksi. `DatabaseConnectionTest` memastikan test tidak pernah berjalan di database tanpa akhiran `_testing`.

**Pengaman database test:** `tests/TestCase.php` menghentikan test yang memakai `RefreshDatabase`, `DatabaseMigrations`, atau `DatabaseTruncation` **sebelum** tabel dihapus jika nama database tidak berakhiran `_testing`. Pengaman dipasang di `setUpTraits()` — bukan di hook `beforeRefreshingDatabase()`, karena method trait menimpa method kelas induk sehingga hook tersebut tidak pernah terpanggil.

Redis pengujian: DB 14 (default/session) dan 15 (cache), diatur di `backend/phpunit.xml`. `RedisConnectionTest` memastikan test tidak menulis ke DB 0/1. Test **tidak boleh** memakai `FLUSHDB`/`FLUSHALL` — Redis lokal dapat dipakai aplikasi lain; hapus hanya key milik test.

Layanan eksternal (OSV.dev, LLM, Google) di-fake pada test otomatis. Pengujian dengan layanan nyata hanya dilakukan manual dan dicatat di laporan.

## 2. Skenario Uji per Modul

### Foundation
- `GET /api/v1/health` → 200 saat DB & Redis hidup; 503 saat salah satu mati.
- Queue: job yang di-dispatch ke koneksi `redis` tersimpan di antrean dan baru diproses saat `queue:work` berjalan (`QueueConnectionTest`, job khusus test `Tests\Support\Jobs\QueueProbeJob`).

### Database Foundation
- `tests/Feature/Database/*`: struktur setiap tabel (kolom, tipe, nullable, default, index, foreign key + `ON DELETE`, CHECK) dibandingkan dengan `DATABASE.md`; memakai query langsung (tanpa model) melalui helper `Tests\Support\InteractsWithSchema`.
- Perilaku constraint: unique (`google_id`, `email`, `public_id`, fingerprint per audit, tool per audit, advisori per dependency, usage per user per hari), CHECK pemilik audit, CHECK tepat satu target AI.
- Cascade: hapus user → audit, refactoring, usage log ikut terhapus; hapus audit → seluruh hasil terhapus; hapus requester audit lain → `requested_by_user_id` menjadi NULL.
- `DatabaseSchemaTest`: hanya tabel di `DATABASE.md` yang ada; semua InnoDB + `utf8mb4_unicode_ci`.
- `tests/Feature/Models/*`: ULID `public_id`, field tersembunyi, cast enum/JSON/tanggal/decimal, relasi dua arah, factory state (`ownedBy`, `fromGit`, `unresolved`, `forVulnerability`).
- `QueueConnectionTest`: job gagal tercatat di `failed_jobs`.

### Audit Management
- Diimplementasikan di `tests/Feature/Audit/AuditScanCreatorTest.php`, `AuditStatusManagerTest.php`, `tests/Feature/Api/V1/ShowAuditTest.php`, `ListAuditsTest.php`.
- Guest token hanya dikembalikan sekali; database menyimpan hash SHA-256; verifikasi constant-time.
- Aturan status akhir diuji untuk 10 kombinasi status SAST/SCA (data provider); transisi ilegal dan model usang ditolak.
- Daftar audit memakai jumlah query konstan (≤ 2) walaupun ada banyak audit & temuan.
- Membuat audit menghasilkan `public_id` ULID dan status `queued`.
- Guest hanya bisa membaca audit dengan `X-Guest-Token` yang benar; token salah → 404.
- User tidak bisa membaca audit user lain → 404.
- Riwayat hanya berisi audit milik user, urut terbaru.

### Repository Ingestion
- Diimplementasikan di `tests/Feature/Ingestion/*`, `tests/Unit/Ingestion/*`, `tests/Feature/Api/V1/StoreAuditTest.php`. Helper: `BuildsZipArchives` (ZIP berbahaya), `FakeGitBinary` (pengganti `git` tanpa jaringan, mencatat argumen & environment), `FakeHostResolver` (DNS palsu), `UsesTemporaryAuditStorage`.
- Clone test memastikan opsi pengamanan git terpasang, URL berada setelah `--`, dan secret aplikasi (mis. `DB_PASSWORD`, `APP_KEY`) **tidak** sampai ke proses git.
- ZIP valid diekstrak ke workspace audit sendiri.
- ZIP berisi `../evil.txt`, `/etc/passwd`, symlink → ditolak, tidak ada file di luar workspace.
- ZIP bomb (rasio tinggi / ukuran ekstrak > 50 MB) → `ARCHIVE_TOO_LARGE`.
- File bukan ZIP berganti ekstensi `.zip` → ditolak.
- URL `http://`, `https://user:pass@host`, `https://127.0.0.1/…`, `https://10.0.0.1/…`, `https://169.254.169.254/`, host yang resolve ke IP privat → ditolak.
- Workspace terhapus setelah sukses **dan** setelah gagal.
- `node_modules`, `vendor`, `.git` diabaikan saat traversal.

### Background Processing
- `tests/Feature/Audit/ProcessAuditJobTest.php`: alur ZIP & Git end-to-end (termasuk worker Redis sungguhan), runner default (SAST dan SCA engine asli) dan SCA end-to-end lewat job, exception satu tahap tidak menggagalkan tahap lain, ingestion gagal, job duplikat, audit terhapus, `failed()` untuk timeout & error tak terduga, kebijakan `tries`/timeout/`retry_after`, payload hanya ID.
- `StoreAuditTest`: setiap audit yang diterima men-dispatch tepat satu job; request ditolak tidak men-dispatch; Redis mati → audit `QUEUE_UNAVAILABLE`.
- Engine tahap di test diganti `Tests\Support\RecordingStageRunner`.

### SAST
- Pesan rule Semgrep platform hanya mendeskripsikan masalah, tanpa saran perbaikan (`SemgrepRunnerTest::test_platform_rule_messages_describe_the_problem_without_advice`, 9.7, A-47b).
- Output contoh Semgrep/ESLint (fixture JSON) dinormalisasi ke format seragam.
- Repo campuran: file `.py`, `.php`, `.vue` tidak dikirim ke tool; hanya `.js .jsx .mjs .cjs .ts .tsx .mts .cts`.
- Repo tanpa file JS/TS → `sast_status=skipped`, skor NULL.
- Pemetaan severity per tool sesuai tabel di skill `sast-ast-rules`.
- Config ESLint milik repo tidak dimuat.
- Tool gagal → tahap `partial`, tool lain tetap tersimpan.
- Kalkulasi CC, Halstead, MI pada fungsi contoh dengan nilai yang dihitung manual.
- Skor kesehatan berada di 0–100 dan tidak berubah oleh data SCA.
- Endpoint hasil SAST (item 6.7; `AuditFindingsTest`, `AuditMetricsTest`, `SastScanSummaryTest`): matriks akses (pemilik, guest, token salah/hilang/di query, audit user lain, ULID tidak valid) dengan 404 dan tanpa pembedaan oleh filter salah; 409 untuk audit berjalan dengan SAST belum selesai dan 200 + penjelasan untuk audit berakhir dengan SAST tidak selesai; filter, paginasi, urutan severity/kompleksitas; `findings_count` tool gagal `null` (bukan 0); `tools` kosong saat tahap `failed`/`skipped` dengan `note` yang jujur; 0 temuan → "bukan jaminan"; `note` tidak pernah memuat "aman"/"bersih" (data provider kombinasi status); hitungan `note` tidak terpengaruh filter/halaman; snippet berbahaya tetap data JSON; tanpa fingerprint/`audit_scan_id`/path server; nilai desimal metrik sebagai string; skor sama dengan `GET /audits/{id}`; header no-store/nosniff pada 200/404/409/422; jumlah query konstan; perilaku endpoint SCA tidak berubah. **Belum diuji:** login sungguhan (Tahap 8) — jalur pemilik memakai `actingAs`.

### SCA
- Pencarian manifest (`ManifestFinder`): `package.json` + lockfile sejajar, monorepo, `node_modules`/`vendor`/`.git` dan symlink diabaikan, lockfile tanpa `package.json` diabaikan, `yarn.lock`/`pnpm-lock.yaml` tidak dicari.
- Parser `package.json` (`PackageJsonParser`): klasifikasi di bawah; alias `npm:` dengan versi pasti memakai nama asli; JSON rusak/terlalu besar/terlalu dalam/symlink/nama >214 karakter → `ManifestParseException` tanpa path server.
- Parser `package-lock.json` (`PackageLockParser`) dengan fixture v2/v3 tulisan tangan (`tests/Fixtures/Sca/`, bukan hasil `npm install`): hitungan direct/transitive/dev, nested path terpisah (`lock_path`), scope, alias, workspace (direct dari root + workspace), tarball registry harus cocok nama & versi, `link`/git/file → `non_registry_source`, v1/versi tak dikenal → `unsupported`, batas ukuran/depth/symlink/realpath di luar root, tanpa request jaringan. Satu test memakai lockfile npm asli (`package-lock-real.json`, disalin dari paket `laravel/framework`, lisensi MIT; v3, 134 paket): tidak melempar, jumlah > 0, tidak ada non-semver yang `exact`. Lockfile dari repo pengguna sendiri belum ada (dapat ditambahkan di samping).
- Penyimpanan dependensi: `DependencyCollector` (lockfile didahulukan, fallback v1/rusak/besar, gap-fill, workspace tercakup lockfile induk, dedup + prioritas scope, batas kolom, kegagalan tanpa path server) dan `DependencyStore` (kolom dan enum, chunk 500, rollback, idempoten, tidak menyentuh audit lain, cascade ke vulnerabilities, karakter khusus). Keduanya belum dipakai runner (7.6).
- OSV client (`OsvClient`, `Http::fake` + `preventStrayRequests`, `Sleep::fake`): bentuk request, pemetaan per posisi, dedup, batch 1000, retry 5xx/429/koneksi dengan backoff, tanpa retry untuk 4xx/JSON rusak/respons tidak valid, redirect tidak diikuti, validasi struktur, pagination (merge, hanya query ber-token, token berulang per query, tak berujung), kegagalan per batch tanpa hasil sebagian, anggaran waktu (habis di tengah, backoff melewati sisa), alasan gagal berupa enum, log tanpa body/nama paket, exception tak terduga tidak ditelan, binding menolak base URL non-https di luar testing. Belum diuji terhadap OSV nyata.
- Detail advisori & runner SCA: `OsvVulnerabilityParserTest` (pemetaan kolom, severity hanya dari `database_specific`, `unknown` ≠ rendah, affected/fixed per paket npm, batas BYTE multibyte, jumlah entri, URL non-http, tanggal), `OsvClientDetailsTest` (GET + ID tidak aman tidak diminta, retry, deadline lintas ID), `VulnerabilityStoreTest` (baris penuh/minimal, rollback, kepemilikan dependency, timezone), `ScaStageRunnerTest` (status completed/partial/failed/skipped, pesan, deadline job, potongan 50 ID tersimpan bertahap, anggaran habis di tengah, penggantian data lama). Test `@group live` (`OsvLiveTest`) dikecualikan dari run default dan hanya jalan manual dengan `RUN_LIVE_OSV_TESTS=1 php artisan test --group=live`. Fixture respons OSV nyata dipakai (`osv-detail-real.json`, GHSA-35jh-r3h4-6jhm); test live sudah dijalankan pengguna dan lulus.
- Endpoint hasil SCA (`AuditDependenciesTest`, `AuditVulnerabilitiesTest`): matriks akses (pemilik, guest, token salah/hilang/di query, audit user lain, ULID tidak valid) dengan 404 dan tanpa pembedaan oleh filter salah; 409 untuk audit berjalan dan 200 + penjelasan untuk audit berakhir dengan SCA tidak selesai; paginasi dan filter; `vulnerabilities_count` null untuk dependensi tidak diperiksa; invarian `coverage` dan tidak terpengaruh filter; string `note` (tanpa "aman"/"bersih"); `unknown`/detail tidak tersedia tidak pernah `low` dan urutannya; daftar tanpa `details`/vektor/range/versi perbaikan; detail memuat `details`/vektor/referensi tetapi **tanpa field versi perbaikan** (`affected_ranges`, `affected_versions`, `osv_fixed_versions`, `fix_match`, `combined_fix`) untuk guest maupun pemilik, nama kunci tanpa `fix`/`affected`/`recommend` (9.7, A-47); detail hanya membaca tabel `vulnerabilities` sekali; pencarian detail dibatasi audit (IDOR); header no-store/nosniff termasuk pada 404/409/422; teks advisori tetap data JSON; jumlah query konstan dan kolom `details` tidak dimuat di daftar. **Belum diuji:** login sungguhan (Tahap 8) — jalur pemilik memakai `actingAs`.
- Pencocokan versi perbaikan (`SemverVersionTest`, `FixedVersionMatcherTest`): urutan resmi semver.org, identifier prerelease numerik vs alfanumerik, build diabaikan, angka besar tanpa overflow, penolakan versi tidak ketat, uji properti (refleksif, antisimetris, transitif, urutan tidak bergantung urutan awal, sejalan dengan `version_compare`); matcher dengan fixture OSV nyata (body-parser 2.2.2 → 2.4.0 bukan 1.20.9; 1.20.0 → 1.20.9; proxy-addr 2.0.7 → 2.0.8; 1.0.0 dan 2.0.8 → `not_in_listed_ranges`; lodash/lodash.template), semantik interval (inklusif/eksklusif, `last_affected`, terbuka, tumpang tindih, bersambung, urutan acak), kandidat cabang lain dan kandidat yang masih terdampak dilewati, GIT/tipe lain diabaikan, `limit`/versi tidak valid/event tidak wajar → `undetermined`, tidak pernah mengembalikan nilai selain `fixed` tertulis, oracle naif pada 2.400 kasus acak, data maksimum 50×50 di bawah 2 detik. Bentuk `fix_match` pada endpoint detail tidak lagi diuji karena field itu dihapus dari respons (9.7).
- Versi perbaikan gabungan (`CombinedFixMatchTest`, `CombinedFixResolverTest`): dua advisori pada satu dependency (kandidat A yang masih terdampak B dilewati → versi berikutnya), kasus tugas (B tidak memuat versi terpasang → `undetermined`/`not_in_listed_ranges`, bukan `fix_available`), satu advisori ≡ `match()` (fixture nyata dan masukan tidak dapat dipakai), range terbuka → `no_fix_recorded`, daftar kosong → `no_range_data`, advisori tanpa detail → `detail_unavailable`, hanya range GIT → `no_range_data`, matriks prioritas alasan pada kedua urutan, semua permutasi urutan advisori, anggaran 20.000 interval (21×1000 ditolak, 20×1000 diproses), data maksimum 200×50×100 di bawah 2 detik, oracle naif independen (seed tetap, 2.400 kasus); resolver dengan database (`CombinedFixResolverTest`, dipindah dari test endpoint pada 9.7): baris dari fixture nyata body-parser 2.2.2 → 2.4.0, dua advisori berbagi satu hasil, sibling dependency/audit lain tidak dihitung, sibling tanpa detail, JSON tersimpan tidak terbaca → `unevaluable_range`, 200 advisori diproses dan 201 ditolak, tepat satu query tidak bergantung jumlah sibling.
- Daftar `versions` eksplisit (`ExplicitVersionsMatchTest`, `CombinedFixResolverTest`, `VulnerabilityStoreTest`, fixture **tulisan tangan** `osv-detail-versions-handwritten.json`; fixture nyata kita tidak memuat `versions` untuk npm): parser (kunci hilang → `[]`, bukan list → `null`, entri tidak valid dibuang, dedup, tepat 1000 diterima dan 1001 → `null`, gabungan beberapa entri `affected`, RubyGems tidak ikut, angka-seperti-string tetap string); matcher langkah 1–7 (detail hilang, versi tidak valid, `versions` `null` → `unevaluable_range`, range tak dapat dievaluasi memblokir walau terpasang di `versions`, hanya-`versions` terpasang tertulis → `no_fix_recorded`, tidak tertulis → `not_in_listed_ranges`, kandidat di `versions` dilewati, kunci tanpa build, entri non-semver tidak pernah cocok, daftar kosong ≡ perilaku lama); gabungan (versions advisori lain mengecualikan kandidat, satu `null` memblokir, anggaran 20.000 kunci distinct, permutasi urutan, oracle naif seed tetap 2.400 kasus, data maksimum 200×(50×100 event + 1000 versi) di bawah 2 detik); penyimpanan tiga keadaan kolom (`VulnerabilityStoreTest`); resolver: baris `affected_versions` NULL atau JSON tidak terbaca → `undetermined`/`unevaluable_range`, sibling ikut dihitung dan dependency/audit lain tidak, markup pada `versions` tidak pernah cocok. `affected_versions` tidak lagi dikirim di respons (9.7).
- package.json saja: versi pasti (`1.2.3`) tercatat `exact`; `^1.2.3`, `~1.2.3`, `*`, `latest` → `unresolved`.
- lockfile v2 dan v3: direct vs transitive benar, `dev: true` → `development`, nested `node_modules/a/node_modules/b` tercatat terpisah.
- Sumber `git+`, `file:`, `link:` → `non_registry_source`.
- Lockfile v1 → `unsupported_lockfile`; lockfile rusak/terlalu besar → fallback dengan rentang `lockfile_unreadable` (non-registry dan versi pasti tidak berubah).
- `yarn.lock` / `pnpm-lock.yaml` diabaikan (tidak diparse).
- Komponen `unresolved` tidak pernah dikirim ke OSV (assert pada `Http::fake`).
- OSV: respons normal, kosong, timeout, 500, JSON rusak, jumlah hasil tidak cocok, pagination `next_page_token`.
- SCA gagal → SAST tetap tersimpan, audit `partial`.

### Auth & Access Control
- Callback OAuth membuat user baru / memperbarui user lama berdasarkan `google_id`.
- `state` salah ditolak.
- Logout menginvalidasi session (`SessionLogoutTest`): data session dihapus dari store (bukan hanya cookie), cookie lama → 401, token CSRF diganti, tanpa `X-XSRF-TOKEN` dari origin frontend → 419, session kedaluwarsa → 401, `/auth/me` tanpa `google_id` dan `no-store`.
- Matriks akses dengan session hasil login sungguhan (`RealLoginAccessTest`, memakai trait `LogsInViaGoogle`): pemilik 200 pada `GET /audits` dan 6 endpoint audit, user lain 404, tanpa session 404/401, guest token tetap berlaku di samping session user lain, cookie lama kehilangan akses setelah logout. **Catatan harness:** `withUnencryptedCookie` mematikan dekripsi, request JSON hanya mengirim cookie bila `withCredentials()`, dan store session + guard hidup di memori antar request dalam satu test (atribut request sebelumnya bocor); trait membersihkannya agar cookie benar-benar diuji.
- OAuth (8.1, `GoogleOAuthTest`, `GoogleUserResolverTest`): email belum terverifikasi atau flag hilang ditolak; email milik `google_id` lain ditolak tanpa mengubah akun; `access_denied` → `oauth_cancelled` tanpa memanggil Google; session ID diregenerasi; redirect tidak mengikuti input request; log tanpa code/token; request dari origin frontend tanpa `X-XSRF-TOKEN` → 419 (memakai `EnforcingCsrfToken` karena CSRF dilewati saat unit test).
- Guest Mode (8.3, `GuestModeTest`): alur guest utuh (buat audit → baca 6 endpoint dengan satu token); token hanya di respons POST dan tersimpan sebagai SHA-256; token audit guest lain, user login tanpa token, token di audit milik user, dan token di query string → 404 di semua endpoint; guest tanpa riwayat/profil (401); header `no-store`. Larangan AI untuk guest (D-04) diuji di 9.5.
- Rate limit (8.4, `AuditRateLimitTest`, `GeneralRateLimitTest`): guest 2 dan user 10 audit per hari (ke-3/ke-11 → 429 tanpa audit/job baru); `Retry-After` = detik sampai 00:00 WIB; reset setelah 00:00 WIB; IP dan akun dihitung terpisah; validasi gagal tidak memakai jatah; dispatch gagal mengembalikan jatah; kunci cache tanpa IP mentah; `X-Forwarded-For` palsu diabaikan; batas umum per menit (guest per IP, user per akun, `/health` bebas, endpoint hasil ikut terbatas, tidak memakai jatah audit harian). **Test memakai cache `array`**, bukan Redis; perilaku Redis sungguhan diuji manual oleh pengguna (2026-11-25, server dev + Redis): `POST /audits` guest 202, 202, 429; `Retry-After` = sisa detik sampai 00:00 WIB; key `audit-submit:guest:<HMAC>:<tanggal>` ada di Redis DB 1 (cache, bukan DB 0) dengan TTL yang sama dan tanpa IP mentah.
- Kuota AI (8.5; `AiQuotaTest`, `AiQuotaConcurrencyTest`, `AuthMeQuotaTest`): batas 10/hari dan ke-11 ditolak tanpa mengubah hitungan; gagal dan fallback mengembalikan jatah (3 terpakai + gagal = 3), berhasil tidak; reservasi hanya dapat diselesaikan sekali dan hitungan tidak turun di bawah 0; reset pada hari WIB berikutnya; pengembalian lintas tengah malam masuk ke hari asal; user terpisah; `status()` tidak membuat baris; `remaining` tidak negatif bila limit diturunkan; `Retry-After` = detik sampai 00:00 WIB; `/auth/me` memuat `ai_quota` dengan login sungguhan dan tidak memakai jatah; `AiQuotaExceededException` dirender `AI_QUOTA_EXCEEDED`. **Paralel:** 15 proses PHP nyata (`tests/Support/reserve-ai-quota.php`, DB `_testing`) berebut: tepat 10 berhasil, 5 ditolak; dibuktikan dengan menghapus syarat `request_count < limit` sementara sehingga test gagal. Test ini memakai `DatabaseTruncation` (data di-commit agar terlihat proses anak) dan menghapus `users` di `tearDown` agar tidak bocor ke test lain.
- Kuota reset pada `usage_date` berikutnya.

### AI Remediation
- Prompt builder (9.1, `RemediationPromptBuilderTest`, tanpa jaringan/DB): field temuan hanya di blok data dan tidak di system prompt; teks injection tetap di dalam blok dan system prompt identik antar panggilan; penanda akhir palsu tidak menutup blok (nonce dibuat ulang); pemotongan + penanda; karakter kontrol/UTF-8 rusak dibersihkan; cuplikan NULL; SCA `fix_available` hanya mengekspos `combined_fix.fixed_version`; `no_fix_recorded`/`undetermined` → versi null + pernyataan; severity NULL → "unknown"; batas alias dan detail; tanpa kata "safe"/"secure"; skema 5 field + bahasa Indonesia di system prompt; input tanpa identitas ditolak. **Belum diuji pada LLM nyata.**
- Prompt hanya memuat data temuan; kode repo dibungkus delimiter sebagai data.
- LLM client (9.2, `ChatCompletionsLlmClientTest`, `Http::fake` + `preventStrayRequests`): bentuk request (URL `/chat/completions`, `Authorization: Bearer`, pesan system + user, `max_tokens`, `response_format`); saklar JSON mode; parameter provider lain tidak dikirim; teks/model/token/latensi diurai; `finish_reason` `length` → terpotong dan `content_filter` → ditolak; tujuh bentuk respons rusak; 429/5xx/4xx/3xx → alasan yang benar tanpa retry; timeout vs koneksi gagal (satu pemanggilan); kunci, model, atau base URL http yang tidak valid gagal tanpa request; provider tidak dikenal → `not_configured`; kunci, prompt, dan isi respons tidak muncul di exception maupun log (dibuktikan dengan mutation pada driver yang sudah dihapus: log sengaja memuat kunci → test gagal); prompt dari builder dikirim utuh. **`AiLiveTest`** (`RUN_LIVE_AI_TESTS=1 php artisan test --group=live --filter=AiLiveTest`, butuh `AI_API_KEY`) dijalankan pengguna 2026-11-30 dan lulus (SandBase, `deepseek/deepseek-v4.1-flash:free`, 13 detik, lima field, injection tidak diikuti); baru satu sampel.
- Validator output (9.3, `RemediationOutputValidatorTest`, 39 test): jawaban nyata uji live lolos; satu pagar Markdown lolos dan pagar ganda ditolak; sembilan bentuk JSON rusak (termasuk UTF-8 rusak dan terlalu dalam); `raw` terlalu besar; kunci kurang/tambahan, tipe salah, string kosong; batas panjang tepat di batas vs melebihi; `suggested_code` hanya untuk temuan dengan cuplikan; aturan versi (SCA hanya terpasang + `combined_fix`, tanpa perbaikan semua versi lain ditolak, SAST hanya versi dari datanya); nama file dan nomor baris; URL; sembilan perintah berbahaya dan lima pola secret (data provider) dengan pengecualian untuk yang sudah ada di data; penanda prompt; kode alasan tidak memuat teks; uji acak 300+ masukan (byte acak, JSON sangat dalam, 100 KB) tidak pernah melempar exception dan hasilnya deterministik. Mutation: mematikan aturan versi, aturan `suggested_code`, atau aturan secret membuat test gagal. **Belum diuji pada jawaban LLM dalam jumlah besar** (tingkat salah tolak belum diketahui).
- Output tidak sesuai skema → `rejected_validation`.
- Output yang menyebut versi perbaikan selain `combined_fix.fixed_version` (bila `combined_fix.status` = `fix_available`) → ditolak; tanpa itu AI wajib menyatakan tidak ada versi yang dapat dipastikan (A-37j, 9.6).
- Rekomendasi AI per audit (10.12, A-51): `ProjectReportSelectorTest` (7 test: tahap tanpa hasil `null`, batas 50 temuan terurut keparahan, advisori unik per `osv_id` (baris ≠ advisori), batas advisori dan paket dengan total tetap jujur, `fix_version` hanya `fix_available`, anggaran ukuran mengurangi cuplikan lalu item dan `coverage` mengikuti, pembersihan teks); `ProjectPromptBuilderTest` (blok data ber-nonce, instruksi hanya di system prompt, teks mirip instruksi tetap di dalam data, bagian `null`); `ProjectOutputValidatorTest` (struktur tegas, referensi hanya yang dikirim dengan tipe tepat, versi/berkas/baris/URL/perintah/secret/penanda prompt ditolak di setiap kolom teks); `AuditAiReportTest` (15 test: 401/404/409/422/429/502/504, hasil kedua tanpa LLM dan tanpa kuota, kuota kembali dan percobaan ulang pada baris yang sama, 409 saat diproses, `details`/`reference_urls` tidak masuk prompt, bagian tahap tanpa hasil `null`).
- Template fallback (9.4, `StaticRemediationTemplatesTest`, 44 test, tanpa jaringan/DB): setiap rule aktif platform (ID Semgrep dibaca dari `js-ts-security.yml` + daftar 23 rule ESLint, total 30) punya template yang lolos `RemediationOutputValidator`, dengan dan tanpa cuplikan; `suggested_code` selalu `null`; rule tidak dikenal → `null`; pencarian memakai `tool` + `ruleId`; SCA `fix_available` menyebut paket, versi terpasang, dan versi perbaikan; `no_fix_recorded` dan setiap alasan `undetermined` hanya menyebut versi terpasang; tiga varian berbeda; `severity` NULL tetap menghasilkan dampak; nama paket tidak tepercaya disimpan sebagai teks biasa; `VERSION` = `static-v1`.
- Endpoint remediation (9.5, `AuditRemediationsTest`, 19 test, `LlmClient` palsu di container, tanpa HTTP ke luar): guest `401` dan LLM tidak dipanggil; audit user lain `404` sebelum validasi; audit guest `404` walaupun token dikirim; tepat satu target; target audit lain `422`; kuota habis `429` + `Retry-After` tanpa memanggil LLM; jawaban valid (temuan dan kerentanan) tersimpan dengan kuota terpakai; prompt kerentanan memuat versi dari `combined_fix`; LLM gagal / belum dikonfigurasi / jawaban ditolak → template (`fallback_count`, `validation_errors` disimpan); timeout tanpa template `504`, error lain `502` tanpa teks penyedia; jawaban ditolak tanpa template `502` + `rejected_validation`; exception tak terduga `500` dan kuota kembali; teks injection di cuplikan tidak masuk system prompt; setiap `POST` membuat baris baru; daftar milik pemilik, terbaru dulu, paginated; detail di luar audit `404`; respons `no-store`.
- Tidak ada file proyek yang diubah dan tidak ada kode yang dieksekusi.

### Reporting
- Ekspor JSON (10.9, A-52; `AuditJsonReportTest`, 13 test, `LlmClient` palsu yang melempar bila dipanggil): bentuk dokumen (`report`, `audit`, `sast`, `sca`, `ai_recommendation`) dan isi tiap bagian untuk audit `completed`; audit `partial` dengan SAST `failed` → `label` "gagal diperiksa", `findings`/`metrics`/`health_score` `null` (bukan `[]`/0); label `dilewati`/`diperiksa sebagian`/`tidak selesai diperiksa` dan baris `null` untuk tahap tanpa hasil; hasil kosong tidak ditulis aman (`note` + `notice`, tanpa kata "aman"/"bersih"); tanpa rekomendasi AI atau baris AI `failed` → `not_available`; dengan rekomendasi tersimpan → isinya ikut tanpa `validation_errors`; tidak ada pemakaian kuota (`ai_usage_logs` kosong) dan LLM tidak dipanggil; tidak ada kunci versi perbaikan dan nilai `fixed` tidak muncul; guest `401` (juga dengan token); audit user lain/audit guest/ID tidak valid `404`; `queued`/`ingesting`/`scanning`/`failed` `409`; header `Content-Type`, `Content-Disposition`, `no-store`, `nosniff`; teks berbahaya tetap JSON valid dan tidak ada field internal; jumlah query sama untuk 1 dan 30 baris per tabel. Mutation: menghapus eager load `dependency` (N+1) dan menghapus pemeriksaan pemilik masing-masing membuat test gagal. UTF-8 rusak tidak dapat diuji lewat database (MySQL `utf8mb4` menolaknya saat insert); flag `JSON_INVALID_UTF8_SUBSTITUTE` tetap dipasang sebagai pengaman.
- **Belum diuji:** streaming dengan data sangat besar (memori diukur hanya lewat desain per 500 baris), kegagalan di tengah streaming, dan unduhan lewat browser.
- PDF dapat dibuat untuk audit `partial` (10.10, menunggu D-18).

## 3. Perintah Pengujian (diisi saat setiap tahap selesai)

```bash
# Backend
cd backend && php artisan test
cd backend && ./vendor/bin/pint --test

# Frontend
cd frontend && npm run lint
cd frontend && npx tsc --noEmit
cd frontend && npm test
```

## 4. Definition of Done (per fitur)

- [ ] Sesuai kebutuhan dan plan yang disetujui.
- [ ] Logic berjalan sesuai `FLOWS.md`.
- [ ] Data tersimpan benar di database (jika relevan) — dibuktikan dengan test.
- [ ] Validasi input dan error handling tersedia (tanpa `catch` kosong).
- [ ] Response sesuai `API_CONTRACT.md`.
- [ ] Test baru lulus, test lama tetap lulus (output aktual dilampirkan).
- [ ] Linter/formatter dan type-check (frontend) bersih.
- [ ] Tidak ada secret di source code.
- [ ] Dokumentasi terkait diperbarui.
- [ ] Cara mencoba dijelaskan.
- [ ] Diperiksa dan disetujui pengguna.
