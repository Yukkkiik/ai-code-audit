# Hasil Pengujian Kinerja Dasar (Fase 5, Locust)

Dijalankan 2026-12-10 09:14:42 WIB sampai 2026-12-10 09:35:54 WIB. Disusun `testing/load/make_load_report.py` dari `testing/evidence/load/summary.json`. Laporan HTML/CSV per tahap ada di `testing/evidence/load/`.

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
| Scan fixture kecil, satu worker, tanpa antrean < 60 dtk | maks 3 dtk dari 5 audit | **Tercapai** |

## Endpoint baca (LOAD-01, 02, 03) dan stress ringan (LOAD-05)

| Tahap | VU | Request | RPS | Rata-rata | Median | p95 | p99 | 5xx/timeout | p95 /health | p95 POST /audits |
|---|---|---|---|---|---|---|---|---|---|---|
| LOAD-01 | 5 | 306 | 2.55 | 21 | 21 | 29 | 34 | 0.00% | 21 | - |
| LOAD-02 | 10 | 593 | 4.96 | 19 | 20 | 26 | 29 | 0.00% | 21 | - |
| LOAD-03 | 25 | 1498 | 12.49 | 18 | 18 | 26 | 31 | 0.00% | 18 | - |
| LOAD-05-25vu | 25 | 1469 | 12.26 | 18 | 17 | 25 | 31 | 0.00% | 18 | - |
| LOAD-05-50vu | 50 | 3011 | 25.11 | 15 | 14 | 23 | 33 | 0.00% | 16 | - |
| LOAD-05-75vu | 75 | 4510 | 37.63 | 13 | 11 | 21 | 51 | 0.00% | 15 | - |

LOAD-05 hanya memakai endpoint baca. Sampai 75 VU tidak ada 5xx maupun timeout, sehingga **titik mulai gagal tidak tercapai** dan aturan berhenti (5xx > 5%) tidak terpicu. Kapasitas maksimum tidak diketahui.

![p95](../evidence/load/grafik-p95.png)
![RPS](../evidence/load/grafik-rps.png)

## Campuran baca + unggah (LOAD-04)

| Tahap | VU | Request | RPS | Rata-rata | Median | p95 | p99 | 5xx/timeout | p95 /health | p95 POST /audits |
|---|---|---|---|---|---|---|---|---|---|---|
| LOAD-04-5vu | 5 | 298 | 2.50 | 18 | 20 | 29 | 34 | 0.00% | 22 | 34 |
| LOAD-04-10vu | 10 | 610 | 5.09 | 13 | 10 | 26 | 31 | 0.00% | 18 | 30 |
| LOAD-04-25vu | 25 | 1500 | 12.51 | 9 | 9 | 12 | 27 | 0.00% | 7 | 13 |

| Tahap | Audit dibuat | Selesai | Antre→selesai rata-rata / p95 / maks (dtk) | Pemrosesan rata-rata / maks (dtk) | Antrean maks | Waktu menghabiskan sisa antrean (dtk) |
|---|---|---|---|---|---|---|
| LOAD-04-5vu | 22 | 22 | 1.9 / 2 / 3 | 1.3 / 2 | 1 | 0.0 |
| LOAD-04-10vu | 56 | 56 | 2.5 / 4 / 4 | 1.3 / 2 | 3 | 0.0 |
| LOAD-04-25vu | 125 | 125 | 31.4 / 51 / 52 | 1.4 / 2 | 37 | 52.7 |

![antrean](../evidence/load/grafik-antrean.png)

## Batas bawaan dari satu IP (LOAD-07)

| Jenis respons POST /audits | Jumlah |
|---|---|
| 202 diterima | 2 |
| 429 batas harian (diharapkan) | 241 |
| 429 batas per menit 120 (diharapkan) | 62 |
| 5xx / timeout (kegagalan) | 0 |

Batas harian guest adalah 2; **2 audit diterima** (sesudah perbaikan BUG-02). Sebelum perbaikan diterima 3 (`arsip-sebelum-perbaikan/results/load.md`).

## Satu worker vs dua worker (LOAD-06)

Profil P3, 2026-12-10 09:35:54 WIB sampai 2026-12-10 09:37:27 WIB. 10 audit `FX-CLEAN` dikirim berurutan tanpa menunggu yang sebelumnya selesai. Waktu dihitung di sisi klien dari kirim sampai status final (polling 0,1 dtk). Diulang 3 putaran berselang-seling.

| Putaran | Worker | Waktu selesai rata-rata (dtk) | Maksimum (dtk) | Selesai |
|---|---|---|---|---|
| 1 | 1 | 8.18 | 14.02 | 10/10 |
| 1 | 2 | 4.81 | 7.89 | 10/10 |
| 2 | 1 | 8.27 | 14.15 | 10/10 |
| 2 | 2 | 4.75 | 7.78 | 10/10 |
| 3 | 1 | 8.32 | 14.2 | 10/10 |
| 3 | 2 | 4.79 | 7.87 | 10/10 |
| **Rata-rata 3 putaran** | **1** | **8.26** | **14.12** | |
| **Rata-rata 3 putaran** | **2** | **4.78** | **7.85** | |

Dua worker memangkas waktu selesai rata-rata sekitar 42% pada skenario ini.

## Analisis

1. **Endpoint baca ringan pada beban ini.** p95 tetap puluhan milidetik dari 5 sampai 75 VU, RPS naik sebanding jumlah pengguna. Pada 75 VU: 38 request/detik x rata-rata 13 ms = rata-rata sekitar 0.5 proses PHP sibuk dari 4, jadi server belum jenuh.
2. p95 sedikit **turun** saat beban naik. Penyebabnya tidak diselidiki (dugaan: efek pemanasan proses/CPU), sehingga tidak diklaim sebagai peningkatan kinerja.
3. **Bottleneck: satu queue worker.** Pada 25 VU unggahan masuk ±1.04/dtk, sedangkan worker hanya menyelesaikan ±0.72/dtk (±1.4 dtk per audit). Antrean mencapai 37 dan waktu antre→selesai naik sampai 52 dtk. Request HTTP tetap cepat karena pemindaian berjalan di latar belakang (NFR-05).
4. Semua audit akhirnya `completed`; tidak ada job hilang.

## Saran realistis

- Jalankan 2 atau lebih queue worker (mis. lewat Supervisor) bila unggahan melebihi ±1 per 1.4 detik secara terus-menerus. Pada LOAD-06 (10 audit) dua worker lebih cepat; pengaruh lebih dari dua worker tidak diukur.
- Tampilkan posisi/keterangan antrean di UI agar pengguna tahu audit sedang menunggu.
- Untuk production: web server dengan PHP-FPM dan `APP_DEBUG=false`, lalu ukur ulang.

## Tidak diuji

Lebih dari dua worker, beban dengan repositori besar, beban LLM/OSV nyata, dan durasi panjang (soak).
