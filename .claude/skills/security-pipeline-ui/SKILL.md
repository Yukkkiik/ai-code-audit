---
name: security-pipeline-ui
description: Gunakan skill ini saat membuat komponen domain AuditKode: input repositori ZIP/URL Git, login Google, status pemindaian, hasil SAST dan SCA.
---

# Pola Komponen AuditKode

- **Input:** ZIP (`.zip`, maksimal 50 MB) atau URL Git `https` publik (`github.com`, `gitlab.com`, `bitbucket.org`), saling eksklusif. Hanya JavaScript/TypeScript dan npm.
- **`ScanStatus`:** hanya status dari API contract. Tanpa persentase, jumlah berkas, log terminal, atau tombol batal.
- **`null` bukan `0`:** tampilkan "tidak diperiksa". Hasil kosong bukan berarti aman.
- **Tamu:** tanpa rekomendasi, versi perbaikan, `details`, `reference_urls`; tampilkan ajakan login.
- **Data tidak tepercaya:** teks dari tool dan OSV dirender sebagai teks, tidak pernah `dangerouslySetInnerHTML`.
