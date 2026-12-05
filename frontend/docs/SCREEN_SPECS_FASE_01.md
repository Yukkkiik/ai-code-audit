# Spesifikasi UI — AuditKode

Sumber data: `API_CONTRACT.md` backend. Arah visual: `auditkode-v4/landing.png`.

| Halaman | Isi dan data |
|---|---|
| `/` | Navbar, bar info, hero + form (ZIP atau URL, `POST /audits`), contoh dashboard, SAST, SCA, rekomendasi AI, cara kerja, keamanan, CTA, footer |
| Dropzone folder | Folder membuka saat berkas diseret lalu menelannya; hanya satu `.zip` (folder mentah ditolak) |
| Modal login | Google saja (`GET /auth/google/redirect`), lanjut sebagai tamu |
| `/login` | Modal login + pesan `?error=oauth_failed` / `oauth_cancelled` |
| `/audits/[id]` | Status `queued`, `ingesting`, `scanning`, `completed`, `partial`, `failed`; status `sast`/`sca` terpisah; `findings_by_severity`, `health_score`, `health_category` (`good`, `fair`, `poor`), temuan teratas |
| `/audits/[id]/sast` | Filter `severity`, `tool`, `category`; `rule_id`, `message`, `code_snippet`; metrik file/fungsi; `meta.scan.note` |
| `/audits/[id]/sca` | Dependensi (`scope`, `relation`, `version_status`), advisori (`severity`), detail, cakupan. `vulnerabilities_total` berlabel "Kerentanan dependensi" |
| Rekomendasi AI | Di Ringkasan: satu tombol meminta semua temuan (berurutan, satu `POST` per target, berhenti saat kuota habis). Unduh JSON dan cetak/PDF dari hasil terkumpul. Tidak ada tombol per temuan |
| Modal AI | Diff, `root_cause`, `impact`, `recommendation`, `rationale`, `advisory_notice`, salin. `static_template` tanpa diff |
| Modal kuota | `AI_QUOTA_EXCEEDED`, `resets_on` |
| Modal ekspor | `report.pdf` / `report.json`, audit `completed`/`partial`. Endpoint belum dibangun: tombol nonaktif "belum tersedia" |
| `/history` | `GET /audits` berpaginasi, tanpa hapus atau cari |

Navbar user login: Riwayat dan Keluar (`POST /auth/logout`).
Pratinjau state: `?contoh=loading|kosong|error`.
Tidak ada: persentase progres, jumlah berkas diperiksa, "Uji URL", "Batalkan Pemindaian".
