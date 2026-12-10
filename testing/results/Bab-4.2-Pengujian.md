# 4.2 Pengujian

Pengujian dilakukan untuk membuktikan bahwa solusi yang diimplementasikan bekerja sesuai rancangan dan spesifikasi, mencakup fungsi, antarmuka pemrograman (API), konektivitas antarkomponen, kinerja dasar, dan evaluasi deteksi. Seluruh angka pada subbab ini berasal dari eksekusi nyata dan dapat ditelusuri ke berkas bukti pada folder `testing/`. Daftar lengkap test case tersedia pada `testing/results/Lampiran-4.2.md`.

## 4.2.1 Strategi dan Lingkungan Pengujian

### Jenis pengujian

| Jenis | Alat | Alasan dipilih |
|---|---|---|
| Fungsional (black-box melalui HTTP) | pytest, requests | Memeriksa perilaku tiap kebutuhan fungsional pada sistem yang benar-benar berjalan. |
| Antarmuka | Selenium (Chrome headless) | Alur utama dilakukan pengguna melalui halaman web. |
| API | pytest, requests | Frontend dan backend terhubung melalui kontrak API. |
| Konektivitas dan integrasi | pytest dengan komponen nyata | Sistem bergantung pada MySQL, Redis, Semgrep, ESLint, OSV.dev, LLM, dan Git. |
| Kinerja dasar | Locust | Pemindaian berjalan di latar belakang sehingga respons dan antrean perlu diukur. |
| Evaluasi deteksi | Proyek contoh dengan pola yang sengaja ditanam | Mengetahui apa yang terdeteksi dan apa yang terlewat. |
| Regresi | PHPUnit, `node --test` | Memastikan suite yang sudah ada tetap lulus. |

Test case dibagi menjadi prioritas Inti dan Opsional. Dari 130 ID yang direncanakan, 99 dijalankan atau disiapkan dan 31 test case Opsional tidak dijalankan.

### Lingkungan

| Komponen | Nilai |
|---|---|
| Perangkat | MacBook, Apple M4 (10 core), RAM 16 GB, macOS 15.5 |
| Backend | PHP 8.4.26, Laravel 13.45.0, server `php -S` dengan router Laravel (4 proses), satu queue worker |
| Frontend | Next.js 16 (build produksi, `next start`) |
| Basis data dan antrean | MySQL 9.4.0 (`audit_app_testing`), Redis 8.10.2 (DB 5 dan 6) |
| Alat pemindai | Semgrep 1.180.0 (aturan lokal), ESLint dengan `eslint-plugin-security`, Node v25.2.1 |
| Alat uji | Python 3.14.8, pytest 9.2.0, Selenium 4.54.0, Locust 2.48.0, PHPUnit 12.5.44, Chrome 158 |

Pengujian memakai basis data dan Redis khusus pengujian. Server dijalankan dengan beberapa profil: batas bawaan, batas dilonggarkan, layanan eksternal tiruan, dan kondisi gangguan. Login pengujian memakai pengguna dan sesi yang dibuat langsung pada basis data pengujian karena login Google tidak dapat diotomasi.

### Data uji

Data uji berupa proyek kecil pada `testing/fixtures/`: proyek bersih, proyek dengan dependensi versi lama (lockfile versi 2 dan 3), proyek JavaScript/TypeScript dengan 20 pola berbahaya yang ditanam, serta arsip ZIP bermasalah (terlalu besar, rusak, zip slip, symlink, zip bomb, terenkripsi). Kode pada data uji hanya dipindai dan tidak pernah dijalankan.

### Hasil regresi

`php artisan test` menjalankan 1.218 tes: 1.217 lulus dan 1 dilewati. `npm test` pada frontend menjalankan 58 tes dan seluruhnya lulus. (Bukti: `testing/evidence/regression/`.)

## 4.2.2 Pengujian Fungsional

Sebanyak 54 test case fungsional dan 5 skenario antarmuka dijalankan, seluruhnya lulus setelah perbaikan pada 4.2.8. Tabel berikut memuat kasus yang representatif. (Bukti: `testing/results/functional.md`.)

