# Hasil Pengujian Kinerja Dasar (Fase 5, Locust)

Dijalankan 2026-12-10 08:15:14 WIB sampai 2026-12-10 08:36:31 WIB. Disusun `testing/load/make_load_report.py` dari `testing/evidence/load/summary.json`. Laporan HTML/CSV per tahap ada di `testing/evidence/load/`.

**Hasil berlaku hanya untuk skenario uji ini (satu mesin, layanan eksternal ditiru, `APP_DEBUG=true`) dan bukan kapasitas production.**

## Lingkungan dan batasan

- Mesin: Apple M4 (10 core), RAM 16 GB, macOS 15.5 (24F74). Locust, server, worker, MySQL, dan Redis berjalan di **mesin yang sama**.
- Server: `php -S` dengan 4 proses (`PHP_CLI_SERVER_WORKERS=4`), satu queue worker. `APP_DEBUG=true`. Bukan konfigurasi production.
- **Ditiru (P3):** OSV.dev (selalu 0 advisori) dan LLM (tidak dipanggil). `APP_ENV=testing`, batas rate dinaikkan, CSRF dilewati Laravel. LOAD-07 memakai P1 (batas bawaan); dua audit yang diterima memanggil OSV.dev asli.
- Fixture: `FX-CLEAN` (proyek npm kecil). Jeda tiap pengguna virtual 1–3 dtk. Tiap tahap 2 menit.
- Bobot baca: status 4, health 2, findings 2, metrics 1, dependencies 1, vulnerabilities 1. LOAD-04 menambah unggah dengan bobot 1 (±8% request).
- Angka waktu dalam milidetik. Waktu scan dihitung dari kolom DB beresolusi 1 detik.
- Hasil menggambarkan mesin ini, bukan kapasitas production.

## Kriteria lulus

| Kriteria (dikunci, `01-test-plan.md` §6) | Hasil | Status |
|---|---|---|
| Failure 5xx+timeout = 0% pada 5 dan 10 VU | 0.0% dan 0.0% | **Tercapai** |
| Failure < 1% pada 25 VU | 0.0% | **Tercapai** |
| p95 endpoint baca < 500 ms | tertinggi 31 ms (LOAD-01–03) | **Tercapai** |
| p95 /health < 200 ms | tertinggi 21 ms | **Tercapai** |
| p95 POST /audits ZIP ≤ 1 MB < 2.000 ms | tertinggi 34 ms (LOAD-04) | **Tercapai** |
| Scan fixture kecil, satu worker, tanpa antrean < 60 dtk | maks 2 dtk dari 5 audit | **Tercapai** |

## Endpoint baca (LOAD-01, 02, 03) dan stress ringan (LOAD-05)

| Tahap | VU | Request | RPS | Rata-rata | Median | p95 | p99 | 5xx/timeout | p95 /health | p95 POST /audits |
|---|---|---|---|---|---|---|---|---|---|---|
| LOAD-01 | 5 | 298 | 2.49 | 21 | 21 | 28 | 31 | 0.00% | 21 | - |
| LOAD-02 | 10 | 587 | 4.91 | 19 | 20 | 26 | 29 | 0.00% | 17 | - |
| LOAD-03 | 25 | 1504 | 12.54 | 17 | 17 | 25 | 29 | 0.00% | 17 | - |
| LOAD-05-25vu | 25 | 1502 | 12.55 | 17 | 17 | 24 | 29 | 0.00% | 19 | - |
| LOAD-05-50vu | 50 | 2996 | 24.99 | 15 | 14 | 23 | 35 | 0.00% | 17 | - |
| LOAD-05-75vu | 75 | 4523 | 37.71 | 12 | 11 | 21 | 42 | 0.00% | 14 | - |

LOAD-05 hanya memakai endpoint baca. Sampai 75 VU tidak ada 5xx maupun timeout, sehingga **titik mulai gagal tidak tercapai** dan aturan berhenti (5xx > 5%) tidak terpicu. Kapasitas maksimum tidak diketahui.

![p95](../evidence/load/grafik-p95.png)
![RPS](../evidence/load/grafik-rps.png)

## Campuran baca + unggah (LOAD-04)

| Tahap | VU | Request | RPS | Rata-rata | Median | p95 | p99 | 5xx/timeout | p95 /health | p95 POST /audits |
|---|---|---|---|---|---|---|---|---|---|---|
| LOAD-04-5vu | 5 | 299 | 2.49 | 18 | 19 | 28 | 30 | 0.00% | 22 | 30 |
| LOAD-04-10vu | 10 | 599 | 5.01 | 13 | 9 | 26 | 30 | 0.00% | 16 | 34 |
| LOAD-04-25vu | 25 | 1519 | 12.67 | 8 | 8 | 11 | 22 | 0.00% | 6 | 12 |

