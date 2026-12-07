# Spesifikasi UI — AuditKode

Sumber data: `API_CONTRACT.md` backend. Arah visual: `auditkode-v4/landing.png`.

| Halaman | Isi dan data |
|---|---|
| `/` | Navbar, bar info, hero + form (ZIP atau URL, `POST /audits`), contoh dashboard, SAST, SCA, rekomendasi AI, cara kerja, keamanan, CTA, footer |
| Dropzone folder | Folder membuka saat berkas diseret lalu menelannya; hanya satu `.zip` (folder mentah ditolak) |
| Modal login | Google saja (`GET /auth/google/redirect`), lanjut sebagai tamu |
| `/login` | Modal login + pesan `?error=oauth_failed` / `oauth_cancelled` |
| `/audits/[id]` | Dimuat dari `GET /audits/{id}` dan di-polling sampai status final (2–5 dtk, jeda saat tab tersembunyi, batas 15 menit). Token guest dari `POST /audits` disimpan di `sessionStorage` dan dikirim lewat `X-Guest-Token`. ID contoh (`mock.ts`) tetap memakai data contoh dan berlabel "contoh". Pratinjau `?contoh=` hanya berlaku untuk SAST/SCA audit contoh. Status `queued`, `ingesting`, `scanning`, `completed`, `partial`, `failed`; status `sast`/`sca` terpisah; `findings_by_severity`, `health_score`, `health_category` (`good`, `fair`, `poor`), temuan teratas (audit nyata: 5 teratas dari `GET /findings?per_page=5` + `meta.scan.note`; kerentanan per keparahan dari `meta.total` tiap `GET /vulnerabilities?per_page=1&severity=…` (5 request) + cakupan dari `meta.scan.coverage`; bagian gagal dimuat tidak menyembunyikan yang lain) |
| `/audits/[id]/sast` | Audit nyata: filter dan paginasi dikirim ke server (`per_page=15`), temuan dan metrik dimuat terpisah (gagal satu tidak menyembunyikan yang lain), kolom Halstead V, baris status per tool dari `meta.scan.tools`. Guest melihat satu ajakan "Login untuk rekomendasi perbaikan" (tanpa rekomendasi). Filter `severity`, `tool`, `category`; `rule_id`, `message`, `code_snippet`; metrik file/fungsi; `meta.scan.note` |
| `/audits/[id]/sca` | Audit nyata: dependensi (25/halaman) dan advisori (15/halaman) dimuat terpisah dengan filter dan paginasi dari server; `null` tampil "tidak diperiksa"/"gagal diperiksa", bukan 0. Detail advisori (`details`, vektor, `reference_urls`) hanya diminta untuk user login saat modal dibuka; guest tidak pernah meminta dan melihat ajakan login. Dependensi (`scope`, `relation`, `version_status`), advisori (`severity`), detail, cakupan. `vulnerabilities_total` berlabel "Kerentanan dependensi" |
| Rekomendasi AI | Di Ringkasan: satu tombol "Minta rekomendasi" untuk SAST dan SCA sekaligus. Audit nyata: target teratas yang belum punya rekomendasi diambil dari `GET /findings` dan `GET /vulnerabilities` per keparahan (critical → info, SAST lalu SCA), sebanyak sisa kuota; satu `POST /remediations` per target, berurutan, berhenti saat kuota habis atau `AI_QUOTA_EXCEEDED`. Rekomendasi sebelumnya dari `GET /remediations` dibuka lewat tombol "Lihat rekomendasi" di halaman SAST dan SCA (tidak ada tombol meminta per temuan). Tiap `POST` boleh menunggu sampai 90 dtk (LLM sinkron 20–60 dtk; request lain tetap 15 dtk; `proxyTimeout` Next 90 dtk) dan UI menulis progres "n dari m". Kuota diambil ulang dari `GET /auth/me` setelah batch. Audit guest yang dibuka user login (daftar `404`) menampilkan penjelasan, bukan tombol (A-49; klaim audit ditunda ke 10.11). Ekspor JSON/PDF client-side hanya ada di audit contoh; ekspor resmi di 10.9/10.10 |
| Modal AI | Diff, `root_cause`, `impact`, `recommendation`, `rationale`, `advisory_notice`, salin. `static_template` tanpa diff |
| Modal kuota | `AI_QUOTA_EXCEEDED`, `resets_on` |
| Modal ekspor | `report.pdf` / `report.json`, audit `completed`/`partial`. Endpoint belum dibangun: tombol nonaktif "belum tersedia" |
| `/history` | `GET /audits` berpaginasi, tanpa hapus atau cari |

Navbar user login: Riwayat dan Keluar (`POST /auth/logout`).
Pratinjau state: `?contoh=loading|kosong|error`.
Tidak ada: persentase progres, jumlah berkas diperiksa, "Uji URL", "Batalkan Pemindaian".