| ID | Kebutuhan | Skenario | Hasil aktual | Status |
|---|---|---|---|---|
| FUN-01 | FR-05 | Unggah ZIP valid | HTTP 202, status awal `queued`, akhirnya `completed` | Lulus |
| FUN-02 | NFR-06 | Unggah ZIP lebih dari 50 MB | HTTP 413, tidak ada audit baru | Lulus |
| FUN-07 | NFR-01 | ZIP berisi path keluar direktori | `ZIP_SLIP_DETECTED`, tidak ada berkas di luar workspace | Lulus |
| FUN-09 | NFR-01 | Zip bomb dan ZIP terenkripsi | `ARCHIVE_TOO_LARGE`, `ARCHIVE_ENCRYPTED`, server tetap sehat | Lulus |
| FUN-12 | FR-05 | URL Git dengan host tidak diizinkan | HTTP 422 dengan pesan host yang didukung | Lulus |
| FUN-13 | NFR-01 | URL `http`, berkredensial, IP lokal, metadata, port lain | Seluruhnya HTTP 422 | Lulus |
| FUN-15 | NFR-07 | Pembersihan berkas sementara | 8 audit diperiksa, tidak ada sisa | Lulus |
| FUN-20 | FR-06 | Pemindaian proyek berpola berbahaya | 9 temuan (Semgrep 7, ESLint 2) | Lulus |
| FUN-23 | NFR-01 | Konfigurasi pemindai milik repositori target | Diabaikan; temuan tetap dilaporkan | Lulus |
| FUN-25 | NFR-03 | Semgrep melewati batas waktu | SAST `partial` dengan pesan, SCA tetap `completed` | Lulus |
| FUN-32 | FR-07 | Dependensi rentan (lockfile v2 dan v3) | 16 advisori pada 5 paket (kueri OSV.dev 2026-12-10 09:10 WIB) | Lulus |
| FUN-33 | NFR-08 | Proyek tanpa advisori | 0 advisori disertai catatan "bukan jaminan bebas kerentanan" | Lulus |
| FUN-37 | NFR-04 | OSV.dev tidak terjangkau | SCA `failed` dengan pesan, SAST `completed` | Lulus |
| FUN-41 | FR-01 | Batas audit guest | Permintaan ke-3 ditolak HTTP 429 | Lulus |
| FUN-43 | FR-01 | Token guest salah atau hilang | 18 percobaan, seluruhnya 404 | Lulus |
| FUN-55 | FR-03 | Logout | HTTP 204, sesi terhapus, cookie lama ditolak | Lulus |
| FUN-56 | FR-03 | Permintaan tanpa token CSRF | HTTP 419; dengan token diterima | Lulus |
| FUN-58 | FR-03 | Akses audit milik pengguna lain | Seluruh endpoint 404 | Lulus |
| FUN-60 | FR-08 | Rekomendasi AI dengan LLM nyata | HTTP 201 dalam 142,7 detik (bukti tersimpan 2026-12-09) | Lulus |
| FUN-66 | FR-04 | Kuota AI habis | HTTP 429, LLM tidak dipanggil | Lulus |
| FUN-70 | FR-10 | Ekspor JSON | Jumlah temuan 9, dependensi 5, kerentanan 16, sama dengan API | Lulus |
| UI-02 | FR-05, FR-09 | Guest mengunggah ZIP melalui halaman web | Ringkasan layar 9 temuan, sama dengan API | Lulus |
| UI-08 | FR-10 | Ekspor PDF dan JSON dari halaman web | PDF 3 halaman dan JSON terunduh | Lulus |

[GAMBAR: testing/evidence/ui/UI-01-halaman-utama.png]
[GAMBAR: testing/evidence/ui/UI-02-b-ringkasan.png]
[GAMBAR: testing/evidence/ui/UI-02-c-sast.png]
[GAMBAR: testing/evidence/ui/UI-02-d-sca.png]
[GAMBAR: testing/evidence/ui/UI-08-b-modal.png]

Rekomendasi AI diuji dengan layanan tiruan untuk kondisi gagal (jawaban rusak, batas waktu, dan referensi yang tidak ada). Pada ketiga kondisi, permintaan ditolak dengan kode kesalahan yang sesuai dan kuota pengguna dikembalikan.

## 4.2.3 Pengujian API

Sebanyak 15 test case API dijalankan dan seluruhnya lulus pada run akhir. (Bukti: `testing/results/api.md`.)