| Tahap | Audit dibuat | Selesai | Antre→selesai rata-rata / p95 / maks (dtk) | Pemrosesan rata-rata / maks (dtk) | Antrean maks | Waktu menghabiskan sisa antrean (dtk) |
|---|---|---|---|---|---|---|
| LOAD-04-5vu | 23 | 23 | 1.7 / 2 / 3 | 1.2 / 2 | 1 | 0.0 |
| LOAD-04-10vu | 54 | 54 | 2.4 / 4 / 4 | 1.3 / 2 | 3 | 0.0 |
| LOAD-04-25vu | 136 | 136 | 24.1 / 54 / 59 | 1.3 / 2 | 42 | 58.8 |

![antrean](../evidence/load/grafik-antrean.png)

## Batas bawaan dari satu IP (LOAD-07)

| Jenis respons POST /audits | Jumlah |
|---|---|
| 202 diterima | 3 |
| 429 batas harian (diharapkan) | 237 |
| 429 batas per menit 120 (diharapkan) | 58 |
| 5xx / timeout (kegagalan) | 0 |

Batas harian guest adalah 2, tetapi **3 audit diterima**. Ini cacat **BUG-02** (`findings.md`), direproduksi terpisah di `evidence/load/repro-limit.txt`.

## Satu worker vs dua worker (LOAD-06)

Profil P3, 2026-12-10 08:39:54 WIB sampai 2026-12-10 08:41:27 WIB. 10 audit `FX-CLEAN` dikirim berurutan tanpa menunggu yang sebelumnya selesai. Waktu dihitung di sisi klien dari kirim sampai status final (polling 0,1 dtk). Diulang 3 putaran berselang-seling.

| Putaran | Worker | Waktu selesai rata-rata (dtk) | Maksimum (dtk) | Selesai |
|---|---|---|---|---|
| 1 | 1 | 8.24 | 14.15 | 10/10 |
| 1 | 2 | 5.03 | 8.17 | 10/10 |
| 2 | 1 | 8.31 | 14.26 | 10/10 |
| 2 | 2 | 4.82 | 8.01 | 10/10 |
| 3 | 1 | 8.26 | 14.18 | 10/10 |
| 3 | 2 | 4.81 | 7.94 | 10/10 |
| **Rata-rata 3 putaran** | **1** | **8.27** | **14.20** | |
| **Rata-rata 3 putaran** | **2** | **4.89** | **8.04** | |

Dua worker memangkas waktu selesai rata-rata sekitar 41% pada skenario ini.

## Analisis

1. **Endpoint baca ringan pada beban ini.** p95 tetap puluhan milidetik dari 5 sampai 75 VU, RPS naik sebanding jumlah pengguna. Dengan ±38 request/detik dan rata-rata ±12 ms, rata-rata hanya sekitar 0,5 proses PHP yang sibuk dari 4, jadi server belum jenuh.
2. p95 sedikit **turun** saat beban naik. Penyebabnya tidak diselidiki (dugaan: efek pemanasan proses/CPU), sehingga tidak diklaim sebagai peningkatan kinerja.
3. **Bottleneck: satu queue worker.** Pada 25 VU unggahan masuk ±1.13/dtk, sedangkan worker hanya menyelesaikan ±0.76/dtk (±1.3 dtk per audit). Antrean mencapai 42 dan waktu antre→selesai naik sampai 59 dtk. Request HTTP tetap cepat karena pemindaian berjalan di latar belakang (NFR-05).
4. Semua audit akhirnya `completed`; tidak ada job hilang.

## Saran realistis

- Jalankan 2 atau lebih queue worker (mis. lewat Supervisor) bila unggahan melebihi ±1 per 1,3 detik secara terus-menerus. Pada LOAD-06 (10 audit) dua worker lebih cepat; pengaruh lebih dari dua worker tidak diukur.
- Tampilkan posisi/keterangan antrean di UI agar pengguna tahu audit sedang menunggu.
- Perbaiki BUG-02 sebelum batas guest dianggap dapat diandalkan.
- Untuk production: web server dengan PHP-FPM dan `APP_DEBUG=false`, lalu ukur ulang.

## Tidak diuji

Lebih dari dua worker, beban dengan repositori besar, beban LLM/OSV nyata, dan durasi panjang (soak).
