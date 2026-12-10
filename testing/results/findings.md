# Temuan Pengujian (findings)

Status akhir (Fase 7, 2026-12-10).

| ID | Ringkasan | Tingkat | Status | Bukti |
|---|---|---|---|---|
| BUG-01 | ID audit huruf besar diterima | Rendah | **Diperbaiki**, diuji ulang (API-06 PASS) | `patches/BUG-01.patch`, `evidence/bug/BUG-01-*` |
| BUG-02 | Batas audit harian dapat dilampaui permintaan serentak | Sedang | **Diperbaiki**, diuji ulang (FUN-41, repro, REG-01, LOAD-07) | `patches/BUG-02.patch`, `evidence/bug/BUG-02-*` |
| OBS-01 | `favicon.ico` 404 | Kosmetik | Diterima | UI-01 |
| OBS-02 | Satu tes bawaan selalu dilewati | Rendah | Diterima | REG-01 |
| OBS-10 | Deteksi SAST 45% pada fixture | - | Diterima sebagai keterbatasan | `results/accuracy.md` |
| OBS-11 | Rekomendasi AI salah menghitung jumlah paket | Rendah | Diterima sebagai keterbatasan | ACC-03 S3 |
| OBS-12 | Jawaban LLM ditolak karena key `sca` tidak ada | Rendah | Diterima sebagai keterbatasan | ACC-03 S5 |
| OBS-13 | Batas umum per menit memakai `RateLimiter` yang sama | - | Tidak diuji, dibuka | lihat BUG-02 |

## Perbaikan Fase 7

**BUG-01.** Perbaikan: `AuditScan::resolveRouteBinding` menolak ID yang memuat huruf besar. Percobaan pertama (`Route::pattern`) ditolak karena REG-01 menunjukkan 4 tes gagal: ID tidak valid tidak lagi cocok dengan route sehingga header `no-store` dan rate limit tidak dijalankan (`evidence/bug/BUG-01-percobaan-1-*`). Sebelum: API-06 FAIL (HTTP 200). Sesudah: 404.

**BUG-02.** Penyebab **terbukti** sebelum kode diubah: jejak `redis-cli MONITOR` menunjukkan tiga `INCRBY` lalu `SETEX ... "1"` yang menimpa hitungan (`BUG-02-jejak-redis-sebelum.txt`), dan replay deterministik atas `RateLimiter::hit` menghasilkan hitungan 1 setelah 2 hit (`BUG-02-replay-deterministik.txt`). Perbaikan: `AuditSubmissionLimiter::hit` menjalankan hit, cek, dan decrement di dalam lock per key. Sebelum: 5 dari 10 percobaan key baru melampaui batas. Sesudah: 0 dari 60 percobaan (30 key baru, 30 key sudah ada), ditambah 0 dari 20 pada run bersih; LOAD-07 menerima 2 (sebelumnya 3).

Catatan harness: UI-08 gagal sekali pada run ulang karena respons `/auth/me` tamu menimpa cookie uji (kondisi balapan di tes). Tes menunggu halaman selesai sebelum memasang cookie; 3 ulangan dan run bersih berikutnya lulus. Bukan cacat aplikasi.

Teks di bawah adalah catatan temuan **sebelum** perbaikan.

## BUG-01 — ID audit huruf besar diterima (kontrak menyatakan huruf kecil) — Rendah