| ID | Endpoint atau aspek | Hasil aktual | Status |
|---|---|---|---|
| API-01 | `GET /health` | 200, basis data dan Redis `ok` | Lulus |
| API-02 | `POST /audits` | 202 dengan skema audit tanpa identitas internal; 413 dan 422 sesuai kontrak | Lulus |
| API-06 | `GET /audits/{id}` | Nilai belum tersedia dikirim `null`; ID tidak valid 404 | Lulus (setelah perbaikan) |
| API-07 | `GET /findings` dengan filter | Filter dan urutan severity bekerja; nilai tidak dikenal 422 | Lulus |
| API-11 | `GET /vulnerabilities/{id}` | Detail advisori tanpa versi perbaikan; ID lain 404 | Lulus |
| API-15 | Metode HTTP salah | 405 `METHOD_NOT_ALLOWED` | Lulus |
| API-17 | Format kesalahan | 401, 404, 405, 413, 422 memakai format seragam | Lulus |
| API-18 | Header keamanan | `no-store`, `nosniff`, tanpa izin CORS untuk origin lain | Lulus |

## 4.2.4 Pengujian Konektivitas dan Integrasi

Sebanyak 11 test case integrasi memakai komponen nyata dan seluruhnya lulus. (Bukti: `testing/results/integration.md` dan `testing/evidence/data/int/`.)

| ID | Komponen | Hasil aktual | Status |
|---|---|---|---|
| INT-01 | Laravel dan MySQL | 12 tabel sesuai rancangan; data tersimpan sama dengan API; penghapusan berantai bekerja | Lulus |
| INT-02 | Laravel dan antrean Redis | Job tertahan saat worker mati dan diproses setelah worker menyala | Lulus |
| INT-05 | Semgrep dan ESLint | Keduanya `completed`; 7 dan 2 temuan tersimpan | Lulus |
| INT-07 | OSV.dev | 5 paket diperiksa, 16 advisori, 8,0 detik (2026-12-10 09:12 WIB) | Lulus |
| INT-08 | OSV.dev tidak menjawab | SCA `failed` setelah 19,2 detik, SAST `completed` | Lulus |
| INT-09 | LLM nyata | Rekomendasi berhasil dalam 151,3 detik (bukti tersimpan 2026-12-10) | Lulus |
| INT-11 | Alur unggah sampai ekspor tanpa antarmuka | Angka pada ekspor sama dengan API (bukti tersimpan 2026-12-10) | Lulus |
| INT-13 | Git clone repositori publik | `commit_sha` sama dengan HEAD repositori; selesai 34,6 detik | Lulus |

Selain itu, pembersihan workspace (INT-12) dan hubungan frontend dengan backend melalui proxy (INT-14) juga lulus. Panggilan LLM nyata dibatasi lima kali dan seluruh anggaran terpakai pada pengujian awal. Karena itu tes yang memanggil LLM tidak diulang pada run akhir dan memakai bukti yang tersimpan.

Repositori publik yang dipakai: `https://github.com/gothinkster/node-express-realworld-example-app` (diuji 2026-12-10, hanya dibaca).

## 4.2.5 Pengujian Kinerja Dasar

Beban dibangkitkan dengan Locust selama dua menit per tahap. OSV.dev dan LLM ditiru agar yang diukur adalah aplikasi sendiri. Hasil ini berlaku untuk skenario uji (satu mesin, layanan eksternal ditiru, `APP_DEBUG=true`) dan bukan kapasitas lingkungan produksi. (Bukti: `testing/results/load.md` dan `testing/evidence/load/`.)

| ID | Skenario | Pengguna virtual | Request | RPS | p95 (ms) | Gagal (5xx/timeout) |
|---|---|---|---|---|---|---|
| LOAD-01 | Membaca status dan hasil | 5 | 306 | 2,55 | 29 | 0% |
| LOAD-02 | Membaca status dan hasil | 10 | 593 | 4,96 | 26 | 0% |
| LOAD-03 | Membaca status dan hasil | 25 | 1.498 | 12,49 | 26 | 0% |
| LOAD-04 | Membaca dan mengunggah | 5 / 10 / 25 | 298 / 610 / 1.500 | 2,50 / 5,09 / 12,51 | 29 / 26 / 12 | 0% |
| LOAD-05 | Stress ringan (baca) | 25 / 50 / 75 | 1.469 / 3.011 / 4.510 | 12,26 / 25,11 / 37,63 | 25 / 23 / 21 | 0% |
| LOAD-06 | 10 audit: satu dan dua worker | - | 10 per putaran, 3 putaran | - | rata-rata 8,26 dtk dan 4,78 dtk | 10/10 selesai |
| LOAD-07 | Unggah berulang dari satu IP | 5 | 305 | - | 26 | 0%; 2 diterima, 303 ditolak 429 sesuai batas |

