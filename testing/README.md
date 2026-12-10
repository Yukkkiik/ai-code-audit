> **PERINGATAN:** `testing/run/all.sh` mengosongkan database `audit_app_testing` dan key Redis DB 5/6. Jangan dijalankan saat konfigurasi Laravel di-cache (`php artisan config:cache`); jalankan `php artisan config:clear` dulu.

# Pengujian — cara menjalankan ulang dari nol

Semua perintah dari root repo. Pengujian **hanya** memakai database `audit_app_testing` dan Redis DB 5/6. `run/all.sh` **mengosongkan** database testing dan key aplikasi di Redis DB 5/6. Jangan arahkan ke data yang dipakai.

## 1. Prasyarat

macOS atau Linux, PHP 8.4 + Composer, Node (lihat `README.md` root) + npm, Python 3, MySQL, Redis, Git, Semgrep, Google Chrome, `lsof`. `php.ini`: `upload_max_filesize` minimal 51M dan `post_max_size` 55M. `GOOGLE_CLIENT_ID` dan `GOOGLE_REDIRECT_URI` di `backend/.env` harus terisi (dipakai FUN-50; tidak login sungguhan). Port 8000, 3000, 9101, 9102 harus bebas. Skrip memakai `mysql -u root` tanpa password ke `127.0.0.1` dan `sed -i ''` (sintaks macOS).

## 2. Penyiapan (sekali)

Langkah penyiapan ini belum diuji dari clone yang benar-benar kosong; `all.sh` sendiri sudah dijalankan pada salinan ini.

```bash
mysql -uroot -h127.0.0.1 -e "CREATE DATABASE IF NOT EXISTS audit_app_testing CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"

(cd backend && composer install && (cd tooling && npm ci --ignore-scripts) && cp -n .env.example .env && php artisan key:generate)
# isi backend/.env: DB_DATABASE=audit_app_testing, DB_USERNAME=root, DB_PASSWORD=, REDIS_DB=5, REDIS_CACHE_DB=6
(cd backend && php artisan migrate --force)

(cd frontend && npm ci && BACKEND_URL=http://127.0.0.1:8000 npm run build)

python3 -m venv testing/.venv && testing/.venv/bin/pip install -r testing/requirements.txt
testing/.venv/bin/python testing/fixtures/generate.py
```

## 3. Jalankan semua tes (sekitar 40 menit)

```bash
caffeinate -dims testing/run/all.sh      # di Linux tanpa caffeinate
testing/.venv/bin/python testing/make_summary.py
```

Isi: REG-01, REG-02, fungsional, API, UI, integrasi, beban (LOAD-01..07), akurasi (ACC-01, 01b, 02), reproduksi batas serentak, lalu rekap. Perlu internet (OSV.dev, GitHub).

**LLM nyata tidak dipanggil.** `all.sh` meminta `evidence/data/ai-report-real-1..5.json` ada, melewati tes terkait, dan memalsukan `AI_API_KEY`. Memanggil ulang LLM memerlukan keputusan anggaran: hapus berkas bukti yang dimaksud, isi `AI_*` di `backend/.env`, lalu jalankan tesnya satu per satu.

## 4. Menjalankan sebagian

```bash
testing/run/start.sh P2                 # P1 batas bawaan, P2 longgar, P3 stub, P4 + KEY=VALUE gangguan
RUN_TAG=coba testing/.venv/bin/python -m pytest -c testing/pytest.ini --rootdir testing testing/api
testing/run/stop.sh
testing/.venv/bin/python testing/uat/hitung_sus.py     # setelah rekap.csv diisi data responden nyata
```

Profil P3 juga memerlukan `testing/.venv/bin/python testing/run/stub_server.py &`. Test UI memerlukan `testing/run/frontend.sh start`.

## 5. Isi folder

| Path | Isi |
|---|---|
| `01-test-plan.md`, `02-test-priorities.md` | Rencana, kriteria terkunci, prioritas |
| `functional/`, `api/`, `integration/`, `load/`, `accuracy/`, `run/` | Tes dan skrip |
| `results/` | Rekap, temuan, draf `Bab-4.2-Pengujian.md`, `Lampiran-4.2.md` |
| `evidence/` | Bukti run terakhir; `evidence/bug/` bukti perbaikan |
| `arsip-sebelum-perbaikan/` | Hasil dan bukti sebelum BUG-01/BUG-02 diperbaiki |
| `patches/` | Perubahan kode aplikasi untuk BUG-01 dan BUG-02 (`git apply`) |
| `uat/` | Instrumen UAT (kosong) |

Patch sudah diterapkan di working tree salinan ini tetapi belum di-commit. Pada checkout bersih: `git apply testing/patches/BUG-01.patch testing/patches/BUG-02.patch`.