- **Ditemukan oleh:** API-06 (`results/api.md`).
- **Kontrak:** `API_CONTRACT.md` §2.3: `{id}` = ULID **huruf kecil** (26 karakter); ID tidak valid → `404 NOT_FOUND`.
- **Reproduksi:** buat audit sebagai guest, ambil `id` (mis. `01m9dp0j7s226s8m9ns6dsqmen`). `GET /api/v1/audits/<id dalam HURUF BESAR>` dengan header `X-Guest-Token` yang benar → **200** (bukan 404). ID yang dipotong satu karakter, `bukan-ulid`, dan ULID acak tetap 404.
- **Dugaan penyebab (diverifikasi sebagian):** kolom `audit_scans.public_id` memakai collation `utf8mb4_unicode_ci` (tidak peka huruf besar-kecil), sehingga pencarian route binding mencocokkan ID tanpa membedakan kapitalisasi. Collation terkonfirmasi dari `information_schema`; jalur kode tidak ditelusuri lebih lanjut.
- **Dampak:** rendah. Otorisasi tetap berlaku (pemilik atau guest token); satu audit dapat dijangkau lewat dua bentuk URL, dan perilaku menyimpang dari kontrak (potensi inkonsistensi cache/log).
- **Saran:** tolak ID yang tidak cocok pola `^[0-9a-hjkmnp-tv-z]{26}$` pada route binding, atau ubah kolom menjadi collation biner (`utf8mb4_bin`) lewat migration. Perlu persetujuan karena menyentuh skema/kode.

## BUG-02 — Batas audit harian dapat dilampaui oleh permintaan serentak — Sedang

- **Ditemukan oleh:** LOAD-07 (`results/load.md`), direproduksi `testing/load/repro_limit.py` (keluaran `testing/evidence/load/repro-limit.txt`). Tanggal: 2026-12-10.
- **Ketentuan:** D-02 / `API_CONTRACT.md` §3: guest 2 audit per hari per IP.
- **Reproduksi:** profil P1, hapus key `audit-submit` (kondisi awal hari), kirim 5 `POST /audits` serentak. Key baru: 5 dari 10 percobaan menerima lebih dari 2 (3 atau 4 audit). Key sudah ada (satu audit dikirim dulu): 0 dari 10 percobaan melampaui batas.
- **Dugaan penyebab (dari membaca kode, belum diinstrumentasi):** `Illuminate\Cache\RateLimiter::increment` menulis ulang hitungan (`put($key, $amount)`) bila `add` gagal tetapi hasil `increment` sama dengan `$amount`. Pada key baru, permintaan serentak dapat menimpa hitungan permintaan lain. Hitungan di Redis teramati berakhir 0 atau -1, yang membuka jatah tambahan. Komentar "Increment atomik" di `AuditSubmissionLimiter::hit` tidak berlaku untuk key baru.
- **Dampak:** sedang. Guest (dan kemungkinan user, kode yang sama; tidak diuji) dapat melewati batas pada pemakaian pertama tiap hari. Kuota AI tidak terdampak karena memakai MySQL.
- **Tidak terdeteksi sebelumnya:** FUN-41 mengirim berurutan.
- **Saran:** pakai penghitung atomik sendiri (mis. `Cache::add` lalu `Cache::increment` tanpa penulisan ulang, atau lock per key). Perlu persetujuan karena mengubah kode aplikasi.

## Keputusan pengguna (2026-12-10)

BUG-01 dan BUG-02 diperbaiki di Fase 7. Syarat: penyebab BUG-02 dibuktikan dulu tanpa mengubah kode aplikasi; tiap bug diperbaiki dan diuji ulang terpisah.

## OBS-01 — `favicon.ico` 404 pada frontend — Kosmetik

- **Ditemukan oleh:** UI-01. Konsol browser mencatat `GET /favicon.ico` 404; folder `frontend/public` tidak ada.
- **Dampak:** tidak ada pengaruh fungsi; tab browser tanpa ikon dan satu galat di konsol pada tiap halaman.
- **Saran:** tambahkan favicon (App Router mendukung `src/app/icon.*`). Perlu persetujuan.

## OBS-02 — Satu tes bawaan selalu dilewati di mesin ini — Rendah