Seluruh kriteria yang ditetapkan sebelum pengujian tercapai: tingkat gagal 0%, p95 endpoint baca tertinggi 31 ms (batas 500 ms), p95 `/health` 21 ms (batas 200 ms), p95 unggah 34 ms (batas 2.000 ms), dan pemindaian fixture kecil tanpa antrean paling lama 3 detik (batas 60 detik).

[GAMBAR: testing/evidence/load/grafik-p95.png]
[GAMBAR: testing/evidence/load/grafik-rps.png]
[GAMBAR: testing/evidence/load/grafik-antrean.png]

Sampai 75 pengguna virtual tidak ditemukan kegagalan, sehingga titik mulai gagal tidak tercapai dan kapasitas maksimum tidak diketahui. Bottleneck yang terlihat adalah satu queue worker. Pada 25 pengguna, unggahan masuk sekitar 1,04 per detik sedangkan penyelesaian sekitar 0,72 per detik. Antrean mencapai 37 dan waktu dari antre sampai selesai mencapai 52 detik, sementara respons HTTP tetap cepat. Dengan dua worker, waktu selesai rata-rata 10 audit turun sekitar 42%.

## 4.2.6 Evaluasi Deteksi

Hasil pada bagian ini hanya berlaku untuk data uji dan tidak menggambarkan akurasi pada proyek umum. (Bukti: `testing/results/accuracy.md`.)

| ID | Evaluasi | Hasil | Status |
|---|---|---|---|
| ACC-01 | Deteksi SAST pada 20 pola tertanam | 9 terdeteksi (45%), 11 terlewat, 0 temuan di luar pola | Target indikatif 80% tidak tercapai |
| ACC-01b | Proyek bersih | 0 temuan | Lulus |
| ACC-02 | Kesesuaian ID advisori dengan OSV.dev (2026-12-10 09:37 WIB) | 32 dari 32 (100%) | Lulus |
| ACC-03 | Kualitas rekomendasi AI pada 5 sampel | 4 menghasilkan jawaban, 1 ditolak validator | Dinilai kualitatif |

| Kategori OWASP | Ditanam | Terdeteksi |
|---|---|---|
| A01 Broken Access Control | 3 | 1 |
| A02 Cryptographic Failures | 3 | 2 |
| A03 Injection (termasuk XSS) | 6 | 5 |
| A05 Security Misconfiguration | 3 | 1 |
| A07 Identification and Authentication Failures | 3 | 0 |
| A08 Software and Data Integrity | 1 | 0 |
| A10 SSRF | 1 | 0 |

Pola yang terlewat umumnya tidak memiliki aturan pada pemindai yang dikonfigurasi, antara lain SQL injection, kredensial yang ditulis di kode, SSRF, open redirect, dan konfigurasi cookie serta CORS. Satu pola berupa cacat logika otorisasi yang memang tidak dapat ditemukan oleh pemindai berbasis pola. ACC-02 menguji bahwa data dari OSV.dev diteruskan dengan utuh, bukan menguji kebenaran data OSV.dev.

ACC-03 merupakan evaluasi kualitatif terbatas pada 5 sampel [ISI MANUAL: dinilai ulang oleh penulis]. Pada penilaian awal yang dibantu asisten AI, empat jawaban relevan dengan temuan dan seluruh rujukannya valid. Satu jawaban memuat angka yang salah (menyebut 6 paket, data berisi 5). Satu permintaan ditolak karena jawaban LLM tidak memuat bagian SCA. Jawaban tidak memuat kode patch sesuai rancangan, sehingga validitas sintaks patch tidak dinilai.

## 4.2.7 Pengujian Penerimaan Pengguna (UAT)

