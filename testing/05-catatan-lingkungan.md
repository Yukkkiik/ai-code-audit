# 05 — Catatan Lingkungan Pengujian

Dicatat 2026-12-09 atas permintaan pengguna.

## Server uji memakai `php -S` dengan router Laravel, bukan `artisan serve`

Server HTTP untuk pengujian dijalankan dengan perintah berikut (lihat `testing/run/start.sh`):

```
cd backend/public && PHP_CLI_SERVER_WORKERS=4 php -S 127.0.0.1:8000 ../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php
```

Berkas `server.php` itu adalah router yang sama dengan yang dipakai `php artisan serve`, sehingga aplikasi yang dilayani identik.

**Alasan:** pengujian memakai beberapa profil (P1–P4) yang menimpa variabel lingkungan per proses (mis. `APP_ENV`, `AUDIT_RATE_*`, `AUDIT_OSV_BASE_URL`, `REDIS_PORT`). `artisan serve` memulai server lewat proses perantara dan penerusan variabel lingkungannya tidak diverifikasi dalam pengujian ini (tidak dicoba), sehingga penimpaan profil belum tentu sampai ke aplikasi. Dengan `php -S` langsung, seluruh variabel yang diekspor skrip profil diwarisi proses PHP, dan efeknya dapat dibuktikan (mis. kondisi `/health` 503 saat `REDIS_PORT` salah). Berkas `backend/.env` tidak diubah.

**Dampak pada interpretasi hasil:** perilaku HTTP aplikasi sama dengan `artisan serve`. Yang berbeda hanya cara proses dinyalakan; tidak ada kode aplikasi yang diubah. Keterbatasan: `php -S` bukan server production, dan 4 proses PHP (`PHP_CLI_SERVER_WORKERS=4`) berbagi satu port.

## Ringkasan lain

| Hal | Nilai |
|---|---|
| Mesin | Apple M4, 10 core, RAM 16 GB, macOS 15.5 |
| Database / Redis | `audit_app_testing`; Redis DB 5 (queue/session) dan 6 (cache/rate limit) |
| Profil | P1 batas bawaan; P2 batas longgar; P3 stub OSV/LLM (`APP_ENV=testing`, CSRF dilewati Laravel); P4 satu gangguan per kasus |
| Queue worker | Satu proses `queue:work redis` per profil |
| Pencegah tidur | `caffeinate -i` dipakai selama tes berjalan |
| Waktu kueri OSV | Setiap angka SCA di `results/` diberi tanggal dan jam (WIB) dari `finished_at` audit yang memanggil OSV.dev |
