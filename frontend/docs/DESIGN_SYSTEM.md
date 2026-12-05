# Design System — AuditKode

Rasa: minimalis, terang, tidak kosong (referensi rasa antigravity.google, tanpa menyalin aset). Token ada di `src/app/globals.css`.

## Warna
- Dasar: latar `#FFFFFF`, teks `#121317`, abu `#5F6368`, garis `#E6E8EE`, permukaan `#F7F8FB`.
- Aksen (teks kecil memakai varian gelap agar kontras cukup):

Nilai aksen ada di `src/app/globals.css` (sengaja diredam).

- Keparahan: critical pink, high kuning, medium biru; low, info, unknown abu. Label teks selalu tampil.

## Pemakaian warna
Monokrom: hitam, abu, putih. Biru hanya untuk fokus dan pendar halus; partikel hero bergradasi biru-merah-kuning mengikuti video referensi. Warna lain hanya untuk keparahan dan status. Tanpa gradasi pada headline.

## Tipografi
- Figtree untuk UI, JetBrains Mono untuk kode, path, ID.
- Headline `clamp(40px, 7vw, 76px)`, tracking `-0.035em`. Body 16px.

## Bentuk & Motion
- Tombol kapsul (utama hitam, sekunder bergaris). Kartu radius 20–36px, bayangan lembut. Focus ring biru 2px.
- GSAP di landing: headline terketik, reveal elastis saat scroll, deretan ikon berjalan. Tombol memantul halus. Semua mati saat `prefers-reduced-motion`.