UAT belum dilaksanakan karena belum ada responden. Instrumen sudah disiapkan pada `testing/uat/`: lima skenario tugas, kuesioner System Usability Scale 10 butir, tiga pertanyaan terbuka, lembar rekap, dan skrip penghitung skor. Tidak ada skor kegunaan yang diklaim. Hal ini menjadi keterbatasan pengujian.

[ISI MANUAL: hasil UAT bila sudah ada responden]

## 4.2.8 Pembahasan Hasil Pengujian

### a. Kesesuaian dengan rancangan

Seluruh kebutuhan fungsional FR-01 sampai FR-10 memiliki minimal satu test case yang dijalankan dan lulus. Pemindaian berjalan di latar belakang, SAST dan SCA tidak saling menggagalkan, hasil kosong tidak dinyatakan aman, dan akses audit terbatas pada pemiliknya. Beberapa rancangan awal berbeda dari implementasi dan diuji sesuai implementasi: autentikasi memakai sesi Sanctum (bukan JWT), kuota AI direset berdasarkan tanggal (tanpa cron), serta rekomendasi AI diberikan per audit tanpa tampilan perbandingan kode.

Pengujian menemukan dua cacat yang kemudian diperbaiki dan diuji ulang secara terpisah.

| ID | Cacat | Perbaikan | Sebelum | Sesudah |
|---|---|---|---|---|
| BUG-01 | ID audit berhuruf besar diterima, tidak sesuai kontrak API | Pencarian audit menolak ID berhuruf besar | API-06 gagal (HTTP 200) | API-06 lulus (HTTP 404) |
| BUG-02 | Batas audit harian dapat dilampaui oleh permintaan serentak | Penghitungan jatah dilakukan di dalam lock per kunci | 5 dari 10 percobaan pada awal hari melampaui batas | 0 dari 60 percobaan |

Penyebab BUG-02 dibuktikan sebelum kode diubah: penghitung bawaan framework dapat menimpa hitungan ketika beberapa permintaan pertama datang bersamaan. Cacat ini tidak terlihat pada pengujian berurutan dan ditemukan melalui pengujian beban. (Bukti: `testing/evidence/bug/`.)

### b. Kelebihan sistem

- Penanganan arsip dan URL berbahaya sesuai harapan pada seluruh kasus yang diuji.
- Kegagalan layanan eksternal menghasilkan status dan pesan yang jelas tanpa menghentikan tahap lain.
- Data yang diteruskan dari OSV.dev sesuai dengan sumbernya pada data uji.
- Respons API tetap cepat pada beban uji karena pemindaian dipisahkan ke antrean.
- Tidak ada temuan palsu pada proyek bersih yang diuji.

### c. Keterbatasan

- Deteksi SAST hanya 45% pada data uji karena cakupan aturan masih sempit; hasil kosong tidak berarti kode bebas kerentanan.
- Cakupan bahasa hanya JavaScript/TypeScript dan paket npm.
- Rekomendasi AI lambat pada model yang dipakai (82,5 sampai 151,3 detik pada jawaban yang berhasil), dapat ditolak validator, dan dapat memuat angka yang keliru.
- Direktori kerja sementara bukan isolasi penuh.
- Login Google tidak diuji sampai selesai; pengujian memakai sesi buatan pada basis data pengujian.
- Pengujian hanya pada satu mesin dengan Chrome; belum diuji pada server produksi, HTTPS, reverse proxy, Windows, Safari, atau Firefox.
- Batas permintaan umum per menit memakai penghitung yang sama dengan BUG-02 dan belum diuji terhadap kondisi serentak.
- Sebanyak 31 test case Opsional tidak dijalankan dan UAT belum dilaksanakan.

### d. Peluang penyempurnaan

- Menambah aturan Semgrep untuk SQL injection, kredensial tertanam, SSRF, open redirect, serta konfigurasi cookie dan CORS.
- Menjalankan dua atau lebih queue worker dengan pengawas proses, dan menampilkan keterangan antrean pada antarmuka.
- Memeriksa angka pada teks rekomendasi AI atau menampilkannya langsung dari data sistem.
- Memakai model LLM yang lebih cepat atau memproses rekomendasi di latar belakang.
- Melaksanakan UAT dengan responden sasaran.
- Menambahkan favicon dan memperbaiki satu tes bawaan yang selalu dilewati.