- **Ditemukan oleh:** REG-01 (`1217 tes, 1216 lulus, 1 dilewati`).
- **Tes:** `Tests\Feature\Sast\SemgrepRunnerTest::test_platform_rules_are_valid_for_real_semgrep`.
- **Penyebab (terverifikasi dari kode):** tes mengecek `semgrep --version` dengan pola `^\d+\.\d+` pada keluaran gabungan stdout+stderr. Semgrep 1.180.0 mencetak baris kosong dan pemberitahuan "A new version of Semgrep is available" sebelum nomor versi, sehingga pola tidak cocok dan tes menganggap Semgrep tidak ada.
- **Verifikasi pengganti:** `semgrep scan --validate --config backend/tooling/semgrep --metrics=off` → "Configuration is valid - found 0 configuration error(s), and 7 rule(s)."
- **Dampak:** validasi rule platform tidak pernah berjalan otomatis pada versi Semgrep yang memberi pemberitahuan pembaruan.
- **Saran:** ambil baris versi dari keluaran dengan `preg_match('/^\d+\.\d+/m', ...)` atau jalankan dengan `SEMGREP_ENABLE_VERSION_CHECK=0`. Perlu persetujuan.

## Pengamatan lain (bukan cacat)

| Kode | Pengamatan |
|---|---|
| OBS-03 | Laravel menerima ID session yang tidak dikenal (cookie lama setelah logout) dan menulis sesi kosong baru dengan ID itu saat request berikutnya. Tidak terautentikasi (`/auth/me` tetap 401) dan sesuai perilaku bawaan Laravel; dicatat karena membuat key Redis muncul lagi setelah logout bila cookie lama dipakai. FUN-55 memeriksa key **segera setelah logout**. |
| OBS-04 | `/auth/me` 401 untuk tamu muncul sebagai galat konsol (normal, frontend mengecek sesi). Tidak dihitung cacat. |
| OBS-05 | FUN-25 pertama kali dijalankan dengan FX-CODE dan `AUDIT_SEMGREP_TIMEOUT=1`: Semgrep selesai 0,89 dtk (di bawah 1 dtk), sehingga timeout tidak terpicu. Itu kesalahan rancangan tes, bukan cacat aplikasi. Tes diganti dengan FX-BANYAK (600 berkas JS); timeout terpicu dan ditangani benar (`sast=partial`, Semgrep gagal "waktu habis", SCA tetap `completed`). |
| OBS-06 | Cookie sesi uji pertama kali tidak di-URL-encode oleh harness; PHP men-decode `+` menjadi spasi sehingga cookie bisa tertolak (terlihat di UI-08). Kesalahan harness, diperbaiki di `harness.py`; bukan cacat aplikasi. |
| OBS-07 | (Selesai 2026-12-10) FUN-11 sempat `TIDAK DIJALANKAN` karena URL repositori belum ada; dijalankan di Fase 4 dengan repo publik pihak lain dan PASS. |
| OBS-08 | Hasil FX-CODE: Semgrep 7 temuan dan ESLint 2 dari 20 pola yang ditanam. Analisis tingkat deteksi dilakukan di ACC-01 (Fase 6), bukan di sini. |
| OBS-09 | Fase 4 (INT-01, 02, 03, 05, 07, 08, 09, 11, 12, 13, 14): tidak ada temuan cacat baru. Latensi LLM nyata dengan model gratis 94,2–151,3 dtk (batas timeout 250 dtk). |
| OBS-10 | ACC-01: deteksi SAST pada FX-CODE 9/20 (45%), di bawah target indikatif 80%. Penyebab utama: cakupan aturan platform sempit (7 aturan Semgrep + eslint-plugin-security). Rincian di `results/accuracy.md`. Aturan tidak diubah. |
| OBS-11 | ACC-03 S3: rekomendasi AI menyebut "6 paket" padahal data memuat 5. Validator tidak memeriksa angka hitungan dalam teks. |
| OBS-12 | ACC-03 S5: jawaban LLM nyata ditolak (`missing_field:sca`) karena key `sca` tidak disertakan; pengguna mendapat 502 dan harus mencoba lagi. Satu dari 5 panggilan nyata. Penolakan sesuai aturan validator. |
