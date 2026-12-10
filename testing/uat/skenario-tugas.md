# UAT — Skenario Tugas

Status: **instrumen disiapkan, belum ada responden.** Jangan mengisi jawaban atas nama responden.

## Persiapan fasilitator
- Aplikasi berjalan (backend, queue worker, frontend) di `http://localhost:3000`.
- Berikan berkas `testing/fixtures/zips/FX-COMBO.zip` (proyek contoh; kredensial di dalamnya palsu).
- Batas guest 2 audit per hari per IP: naikkan `AUDIT_RATE_GUEST_PER_DAY` bila beberapa responden bergantian di satu mesin.
- Tugas 4 dan 5 memerlukan login Google sungguhan (OAuth harus dikonfigurasi). Rekomendasi AI memakai kuota dan dapat memakan beberapa menit.

## Tugas

| No | Tugas (dibacakan ke responden) | Berhasil bila |
|---|---|---|
| T1 | Tanpa login, unggah berkas ZIP yang diberikan dan tunggu sampai audit selesai. | Halaman hasil tampil. |
| T2 | Cari satu temuan kode dengan tingkat "high", lalu sebutkan berkas dan nomor barisnya. | Berkas dan baris disebut benar. |
| T3 | Cari satu paket yang punya kerentanan, lalu sebutkan nama dan versinya. | Paket dan versi disebut benar. |
| T4 | Login dengan akun Google, buat audit lagi, lalu minta rekomendasi AI. | Rekomendasi tampil. |
| T5 | Unduh laporan dalam bentuk PDF. | Berkas PDF terbuka. |

Catat per tugas: berhasil tanpa bantuan / berhasil dengan bantuan / gagal, waktu, dan komentar.
